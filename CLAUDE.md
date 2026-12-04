# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

A commercial wedding invitation builder for the Vietnamese market. The UI text and routes are in Vietnamese. Each wedding gets an invitation made from a template, a photo album and a slideshow for the reception. Pricing is freemium per wedding: FREE, or PREMIUM at 89.000Ä‘ paid once.

Built so far: auth, invitation create/edit from 162 templates, the public invitation page with RSVP, guestbook and gift box, photo and music upload with the album, template previews, an admin panel, and the public "Khoáº£nh kháº¯c cÆ°á»›i" photo wall. Not built yet: the reception slideshow and payment (bank-transfer QR). The `Order` model already exists for payment.

## Commands

- `docker compose up -d db`: local Postgres 17 on **host port 5433** (see `.env.example`; copy it to `.env` and set `SESSION_SECRET`)
- `npm run dev`: dev server at http://localhost:3000 (Turbopack)
- `npm run build` / `npm run start`: production build and serve. The build fails on Cache Components violations, so run it to verify.
- `npm run lint`, `npm run typecheck` (`next typegen` then `tsc`, which generates the `PageProps`/`LayoutProps` route types)
- `npm run admin:create -- <email> ["TÃªn"] [--revoke]`: create or promote an admin, or with `--revoke` demote one (`scripts/create-admin.mjs`, plain `pg`). It prompts for the password, or reads `ADMIN_PASSWORD`. Admins cannot sign up through the site.
- `npm run db:migrate -- --name <name>`: create and apply a migration. Prisma 7 `migrate dev` does **not** run generate, so also run `npx prisma generate`. `postinstall` runs it as well.

No test runner is configured yet.

## Architecture

- **Routes** (`src/app`):
  - `/` is the landing page with pricing. It stays a static server component: every animation (envelope loop in the hero phone, template marquee, bento visuals, scroll reveals via `animation-timeline`) is plain CSS in `src/app/landing.css` (classes `lp-*`, disabled under `prefers-reduced-motion`), and its display/script fonts are in `src/app/landing-fonts.ts`.
  - `(auth)/dang-ky` and `(auth)/dang-nhap` are signup and login.
  - `/quan-ly/**` is the owner dashboard. Its layout sets `instant = false`, so every page renders per request.
  - `/thiep/[slug]` is the public invitation guests open.
  - `/admin/dang-nhap` is the admin login. `/admin/(panel)/**` holds the dashboard, `nguoi-dung` (users), `thiep` (weddings) and `kiem-duyet` (photo moderation).
  - `/khoanh-khac` is the public photo wall.
  - Preview photos are static files in `public/mau/` (Unsplash License, sources in `public/mau/CREDITS.md`). A `storageKey` starting with `/` makes `photoUrl` serve from `public/` rather than `/media`.
  - `/mau-thiep` lists all templates and `/mau-thiep/[id]` is a static template preview (prev/next navigation; "DÃ¹ng máº«u nÃ y" goes to `/quan-ly/tao-moi?mau=<id>` for free templates).
- **Data access:** reads that need a logged-in user go through `src/lib/dal.ts` (`requireUser`, `getMyWedding` â€¦). These functions check ownership right next to the query. `src/proxy.ts` is only an optimistic cookie-presence redirect for `/quan-ly` and `/admin`. Server actions in `src/app/actions/` must re-check auth themselves (via the DAL).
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
  - `PRIVATE` â†’ `PENDING` when the owner shares from `MediaManager` â†’ `APPROVED` or `REJECTED` by an admin.
  - A `REJECTED` photo is locked.
  - `src/lib/moments.ts` is `"use cache"` tagged `MOMENTS_TAG`. It shows only `APPROVED` photos whose wedding is not hidden and whose owner is not blocked. Any change that affects the wall must call `updateTag(MOMENTS_TAG)`.
  - Likes and reports need no login: they are keyed by the httpOnly `vid` visitor cookie (`PhotoLike`, `PhotoReport`).
- **Public invitation caching:** `getPublicWedding` in `src/lib/public-data.ts` is `"use cache"` and tagged `wedding:{slug}`. Any mutation of a wedding must call `updateTag(weddingTag(slug))`, or guests keep seeing stale data.
- **Plans:** `src/lib/plans.ts` (`PLANS`) is the single source of plan limits: price, premium templates, max photos, slideshow, branding. A plan belongs to a `Wedding`, not to a `User`. Enforce plan limits on the server through `PLANS`.
- **Templates:** these live in code, not the DB. `TEMPLATES` (162) = the 26 original templates in `src/templates/index.ts` (`BASE`) + the collections in `src/templates/catalog.ts` (`CATALOG`, one compact `Row` per template turned into a `Template` by `build()`). `Invitation.tsx` is the one shared layout and is themed through CSS variables (`--bg`, `--accent` â€¦). `Wedding.templateId` stores a template `id`, so never rename or remove existing ids.
  - `category` (`CATEGORY_LABEL`; when omitted `categoryOf()` derives it from the layout) drives the filters on `/mau-thiep` (`TemplateFilters.tsx` only emits a CSS rule hiding non-matching server-rendered cards) and in `TemplatePicker` (category chips, accent-insensitive search, "Xem thÃªm" paging; filtered-out radios stay mounted so the selected one stays in the FormData).
  - **Real-flower decor:** `decor: { flowers, style, frame? }` uses the cut-out flower photos in `public/hoa/*.webp` (CC0/Public Domain, sources in `public/hoa/CREDITS.md`; names and sizes in `src/templates/flowers.ts`). `Decor.tsx` places them around the hero (`DecorHero`, 6 styles; skipped for the `floral` layout, which draws its own), as the section divider (`DecorDivider`, replaces `ornament`) and as fixed screen corners (`DecorFrame`). The `blossoms` effect drops the decor's flowers (never the foliage: fern, leaf-dark, anemone-leaf). Use only flowers with a public-domain-style license, and add each to `CREDITS.md`.
- **Forms:** client components use `useActionState`, and actions return `FormState` (`src/lib/validation.ts`, zod v4). Return errors through `invalid(errors, raw)`, which echoes the submitted values back. React 19 resets forms after an action, and the forms use `state.values` as `defaultValue` to restore input.
- **Dates:** wedding times are entered and displayed in Vietnam time (UTC+7) via `src/lib/dates.ts`. `datetime-local` strings are parsed as `+07:00`. The lunar date comes from `src/lib/lunar.ts` (Há»“ Ngá»c Äá»©c algorithm, verified against known Táº¿t dates and leap months).
- **Invitation sections** (`src/templates/Invitation.tsx`), in order: 3D envelope cover, hero, couple (story, portraits from `groomPhotoId`/`bridePhotoId`, families), ceremony panel (`eventTitle`, lunar date, heart calendar), countdown, album, venue with a Google Maps embed and the timeline, dress code (`dressColors` swatches), RSVP, gift box (3D box opening a QR modal, `GiftBox.tsx`), music station (playlist player + song requests), guestbook (`Wish`), footer. Optional sections render only when their fields are filled.
  - `?khach=<name>` on `/thiep/[slug]` personalizes the cover and prefills the forms.
  - **Multiple ceremonies** (`src/lib/events.ts`): the main event lives in `eventTitle`/`eventDate`/`venueName`/`venueAddress`/`mapUrl` and `eventSide`. Extra events (for example Lá»… Vu Quy at the bride's home on another day) go in `Wedding.extraEvents` (Json, dates as ISO strings, at most `MAX_EXTRA_EVENTS`). Each event is for `both`, `groom` or `bride` guests.
    - `?ben=nha-trai|nha-gai` shows only that side's events plus shared ones.
    - `eventsFor()` picks the primary event (the main one if the guest is invited, otherwise their side's earliest). `Invitation` swaps it into the event fields, so the cover, ceremony panel, countdown and map all follow it. With more than one visible event, the "CÃ¡c lá»… cÆ°á»›i" section (`inv-events`) lists them all.
    - In the form, `EventsEditor.tsx` writes the hidden `extraEvents` JSON. Validation errors name the event ("Lá»… thÃªm thá»© 2: â€¦").
  - Adding a wedding field means updating `schema.prisma`, `weddingBase` in `validation.ts`, `WEDDING_FORM_FIELDS` in `src/lib/wedding-form.ts`, `WeddingForm.tsx` (the field and its step's `fields` in `STEPS`), `InvitationData`, `draftToInvitation` in `src/lib/preview.ts`, and the `SAMPLE` in `/mau-thiep/[id]`.
- **Wedding form** (`src/app/quan-ly/WeddingForm.tsx`): a step wizard (Máº«u Â· Cáº·p Ä‘Ã´i Â· Lá»… cÆ°á»›i Â· Nháº¡c Â· Trang phá»¥c Â· QuÃ  má»«ng) inside one `<form>`. Hidden steps stay mounted, so one submit sends everything. An invalid `required` field on a hidden step jumps to that step (`onInvalidCapture`), and server errors jump to the first step with an error. The template grid lives in `TemplatePicker.tsx`, which must keep rendering `radio name="templateId"`.
  - **Live preview:** the form reads its `FormData` (debounced), compresses it with `encodeDraft` (`src/lib/draft.ts`, deflate-raw + base64url) and loads `/xem-truoc?d=â€¦&w=<weddingId>` in an iframe (`LivePreview.tsx`). The page decodes with `decodeDraft`, builds lenient data with `draftToInvitation` (placeholders instead of errors), and renders `<Invitation preview>`: no opening screen, no auto-scroll, no autoplay. Each step scrolls the iframe to its section id (`inv-couple`, `inv-ceremony`, `inv-venue`, `inv-music`, `inv-dress`, `inv-gift`).
  - Controlled widgets that write hidden inputs (`DressColors`, `MusicPicker`, the song-request toggle) must call the form's `refresh` because programmatic changes fire no input event.
- **Template look:** each template has a `layout` and an `effect`.
  - `layout` (`classic` | `cinema` | `polaroid` | `magazine` | `oriental` | `botanical` | `deco` | `ocean` | `forest` | `neon` | `vintage` | `watercolor` | `split` | `floral` | `minimal` | `luxe` | `atelier`; floral/minimal/luxe live in `HeroesMore.tsx`, atelier in `HeroesEurope.tsx`) picks the hero in `Heroes.tsx`, the gallery style in `Gallery.tsx` (forest/oriental/neon use the 3D coverflow) and the section skin: the root gets `inv skin-{layout}`, and `src/templates/skins.css` styles `.inv-card`/`.inv-title` per skin. `TemplateThumb.tsx` draws each layout's mini preview, so add a case there for a new layout.
  - `body` (`cards` | `suite` | `editorial` | `story`; omitted â†’ `bodyOf()` derives it from the layout via `LAYOUT_BODY` in `index.ts`) picks the structure of every section after the hero, so templates do not all share one card form. `Section`/`Heading` in `Invitation.tsx` render `.inv-card` (cards, styled per skin in `skins.css`) or `.inv-sec .inv-sec-{body}` + `.inv-head`/`.inv-label`/`.inv-title` styled in `src/templates/bodies.css`. Section numbers ("01", "ChÆ°Æ¡ng 1") are CSS counters. `CoupleSection` (portrait frame) and `CeremonySection` (`suite` = letterpress card, `editorial` = giant date, others = colored panel) also branch on `body`, so a new body needs a case there.
  - **European style** (category `chau-au`): layout `atelier` (`HeroesEurope.tsx`, a flat-lay of printed cards on linen), openings `seal` (cotton envelope with a wax seal you break; the flap opens, the card slides out) and `vellum` (vellum sheet + satin ribbon + seal) in `OpeningsEurope.tsx`. `Europe.tsx` holds the SVG `WaxSeal` and `BreakableSeal`. The seal is lit like a 3D render inside one SVG filter: puddle, stamp face and engraving are drawn into the R/G/B channels (`mix-blend-mode: screen`), turned into a height map, then lit with `feDiffuseLighting` + `feSpecularLighting` and multiplied by `--seal`. `Template.sealDesign` (`monogram` | `rose` | `laurel` | `heart` | `botanical`) picks the engraving, `Template.sealFinish` (`matte` | `pearl` | `metallic`) the gloss. Round any trig-computed SVG coordinate (`r2`): Node and the browser differ in the last digit and break hydration. Linen and cotton paper are real CC0 photo textures in `public/giay/` (grayscale, `background-blend-mode: multiply` over the template colors; sources in `public/giay/CREDITS.md`). The envelope is built from clip-path paper layers (`.eu-face-*`) with drop-shadow folds and a flower-print liner. `europe.css` (all classes prefixed `eu-`) has the materials and the animations. `Template.seal` / `Template.paper` set `--seal` / `--paper` (default accent / surface).
  - Between sections `Interlude` (in `Invitation.tsx`) shows album photos 2 and 3 with a quote, styled per `body` (editorial = full-bleed parallax, suite = tilted print, story = chapter photo, cards = rounded photo with overlay). `suite` bodies and `atelier` put the page on linen (`eu-linen-page`).
  - Extra colors: `colors.deep` (envelope screen, `--env`), `colors.panel` (ceremony panel), `effectColor` (`--fx`, particle color). Each falls back to a mix of `accent`.
  - `opening` picks the intro screen: `envelope` | `curtain` | `book` | `film` | `doors` in `Opening.tsx`, and `bloom` | `scroll` | `heart` | `polaroid` | `gift` | `iris` | `fan` | `ticket` | `clouds` | `letter` in `OpeningsMore.tsx`, and `seal` | `vellum` in `OpeningsEurope.tsx`. All of them share `useOpening(leaveAt, doneAt)` (scroll lock, `OPEN_EVENT`, `data-inv-open`); the newer ones toggle `.is-open` on their screen and animate in CSS.
  - CSS for everything added with the catalog (decor, the floral/minimal/luxe skins, the 10 newer openings, the blossoms/dandelion/feathers effects and their reduced-motion list) lives in `src/templates/extras.css`, not `skins.css`.
  - `reveal` and `textFx` become `data-reveal` / `data-text` on the root and swap the keyframes of `.reveal` and `.letter` in `skins.css`.
  - `effect` picks the `Effects.tsx` particle layer (16 kinds; most `fx-*` keyframes are in `globals.css`, butterflies/balloons are in `skins.css`, blossoms/dandelion/feathers in `extras.css`).
  - `Interactions.tsx` runs after opening: slow auto-scroll (stops on touch, wheel or keys; tapping empty space toggles it) and a particle burst at the tap point.
  - Scroll-reveal is pure CSS (`.reveal`, scroll-driven animations in `globals.css`). The other keyframes live in `skins.css`. Animations are disabled under `prefers-reduced-motion`, so add any new animated class to that list in `skins.css`.
  - A new `Effect` also needs a key in `TAP_GLYPH` in `Invitation.tsx`. Fonts come from `src/templates/fonts.ts` and must include the `vietnamese` subset; system serif fonts break Vietnamese diacritics. They use `preload: false` because a page only needs its template's two fonts.
  - The `Envelope` dispatches `invitation:open` so `MusicPlayer` can start audio inside the user's tap. When it finishes it sets `html[data-inv-open]`. Animations inside `.await-open` (every hero, `AnimatedText` per-letter reveal) stay paused until then.
  - The `xanh-reu` (forest) template is based on the owner's own invitation design. Keep only its sample data, never their real personal data.
- **Photos and music:**
  - Uploads go through Route Handlers (`/api/weddings/[id]/photos|music`), one file per request. They do not use server actions, which have a 1MB body limit.
  - `src/lib/uploads.ts` checks ownership and the plan's `maxPhotos`. It uses sharp to auto-rotate each photo and save two WebP sizes, `-lg` (1800px) and `-sm` (640px).
  - Files live behind `src/lib/storage.ts` (local `STORAGE_DIR`, default `./storage`, gitignored; swap to R2/S3 there) and are served by `/media/[...key]` with immutable caching and Range support.
  - Route handlers invalidate with `revalidateTag(weddingTag(slug), { expire: 0 })`, and server actions use `updateTag`.
  - The first photo by `sortOrder` is the cover.
- **Tráº¡m phÃ¡t nháº¡c (music station):**
  - `Track` rows with `weddingId = null` are the shared library that admins manage at `/admin/nhac` (upload via `/api/admin/tracks`, stored under `library/`). A track with a `weddingId` is the owner's own upload (`/api/weddings/[id]/music`), usable only by that wedding.
  - `WeddingTrack` is the ordered playlist. The form sends it as the `tracks` field ("id1,id2"), and `resolvePlaylist` in `src/lib/music.ts` drops tracks the wedding may not use and enforces `PLANS[plan].maxTracks`, which also caps the owner's own uploads. A new own upload is appended to the playlist when there is room.
  - Deleting or editing a library track must `updateTag` every wedding using it (`slugsUsingTrack`).
  - On the invitation, `MusicProvider` (`MusicPlayer.tsx`) owns one `<audio>` shared by the floating `MusicButton` and the `StationPlayer` section. It changes tracks by setting `src` and calling `play()` inside the tap (iOS requires that).
  - `Wedding.songRequests` enables the guest song-request form (`SongRequest`, private to the owner, listed on `/quan-ly/[id]`).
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
- Path alias: `@/*` â†’ `./src/*`.
- `.env*` files are gitignored.
