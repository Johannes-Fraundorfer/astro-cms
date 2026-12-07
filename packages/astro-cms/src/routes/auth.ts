import type { APIContext, APIRoute } from "astro";
import {
  SESSION_COOKIE,
  clearFailures,
  isLockedOut,
  recordFailure,
  safeNext,
} from "../server/auth.ts";
import {
  UserError,
  checkCredentials,
  countUsers,
  createSession,
  createUser,
  endSession,
  normalizeEmail,
} from "../server/users.ts";

export const prerender = false;

const back = (ctx: APIContext, next: string, error: string, email = "") =>
  ctx.redirect(
    `/admin/login?error=${error}&next=${encodeURIComponent(next)}${email ? `&email=${encodeURIComponent(email)}` : ""}`,
    303,
  );

async function signIn(ctx: APIContext, userId: string, next: string) {
  const session = await createSession(userId);
  ctx.cookies.set(SESSION_COOKIE, session.value, {
    path: "/",
    httpOnly: true,
    secure: new URL(ctx.request.url).protocol === "https:",
    sameSite: "strict",
    maxAge: session.maxAge,
  });
  return ctx.redirect(next, 303);
}

/** Slows down guessing without needing a timer per client. */
const pause = () => new Promise((r) => setTimeout(r, 600));

/**
 * Form posts from the login page:
 * - `POST /api/cms/auth/login` {email, password}
 * - `POST /api/cms/auth/setup` {email, password, confirm}: the first account, only under `astro dev` while
 *   there is none. Deployed sites get theirs from `npx astro-cms create-user`, so there's no sign-up to attack.
 * - `POST /api/cms/auth/logout`
 */
export const POST: APIRoute = async (ctx) => {
  const { params, request, cookies, clientAddress } = ctx;
  if (params.action === "logout") {
    await endSession(cookies.get(SESSION_COOKIE)?.value).catch(() => {});
    cookies.delete(SESSION_COOKIE, { path: "/" });
    return ctx.redirect("/admin/login?signedOut=1", 303);
  }
  if (params.action !== "login" && params.action !== "setup") return new Response("Not found", { status: 404 });

  const form = await request.formData();
  const next = safeNext(form.get("next")?.toString() ?? null);
  const email = normalizeEmail(form.get("email")?.toString());
  const password = form.get("password")?.toString() ?? "";

  const ip = request.headers.get("cf-connecting-ip") ?? clientAddress ?? "unknown";
  if (await isLockedOut(ip)) return back(ctx, next, "locked", email);

  if (params.action === "setup") {
    if (!__CMS_DEV__) return new Response("Not found", { status: 404 });
    if ((await countUsers()) > 0) return back(ctx, next, "exists");
    if (password !== (form.get("confirm")?.toString() ?? "")) return back(ctx, next, "mismatch", email);
    try {
      const user = await createUser(email, password);
      await clearFailures(ip);
      return signIn(ctx, user.id, next);
    } catch (err) {
      if (err instanceof UserError) return back(ctx, next, /email/i.test(err.message) ? "email" : "weak", email);
      throw err;
    }
  }

  const user = email && password ? await checkCredentials(email, password) : undefined;
  if (!user) {
    await recordFailure(ip);
    await pause();
    return back(ctx, next, "wrong", email);
  }
  await clearFailures(ip);
  return signIn(ctx, user.id, next);
};
