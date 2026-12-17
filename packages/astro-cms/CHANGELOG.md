# Changelog

Entries marked **Action needed** require changes in sites that upgrade; the
`cms-upgrade` skill works through them.

## 0.7.0

No changes needed in sites: no database migration, and published content
keeps its format. Optional: name the site in `cms.config.ts`.

- **Publishing is site-wide.** One **Publish** button in the top bar replaces
  "Publish EN" / "Publish DE" at the bottom of each document. It publishes
  every unpublished change, in every page, entry and language, as one commit,
  so the site never goes live half-updated. The button shows how many changes
  are waiting across the whole site (hover lists them), and asks before
  publishing.
- All or nothing: if any page has an empty required field, nothing is
  published. A dialog lists each page and language with the fields to fix;
  opening one marks its fields. Drafts are sanitised again on publish.
- Discard changes and Unpublish stay per document.
- API: `POST /api/cms/publish` (whole site) and `GET /api/cms/pending`
  replace `POST /api/cms/documents/:type/:id/publish`, which is removed. Only
  matters for custom scripts that called it.
- Browser tabs show which site a dashboard belongs to: "Dashboard · M-Chem",
  "Sign in · M-Chem". The site name also sits next to the Astro CMS logo on
  the sign-in card and in the dashboard's top bar.
- New optional config `site: { name: "M-Chem" }`. Without it the name is the
  hostname of `deploy.url`, else of Astro's `site` (without `www.`); with
  neither, tabs read "Dashboard" and "Sign in · Astro CMS" as before.
- `astro-cms init` asks for the site name (`--site-name`).

**Recommended** (not required to keep working): model pages as section
blocks and buttons as blocks with their own link. The `cms-setup` and
`cms-add-block` skills now make both a rule:

- Every page type has one `sections` field of blocks, one block per section
  component, so editors add, remove, reorder and reuse sections. Pages whose
  sections are fixed `object` fields should move to blocks.
- Every section with calls to action has a `buttons` field of the standard
  `button` block (text, link, style), rendered by one shared `Buttons`
  component. A "Button Label" string with the target in code can't be
  relinked from the dashboard. The block and component are in the
  `cms-setup` reference; the playground's Hero and Call to Action use them.
- The `cms-upgrade` skill lists **Recommended** entries for the user and
  converts config, components and content only on their yes.

## 0.6.3

No changes needed in sites.

- The top bar's Form button shows and hides the fields panel on the right,
  so the canvas can take the full width. The left sidebars no longer have a
  toggle; they still resize by dragging.
- Users and Sign out moved from the top bar to the bottom-left corner of
  the content column.
- Buttons in the Users dialog are as tall as the fields next to them, and
  browser autofill no longer turns inputs yellow.

## 0.6.2

No changes needed in sites.

- On the dark dashboard the brand's teal primary flips to light blue with
  blue-gray text: Publish, Save alt text, adding a user, changing a
  password and the sign-in button. Switches that are on and the upload
  progress bar are light blue too.
- Every button uses medium weight (500).

## 0.6.1

No changes needed in sites.

- `create-user` against the live database reported a failure (and printed
  wrangler's raw output) even though the account was created. Fixed, and
  `--reset-password` now works on live databases too.
- Docs: the GitHub token only needs Contents read/write. Checks read is
  optional (GitHub doesn't offer it for every fine-grained token); without
  it the deploy chip can't tell a failed build from a slow one.
- After publishing to GitHub, the dashboard says changes take about 2–5
  minutes to reach the live site (in the toast and the deploy chip).
- New: `npx astro-cms list-users` and `npx astro-cms delete-user <email>`
  (both take `--local`). The last account can't be deleted.

## 0.6.0

**Action needed**: editors sign in with their own accounts now.

- Editor accounts: each editor signs in with an email and password, stored
  in the site's D1 database (`cms_users`). Passwords are hashed with
  PBKDF2-SHA256; sessions are random tokens kept server-side, so signing
  out, changing a password or removing an account ends them at once.
- The **Users** button in the top bar lists accounts, adds and removes
  them, and changes your own password. Every account has the same rights.
- Create the first account with `npx astro-cms create-user you@example.com`
  in the site's folder: it asks for the password, hashes it locally and
  writes it to D1 with your wrangler login. `npx astro-cms init` offers it
  once the D1 database exists. Deployed sites have no sign-up form.
  `--reset-password` sets a new password if you're locked out.
- `CMS_PASSWORD` and `CMS_SESSION_SECRET` are no longer used; delete them
  from the Worker. Everyone is signed out once by the upgrade.
- Under `astro dev`, the dashboard needs no login until the local database
  has an account.
- All dashboard icons come from Lucide (lucide-react). In the content list,
  pages show a page icon, the home page (`url: "/"`) a house, and
  collections with a `url` (templates) a stack of pages.
- `icon` on types and blocks takes a Lucide icon name in kebab-case
  (`settings`, `quote`, see lucide.dev/icons). Old one-character glyphs still
  show as text; replace them with Lucide names for a consistent look.

## 0.5.8

No changes needed in sites.

- The content types and a collection's document list are separate panels:
  drag the edge of each to size it on its own.
- The top-bar button that shows and hides them is called "Form".

## 0.5.7

No changes needed in sites.

- The dashboard and the sign-in page use the Astro CMS brand: blue-gray
  surfaces, a teal Publish button, light blue for focus and live status,
  peach for drafts and a rose tone for errors. Corners follow a 2/4/8px
  scale.
- The dashboard is set in Satoshi (Indian Type Foundry, Fontshare), bundled
  with the package, so it loads no fonts from a CDN.
- On the canvas, field outlines and labels are teal and section tabs are
  dark blue-gray instead of blue and purple.
- The Published / Draft switch no longer underlines the active tab; the
  status dot carries the colour.

## 0.5.6

No changes needed in sites.

- The logo in the dashboard top bar has a subtle 2px rounded corner.

## 0.5.5

No changes needed in sites.

- The favicon and the dashboard logo now match the logo's corners and
  colours: a green top-left and a dark bottom-right bracket on a white tile.
  The top bar and the sign-in page show this mark in place of the "A" badge.

## 0.5.4

No changes needed in sites.

- The dashboard and the sign-in page have a favicon: two corner brackets on
  a white square, so the CMS tab is easy to find among other tabs.

## 0.5.3

Documentation only; no changes needed in sites.

- The README starts with a local demo: clone the repository, `npm run dev`,
  and the dashboard runs at `/admin` with no accounts or login. Includes a
  note for Windows about short folder paths.

## 0.5.2

Documentation and packaging; no changes needed in sites. (0.5.1 was tagged
but never reached npm.)

- The README explains how the CMS works, who it's for and its current limits,
  starts with the install command and `init`, and gives a complete manual
  setup (adapter, `session: false`, `wrangler.jsonc`, publishing, secrets).
- The `astro-cms` command is declared in the form npm expects, so publishing
  no longer rewrites `package.json` with a warning.

## 0.5.0

Public release: the package is now on npm under the MIT license.

- **Action needed** (sites that installed an earlier version): versions up to
  0.4.1 came from GitHub Packages. Remove the `@johannes-fraundorfer:registry`
  and `//npm.pkg.github.com/` lines from the site's `.npmrc` (delete the file
  if nothing else is in it), then `npm install @johannes-fraundorfer/astro-cms@latest`.
  The `NPM_TOKEN` build variable on the host is no longer needed and can be
  removed. If the same lines are in the home folder's `.npmrc`, remove them
  there too, or npm keeps asking GitHub.
- **Recommended**: set a `CMS_SESSION_SECRET` secret to a random value
  (`openssl rand -base64 32`). It's mixed into the session signing key, so a
  stolen session cookie can't be used to guess the password offline. Setting
  it signs everyone out once.
- `init` no longer writes `.npmrc`; `doctor` warns when one still points the
  package at GitHub Packages.
- Setup skill: secrets guidance (long random password, session secret,
  repo-only GitHub token, Cloudflare Access), and the Cloudflare adapter is
  installed with npm instead of `astro add`.
- Releases are published from GitHub Actions with npm provenance.

## 0.4.1

Dashboard styling; no changes needed in sites.

- Published / Draft is now one segmented control with a coloured underline on
  the active state (square corners, no round pills with dots), so it no longer
  resembles other CMS dashboards.
- The "GitHub" chip next to the logo is gone. The "Local" chip still shows when
  publishing writes files instead of committing.

## 0.4.0

Video uploads are opt-in. Includes fixes from the first field test on an
existing site.

- **Action needed** (only if a type name isn't lowercase kebab-case): the
  build now stops on type names like `customDevelopment`, which built fine
  but couldn't be opened in the dashboard. Rename the type
  (`custom-development`) and its folder in `src/content/`, and update
  `_ref` values that point at it (`"customDevelopment:…"`).
- Sites that added `vite.optimizeDeps.include` for React by hand to get a
  non-blank dashboard can remove it: the integration now pre-bundles the
  dashboard's dependencies itself.
- Changing `cms.config.ts` now clears Astro's content cache, so a new or
  changed field shows up in the next dev run or build instead of being
  silently dropped until `.astro/` is deleted.
- `init` adds `.wrangler/`, `.dev.vars`, `.astro/` and `dist/` to
  `.gitignore` when missing (local database files and secrets were getting
  committed).
- `doctor` also checks `session: false`, `nodejs_compat`, type names and the
  `.gitignore` entries.
- Types: `preview` is optional on blocks, and `cmsDocumentPaths` returns
  typed params and props, so `Astro.props.slug` passes `astro check`.

- New `video` field type, stored as `{ src, title? }`. Editors paste a link to
  a video on a CDN, see it in a preview player, and add a title for screen
  readers. `cmsVideo(value)` returns `{ src, title, type }` for components,
  and `cms.field(path, "video")` marks one for the canvas.
- Video uploads when the site binds an R2 bucket as `CMS_MEDIA`: files up to
  2 GB upload from the browser in 10 MB parts (a Worker request is capped at
  100 MB), with progress and cancel. Uploads go straight to the bucket, never
  into the repo. Set `media.videoUrl` to the bucket's public URL to serve
  them from there; otherwise the site streams them at `/_cms/media/…`, with
  range requests so players can seek.
- Content types can be dragged into a different order within their group in
  the dashboard's left column. The order is stored in D1 (new `cms_settings`
  table, created automatically) and shared by all editors; types added to the
  config later appear at the end of their group.
- Canvas: hovering a full-width section no longer adds a horizontal scrollbar
  (outlines are drawn in a clipping layer), and a section's toolbar sits
  inside the section, pinned to the top while it scrolls past, so the pointer
  can reach its buttons without leaving the section.
- Image field buttons wrap instead of overflowing a narrow form panel.

## 0.3.0

- `npx astro-cms init` asks about the stack: framework, hosting, publishing
  (GitHub or local files), repository and branch, languages and the live URL.
  It detects what it can (dependencies, wrangler config, git remote) and
  offers that as the default. Every answer is also a flag (`--framework`,
  `--host`, `--publish`, `--repo`, `--branch`, `--locales`, `--site-url`,
  `--yes`), so agents can pass what they asked the user.
- Unsupported frameworks (Next.js, Nuxt, SvelteKit) and hosts (Vercel,
  Netlify) are listed but refused with an explanation; nothing is changed.
- `init` writes a starting `cms.config.ts` from the answers (never over an
  existing one) and adds the `@/*` alias to a plain-JSON `tsconfig.json`.
- The cms-setup skill starts by asking these questions.

## 0.2.1

Security fixes from a review; no changes needed in sites.

- SVG uploads: the check for scripts now decodes entities and whitespace
  first, so obfuscated `javascript:` links and `<svg/onload=…>` are refused.
  It also refuses external stylesheets, entity declarations, animated
  `href`/event attributes and non-image `data:` URLs. This matters once an
  SVG is published, because it's then served from the site's own origin.
- The dashboard and login page send `X-Frame-Options: DENY` and
  `frame-ancestors 'none'`, so other sites can't embed them.
- `/_cms/asset/?src=` only redirects to paths on the same site.

## 0.2.0

- `npx astro-cms` command: `init` writes `.npmrc` and the type reference and
  installs the agent skills, `sync-skills` refreshes them, `doctor` checks a
  site's setup.
- Agent skills ship with the package: `cms-setup`, `cms-add-block`,
  `cms-upgrade`, with a shared API reference.
- **Action needed** (only for sites set up before 0.2.0): run
  `npx astro-cms sync-skills` once to install the skills.

## 0.1.0

First release as a package: dashboard with live canvas, drafts and publishing
through git, translations, media library, navigation and footer editing, bulk
actions, and the D1 storage adapter.
