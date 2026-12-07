# Security

## Reporting a vulnerability

Please don't open a public issue. Report it privately through GitHub:
**Security → Report a vulnerability** on this repository. Include what an
attacker can do, how to reproduce it, and the version.

You'll get an answer within a week. Fixes are released as a patch version and
noted in the changelog.

## Supported versions

Only the latest release gets security fixes.

## How the dashboard is protected

Every site that uses astro-cms has a dashboard at `/admin`, and anyone who
gets in can change and publish its content. What the package does:

- Each editor has an account (email and password) in the site's D1 database.
  Passwords are hashed with PBKDF2-SHA256 (100,000 iterations, random salt);
  unknown emails take as long to reject as wrong passwords. After 10 failed
  logins from an IP within 15 minutes, that IP is locked out for the rest of
  the window.
- A deployed site has no sign-up form. The first account is created with
  `npx astro-cms create-user`, which hashes the password on the owner's
  machine and writes it to D1 with their own Cloudflare (wrangler) login.
- Sessions are random tokens in an httpOnly, `SameSite=Strict` cookie
  (`Secure` on HTTPS), valid for 7 days. Only their SHA-256 is stored, so
  signing out, changing a password (other sessions) or removing an account
  ends them immediately.
- The dashboard can't be framed by other sites; the canvas preview only by the
  dashboard itself.
- Rich text is sanitized against an allowlist, links are limited to web, mail
  and phone URLs, and SVG uploads with scripts or external content are refused.
- In `astro dev` only: the file-writing endpoint and the terminal need a random
  per-run token, and the terminal accepts local connections only.

What a site owner must do:

- Editors should use long, unique passwords (10 characters minimum is
  enforced). The lockout slows guessing from one IP; it can't stop guessing
  spread across many.
- Give `CMS_GITHUB_TOKEN` access to the site's repository only (fine-grained,
  Contents read/write; Checks read is optional).
- For more protection, put Cloudflare Access (or similar) in front of
  `/admin*` and `/api/cms/*`.
