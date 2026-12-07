import { getSecret } from "astro:env/server";
import { database as connect } from "virtual:cms/storage";
import { countUsers } from "./users.ts";

export const SESSION_COOKIE = "cms_session";
const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

/**
 * The site's setup key: with no accounts yet, whoever creates the first one
 * must know it. Once accounts exist it no longer signs anyone in.
 */
export const cmsPassword = () => getSecret("CMS_PASSWORD") || undefined;

/**
 * Logins are required on a deployed site. Under `astro dev` they're required
 * once the local database has an account (or `.dev.vars` sets CMS_PASSWORD).
 */
export const authRequired = async () => !__CMS_DEV__ || !!cmsPassword() || (await countUsers()) > 0;

const encoder = new TextEncoder();

export function timingSafeEqual(a: string, b: string) {
  const x = encoder.encode(a);
  const y = encoder.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/* ---------------------------- Brute-force limit ---------------------------- */

async function attemptsDb() {
  const database = connect();
  await database
    .prepare(
      "CREATE TABLE IF NOT EXISTS cms_login_attempts (ip TEXT PRIMARY KEY, failures INTEGER NOT NULL, window_start INTEGER NOT NULL)",
    )
    .run();
  return database;
}

export async function isLockedOut(ip: string) {
  const database = await attemptsDb();
  const row = await database
    .prepare("SELECT failures, window_start FROM cms_login_attempts WHERE ip = ?")
    .bind(ip)
    .first<{ failures: number; window_start: number }>();
  return !!row && row.failures >= MAX_FAILURES && Date.now() - row.window_start < WINDOW_MS;
}

export async function recordFailure(ip: string) {
  const database = await attemptsDb();
  const now = Date.now();
  await database
    .prepare(
      `INSERT INTO cms_login_attempts (ip, failures, window_start) VALUES (?, 1, ?)
       ON CONFLICT (ip) DO UPDATE SET
         failures = CASE WHEN ? - window_start > ? THEN 1 ELSE failures + 1 END,
         window_start = CASE WHEN ? - window_start > ? THEN ? ELSE window_start END`,
    )
    .bind(ip, now, now, WINDOW_MS, now, WINDOW_MS, now)
    .run();
}

export async function clearFailures(ip: string) {
  const database = await attemptsDb();
  await database.prepare("DELETE FROM cms_login_attempts WHERE ip = ?").bind(ip).run();
}

/** Only dashboard paths are valid places to return to after signing in. */
export const safeNext = (next: string | null) =>
  next && /^\/admin(\/|$|\?)/.test(next) && !next.startsWith("/admin/login") ? next : "/admin";
