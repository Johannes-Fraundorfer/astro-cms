import { database as connect } from "virtual:cms/storage";

/**
 * Editor accounts and their sessions, kept in the CMS database.
 *
 * Passwords are hashed with PBKDF2-SHA256 (Web Crypto, so it runs on Workers,
 * where 100,000 iterations is the most the runtime allows). Sessions are
 * random tokens; only their SHA-256 is stored, so a leaked database can't be
 * used to sign in, and signing out or removing an account ends them at once.
 */

export interface User {
  id: string;
  email: string;
  created_at: number;
}

const ITERATIONS = 100_000;
const SESSION_DAYS = 7;
export const MIN_PASSWORD = 10;
const MAX_PASSWORD = 256;

const encoder = new TextEncoder();

let ready: Promise<unknown> | undefined;

async function db() {
  const database = connect();
  ready ??= database.batch([
    database.prepare(
      `CREATE TABLE IF NOT EXISTS cms_users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )`,
    ),
    database.prepare(
      `CREATE TABLE IF NOT EXISTS cms_sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      )`,
    ),
  ]);
  try {
    await ready;
  } catch (err) {
    ready = undefined;
    throw err;
  }
  return database;
}

/* --------------------------------- Helpers -------------------------------- */

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64url = (bytes: Uint8Array) => b64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));

async function sha256(value: string) {
  return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}

function sameBytes(a: Uint8Array, b: Uint8Array) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

/** `pbkdf2-sha256$<iterations>$<salt>$<hash>`, base64. */
export async function hashPassword(password: string) {
  const salt = random(16);
  return `pbkdf2-sha256$${ITERATIONS}$${b64(salt)}$${b64(await pbkdf2(password, salt, ITERATIONS))}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, iterations, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2-sha256" || !salt || !hash) return false;
  return sameBytes(await pbkdf2(password, unb64(salt), Number(iterations)), unb64(hash));
}

/** Compared against when an email has no account, so the answer takes as long either way. */
let decoy: Promise<string> | undefined;

export const normalizeEmail = (email: unknown) => (typeof email === "string" ? email.trim().toLowerCase() : "");

/** Why an email or password can't be used, or undefined when both are fine. */
export function credentialProblem(email: string, password: unknown) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return "Enter a valid email address.";
  if (typeof password !== "string" || password.length < MIN_PASSWORD)
    return `Use a password of at least ${MIN_PASSWORD} characters.`;
  if (password.length > MAX_PASSWORD) return `Use a password of at most ${MAX_PASSWORD} characters.`;
  return undefined;
}

/* ---------------------------------- Users --------------------------------- */

export async function countUsers() {
  const database = await db();
  const row = await database.prepare("SELECT COUNT(*) AS n FROM cms_users").first<{ n: number }>();
  return row?.n ?? 0;
}

export async function listUsers() {
  const database = await db();
  const { results } = await database
    .prepare("SELECT id, email, created_at FROM cms_users ORDER BY created_at")
    .all<User>();
  return results;
}

export async function getUser(id: string) {
  const database = await db();
  return database.prepare("SELECT id, email, created_at FROM cms_users WHERE id = ?").bind(id).first<User>();
}

export class UserError extends Error {}

export async function createUser(email: string, password: string) {
  const problem = credentialProblem(email, password);
  if (problem) throw new UserError(problem);
  const database = await db();
  const taken = await database.prepare("SELECT 1 FROM cms_users WHERE email = ?").bind(email).first();
  if (taken) throw new UserError("There's already an account with that email.");
  const user: User = { id: crypto.randomUUID(), email, created_at: Date.now() };
  await database
    .prepare("INSERT INTO cms_users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)")
    .bind(user.id, user.email, await hashPassword(password), user.created_at)
    .run();
  return user;
}

/** The account for these credentials, or undefined. Takes about as long when the email is unknown. */
export async function checkCredentials(email: string, password: string) {
  const database = await db();
  const row = await database
    .prepare("SELECT id, email, created_at, password_hash FROM cms_users WHERE email = ?")
    .bind(email)
    .first<User & { password_hash: string }>();
  if (!row) {
    decoy ??= hashPassword("decoy password");
    await verifyPassword(password, await decoy);
    return undefined;
  }
  if (!(await verifyPassword(password, row.password_hash))) return undefined;
  return { id: row.id, email: row.email, created_at: row.created_at } satisfies User;
}

/** Sets a new password and ends the account's other sessions. */
export async function setPassword(id: string, password: string, keepToken?: string) {
  if (typeof password !== "string" || password.length < MIN_PASSWORD)
    throw new UserError(`Use a password of at least ${MIN_PASSWORD} characters.`);
  if (password.length > MAX_PASSWORD) throw new UserError(`Use a password of at most ${MAX_PASSWORD} characters.`);
  const database = await db();
  const keep = keepToken ? await sha256(keepToken) : "";
  await database.batch([
    database.prepare("UPDATE cms_users SET password_hash = ? WHERE id = ?").bind(await hashPassword(password), id),
    database.prepare("DELETE FROM cms_sessions WHERE user_id = ? AND token_hash != ?").bind(id, keep),
  ]);
}

export async function passwordMatches(id: string, password: string) {
  const database = await db();
  const row = await database
    .prepare("SELECT password_hash FROM cms_users WHERE id = ?")
    .bind(id)
    .first<{ password_hash: string }>();
  return !!row && (await verifyPassword(password, row.password_hash));
}

export async function deleteUser(id: string) {
  const database = await db();
  await database.batch([
    database.prepare("DELETE FROM cms_sessions WHERE user_id = ?").bind(id),
    database.prepare("DELETE FROM cms_users WHERE id = ?").bind(id),
  ]);
}

/* -------------------------------- Sessions -------------------------------- */

export async function createSession(userId: string) {
  const database = await db();
  const token = b64url(random(32));
  const now = Date.now();
  await database.batch([
    // Expired sessions are cleared whenever someone signs in.
    database.prepare("DELETE FROM cms_sessions WHERE expires_at < ?").bind(now),
    database
      .prepare("INSERT INTO cms_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(await sha256(token), userId, now + SESSION_DAYS * 86400_000),
  ]);
  return { value: token, maxAge: SESSION_DAYS * 86400 };
}

/** The signed-in account for a session cookie, if the session is still valid. */
export async function sessionUser(token: string | undefined) {
  if (!token || token.length > 100) return undefined;
  const database = await db();
  const user = await database
    .prepare(
      `SELECT u.id, u.email, u.created_at FROM cms_sessions s JOIN cms_users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .bind(await sha256(token), Date.now())
    .first<User>();
  return user ?? undefined;
}

export async function endSession(token: string | undefined) {
  if (!token) return;
  const database = await db();
  await database.prepare("DELETE FROM cms_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}
