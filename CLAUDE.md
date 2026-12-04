# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

A commercial wedding invitation builder for the Vietnamese market. The UI text and routes are in Vietnamese. Each wedding gets an invitation made from a template, a photo album and a slideshow for the reception. Pricing is freemium per wedding: FREE, or PREMIUM at 89.000đ paid once.

Built so far: auth, invitation create/edit from 26 templates, the public invitation page with RSVP, guestbook and gift box, photo and music upload with the album, template previews, an admin panel, and the public "Khoảnh khắc cưới" photo wall. Not built yet: the reception slideshow and payment (bank-transfer QR). The `Order` model already exists for payment.

## Commands

- `docker compose up -d db`: local Postgres 17 on **host port 5433** (see `.env.example`; copy it to `.env` and set `SESSION_SECRET`)
- `npm run dev`: dev server at http://localhost:3000 (Turbopack)
- `npm run build` / `npm run start`: production build and serve. The build fails on Cache Components violations, so run it to verify.
- `npm run lint`, `npm run typecheck` (`next typegen` then `tsc`, which generates the `PageProps`/`LayoutProps` route types)
- `npm run admin:create -- <email> ["Tên"] [--revoke]`: create or promote an admin, or with `--revoke` demote one (`scripts/create-admin.mjs`, plain `pg`). It prompts for the password, or reads `ADMIN_PASSWORD`. Admins cannot sign up through the site.
- `npm run db:migrate -- --name <name>`: create and apply a migration. Prisma 7 `migrate dev` does **not** run generate, so also run `npx prisma generate`. `postinstall` runs it as well.

No test runner is configured yet.

## Architecture

- **Routes** (`src/app`):
  - `/` is the landing page with pricing.
  - `(auth)/dang-ky` and `(auth)/dang-nhap` are signup and login.
  - `/quan-ly/**` is the owner dashboard. Its layout sets `instant = false`, so every page renders per request.
  - `/thiep/[slug]` is the public invitation guests open.
  - `/admin/dang-nhap` is the admin login. `/admin/(panel)/**` holds the dashboard, `nguoi-dung` (users), `thiep` (weddings) and `kiem-duyet` (photo moderation).
  - `/khoanh-khac` is the public photo wall.
  - Preview photos are static files in `public/mau/` (Unsplash License, sources in `public/mau/CREDITS.md`). A `storageKey` starting with `/` makes `photoUrl` serve from `public/` rather than `/media`.
  - `/mau-thiep` lists all templates and `/mau-thiep/[id]` is a static template preview (prev/next navigation; "Dùng mẫu này" goes to `/quan-ly/tao-moi?mau=<id>` for free templates).
- **Data access:** reads that need a logged-in user go through `src/lib/dal.ts` (`requireUser`, `getMyWedding` …). These functions check ownership right next to the query. `src/proxy.ts` is only an optimistic cookie-presence redirect for `/quan-ly` and `/admin`. Server actions in `src/app/actions/` must re-check auth themselves (via the DAL).
- **Sessions:** a jose HS256 JWT holding `{ userId }` in the httpOnly `session` cookie (`src/lib/session.ts`). Passwords are hashed with bcryptjs.
  - `getCurrentUser` treats a user with `blockedAt` set as logged out.
  - Where users land after login comes from `src/lib/auth-redirect.ts`. `homeFor(role)` sends USER to `/quan-ly` and ADMIN to `/admin`. `afterLogin` honors `?next=` only through `safeNext`, which accepts internal paths only and allows `/admin` only for admins.
  - `proxy.ts` adds `?next=` when it redirects to login. The forms send it back as a hidden field (`useNextParam`).
  - `<RedirectIfSignedIn>` sits inside `<Suspense>` on the login and signup pages. It moves a logged-in user to their home and keeps those pages static.
  - Login failures are counted per email and per IP; successful logins are not counted. A missing email is compared against a dummy hash, so its response takes as long as a wrong password.
  - Login and signup are rate-limited by `src/lib/rate-limit.ts`. It is in memory, so it only holds on a single server; move it to Redis if you scale out.
- **Admin:** `User.role` is `USER` or `ADMIN`.
  - Every admin page and every action in `src/app/actions/admin.ts` calls `requireAdmin()`. It redirects to the admin login when logged out and returns `notFound()` for non-admins.
  - Admin actions call `updateTag(...)` then `refresh()`.
  - Manually upgrading a wedding writes a PAID `Order` that has a `note`.
  - `Wedding.hiddenAt` hides an invitation from the public. `getPublicWedding`, RSVP and wishes all filter on `hiddenAt: null`.
- **Moments (photo wall):** `Photo.shareStatus` moves through these states:
  - `PRIVATE` → `PENDING` when the owner shares from `MediaManager` → `APPROVED` or `REJECTED` by an admin.
  - A `REJECTED` photo is locked.
  - `src/lib/moments.ts` is `"use cache"` tagged `MOMENTS_TAG`. It shows only `APPROVED` photos whose wedding is not hidden and whose owner is not blocked. Any change that affects the wall must call `updateTag(MOMENTS_TAG)`.
  - Likes and reports need no login: they are keyed by the httpOnly `vid` visitor cookie (`PhotoLike`, `PhotoReport`).
- **Public invitation caching:** `getPublicWedding` in `src/lib/public-data.ts` is `"use cache"` and tagged `wedding:{slug}`. Any mutation of a wedding must call `updateTag(weddingTag(slug))`, or guests keep seeing stale data.
- **Plans:** `src/lib/plans.ts` (`PLANS`) is the single source of plan limits: price, premium templates, max photos, slideshow, branding. A plan belongs to a `Wedding`, not to a `User`. Enforce plan limits on the server through `PLANS`.
- **Templates:** these live in code, not the DB. `src/templates/index.ts` lists `TEMPLATES` (colors, fonts, ornament, `premium` flag). `Invitation.tsx` is the one shared layout and is themed through CSS variables (`--bg`, `--accent` …). `Wedding.templateId` stores a template `id`, so never rename existing ids.
- **Forms:** client components use `useActionState`, and actions return `FormState` (`src/lib/validation.ts`, zod v4). Return errors through `invalid(errors, raw)`, which echoes the submitted values back. React 19 resets forms after an action, and the forms use `state.values` as `defaultValue` to restore input.
- **Dates:** wedding times are entered and displayed in Vietnam time (UTC+7) via `src/lib/dates.ts`. `datetime-local` strings are parsed as `+07:00`. The lunar date comes from `src/lib/lunar.ts` (Hồ Ngọc Đức algorithm, verified against known Tết dates and leap months).
- **Invitation sections** (`src/templates/Invitation.tsx`), in order: 3D envelope cover, hero, couple (story, portraits from `groomPhotoId`/`bridePhotoId`, families), ceremony panel (`eventTitle`, lunar date, heart calendar), countdown, album, venue with a Google Maps embed and the timeline, dress code (`dressColors` swatches), RSVP, gift box (3D box opening a QR modal, `GiftBox.tsx`), guestbook (`Wish`), footer. Optional sections render only when their fields are filled.
  - `?khach=<name>` on `/thiep/[slug]` personalizes the cover and prefills the forms.
  - Adding a wedding field means updating `schema.prisma`, `weddingBase` in `validation.ts`, `WEDDING_FORM_FIELDS` in `src/lib/wedding-form.ts`, `WeddingForm.tsx`, `InvitationData`, and the `SAMPLE` in `/mau-thiep/[id]`.
- **Template look:** each template has a `layout` and an `effect`.
  - `layout` (`classic` | `cinema` | `polaroid` | `magazine` | `oriental` | `botanical` | `deco` | `ocean` | `forest` | `neon` | `vintage` | `watercolor` | `split`) picks the hero in `Heroes.tsx`, the gallery style in `Gallery.tsx` (forest/oriental/neon use the 3D coverflow) and the section skin: the root gets `inv skin-{layout}`, and `src/templates/skins.css` styles `.inv-card`/`.inv-title` per skin. `TemplateThumb.tsx` draws each layout's mini preview, so add a case there for a new layout.
  - Extra colors: `colors.deep` (envelope screen, `--env`), `colors.panel` (ceremony panel), `effectColor` (`--fx`, particle color). Each falls back to a mix of `accent`.
  - `opening` picks the intro screen in `Opening.tsx` (`envelope` | `curtain` | `book` | `film` | `doors`). All of them share `useOpening` (scroll lock, `OPEN_EVENT`, `data-inv-open`).
  - `reveal` and `textFx` become `data-reveal` / `data-text` on the root and swap the keyframes of `.reveal` and `.letter` in `skins.css`.
  - `effect` picks the `Effects.tsx` particle layer (13 kinds; most `fx-*` keyframes are in `globals.css`, and butterflies/balloons are in `skins.css`).
  - `Interactions.tsx` runs after opening: slow auto-scroll (stops on touch, wheel or keys; tapping empty space toggles it) and a particle burst at the tap point.
  - Scroll-reveal is pure CSS (`.reveal`, scroll-driven animations in `globals.css`). The other keyframes live in `skins.css`. Animations are disabled under `prefers-reduced-motion`, so add any new animated class to that list in `skins.css`.
  - A new `Effect` also needs a key in `TAP_GLYPH` in `Invitation.tsx`. Fonts come from `src/templates/fonts.ts` and must include the `vietnamese` subset; system serif fonts break Vietnamese diacritics.
  - The `Envelope` dispatches `invitation:open` so `MusicPlayer` can start audio inside the user's tap. When it finishes it sets `html[data-inv-open]`. Animations inside `.await-open` (every hero, `AnimatedText` per-letter reveal) stay paused until then.
  - The `xanh-reu` (forest) template is based on the owner's own invitation design. Keep only its sample data, never their real personal data.
- **Photos and music:**
  - Uploads go through Route Handlers (`/api/weddings/[id]/photos|music`), one file per request. They do not use server actions, which have a 1MB body limit.
  - `src/lib/uploads.ts` checks ownership and the plan's `maxPhotos`. It uses sharp to auto-rotate each photo and save two WebP sizes, `-lg` (1800px) and `-sm` (640px).
  - Files live behind `src/lib/storage.ts` (local `STORAGE_DIR`, default `./storage`, gitignored; swap to R2/S3 there) and are served by `/media/[...key]` with immutable caching and Range support.
  - Route handlers invalidate with `revalidateTag(weddingTag(slug), { expire: 0 })`, and server actions use `updateTag`.
  - The first photo by `sortOrder` is the cover.
- **Gift box QR:** `src/lib/vietqr.ts` builds a VietQR (EMVCo) payload locally from the bank BIN and account number, and `qrcode` renders it as SVG on the server. It needs no external API. The gift box shows only when `PLANS[plan].giftBox` is true.
- `SITE_URL` (in `.env`) is the absolute base URL used for share links and the invitation QR code.
- **Branding:** the site name lives in `SITE_NAME` (`src/lib/site.ts`).

## Stack and versions (newer than most training data)

- **Next.js 16.5** (App Router, `src/app/`), **React 19.3**. Read `node_modules/next/dist/docs/` before writing Next code. APIs differ from older versions.
- `next.config.ts` enables `cacheComponents: true` and `partialPrefetching: true`. Data fetching and caching follow the Cache Components model (`"use cache"`, Suspense boundaries for dynamic data), not the old `fetch` cache or route segment config. Check the docs.
- Typed route helpers such as `LayoutProps<"/">` / `PageProps<...>` are global types generated by Next.
- **Tailwind CSS v4** goes through the `@tailwindcss/turbopack` loader configured in `next.config.ts` (no PostCSS config). Theme tokens live in `src/app/globals.css` via `@theme inline`. There is no `tailwind.config.js`.
- Planned backend libraries (already in `package.json`):
  - **Prisma 7** with the `@prisma/adapter-pg` driver adapter on `pg`. The datasource URL lives in `prisma.config.ts`, not the schema. The client is generated to `src/generated/prisma` (gitignored): import from `@/generated/prisma/client` and `@/generated/prisma/enums`, and use the singleton `db` from `src/lib/db.ts`.
  - **jose** for JWT sessions and **bcryptjs** for password hashing, meaning custom auth with no auth library.
  - **zod v4** for validation.
  - **server-only** to guard server modules.
- Path alias: `@/*` → `./src/*`.
- `.env*` files are gitignored.
