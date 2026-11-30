<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

<!-- AGENT-MEMORY:BEGIN -->
## Architecture rules
- App is a web port of the "Maman & Bébé" Android app; Kotlin source was the spec. Signed-in pages live under `src/routes/_authenticated/` (client-only gate) and share `AppShell` (header, bottom nav, section menu, PIN gate). Why: one shell for every section, like the original app.
- All app data lives in a shared space: `user_id` is the space owner, RLS is `user_id = current_space_owner()`, and a BEFORE INSERT trigger rewrites `user_id` for linked partners (`household_members`, joined via one-time `household_invites` RPCs). Read/write through `src/lib/db.ts`, `use-profile.ts` and `use-space.ts`. Why: a couple shares one tracking with separate logins.
- Cross-device/partner sync is one realtime channel per space (`src/hooks/use-live-sync.tsx`) that invalidates React Query keys; tables must be in the realtime publication. Why: changes appear live without polling.
- Media files go to the private `media` bucket under `<space owner id>/<folder>/...`; columns store the path, shown via signed URLs (`src/lib/storage.ts`). Why: photos and documents are private health data.
- Pregnancy math (week, due date, transfer inference) lives only in `src/lib/pregnancy.ts` with tests. Why: it must stay identical to the original app.
- No AI/external model calls: card, receipt and business-card scans run on-device via `src/utils/localOcrParser.ts` (tesseract.js/pdfjs lazy-imported in the browser; pure regex parsers with tests). Why: user wants zero external AI.
- Imported Android users: records land under a staging user id in `legacy_accounts`; `claim_legacy_account` (service-role only) moves them to a signed-in user whose email is confirmed and uniquely matches. Why: no access to imported data without verified email ownership.
- Palettes are CSS variable sets selected by `data-palette` on `<html>`; components use semantic tokens only. Why: users switch among 10 palettes.
- Brand tokens (`espresso`, `espresso-raised`, `rose-gold`, `rose-gold-soft`) are set once in `:root` and stay fixed across palettes; the logo, landing and login use them; authenticated bars use separate device-local leather tokens. Why: the logo's colors must not change with the user's palette.
- App lock PIN is device-local (hashed in localStorage), as in the original app.
- Email allowlist is enforced in three layers: `src/lib/allowlist.ts` (client gate in `_authenticated/route.tsx`, root auth listener, sign-in page), `requireAllowedUser` middleware for server functions/API routes, and DB (`public.is_allowed_email`, RESTRICTIVE RLS on every app table and the `media` bucket, BEFORE INSERT trigger on `auth.users`). Keep the TS list and the SQL function identical. Why: only listed accounts may exist or touch data.
- App images (logo, illustrations) are bundled files in `src/assets/` imported directly, not CDN `.asset.json` pointers. Why: the app is also deployed on Vercel, where Lovable's asset URLs don't resolve. Vercel builds use nitro's auto-detected `vercel` preset (no SPA rewrite to index.html; the server handles routes).
- UI language (fr|en) is device-local via `src/lib/i18n.ts`; mounted screens subscribe with `useLang`, display-only text uses French-keyed dictionaries, and dates/speech use the selected locale. Never translate stored selection values or remount forms on language change. Why: instant translation without losing drafts or changing shared records.
- Offline shell uses vite-plugin-pwa generateSW with a sole preview-guarded registrar, NetworkFirst HTML and precached bundles; never cache auth/API responses. Offline access restores only a previously verified allowed user and their space-scoped query cache, cleared on sign-out. Why: published airplane-mode loading without stale previews or cross-account data.
- OCR/PDF runtime assets are copied from pinned packages into public/ocr and public/pdfjs by the build-time preparation script and precached. Why: browser scanning must not depend on third-party downloads offline.
- Leather header and bottom navigation share one external store and CSS theme tokens; apply its background directly to both bars, with grain on a noninteractive pseudo-element. Why: every swatch updates both bars without overriding their sticky/fixed positioning.
- Extended card fields are editable labeled note lines; expense insurance/financial details use a versioned note suffix. Why: existing owner-scoped rows synchronize additional fields without changing their schema or stored selection values.
- Wallet photos are cached as Blobs in IndexedDB under private space-prefixed paths and purged on sign-out. Why: front/back viewing works offline without storing photos in limited localStorage.
- Backups whitelist app tables/columns, include private media, optionally use PBKDF2/AES-GCM, and restore through existing user-scoped access with validation and recovery snapshots; optional Drive OAuth uses only drive.file. Why: backups must never import accounts, permissions or another space's ownership.
<!-- AGENT-MEMORY:END -->

- Wallet ID access uses a separate device-local four-digit PIN gate on every view/edit entry point, with short-lived in-memory unlocks; non-ID cards remain directly visible. Why: protect identity photos and fields without blocking insurance workflows.
- Both wallet forms use the shared on-device card scan pipeline: render PDF page one at 2x, OCR the original canvas, then save a color JPEG preview at the configured crisp-image limits. Why: OCR thresholding must never blur or replace the stored visual card.
- Both wallet forms merge scanned values through the ID parser's empty-field helper, including individual note-backed fields, and ID dates use document-context ordering with calendar validation. Why: preserve manual edits while supporting international identity documents.
- Card and receipt image enlargement uses the shared full-screen document viewer with library-managed pinch, wheel zoom and pan. Why: consistent accessible viewing on desktop and phones.
- Medication safety references live in a bilingual bundled TypeScript dataset; the authenticated Home-linked route and local PDF export never read or write Wallet data, and tiers are contextual guidance rather than FDA ratings. Why: offline access without mixing reference information with personal treatments.
- Additional pregnancy tools are menu-only authenticated routes; health measurements partially update existing pregnancy_logs, and reminder preferences are device/account-local with an invisible foreground runtime. Why: preserve existing screens, journal fields and privacy while adding tools without a second data source; background push/email require external setup.
- Care-plan reference entries are bundled bilingual content inside the Plan checklist; completion uses prefixed IDs in the shared profile's milestone array and preserves unrelated IDs. Why: reuse existing private sync and offline caching without seeding checklist duplicates or changing baby milestone totals.
- Personal care guides are bundled bilingual read-only accordions in the existing health Journal tab, not profile updates or prescriptions. Why: preserve supplied reference values offline without altering the user's saved dates, treatment records or drafts.
- Shopping photo validation and save-time resolution live in `src/lib/shopping-images.ts`; stock fallbacks are not product photos, and online saves await a deduplicated preview request. Why: early saves must not permanently store generic images, while manual photos and offline writes remain usable.
- Sign-in is email+password only (Google button removed); the authenticated gate falls back to the device's verified offline login when the online auth check errors or times out, but a definite 4xx sign-out still redirects. Why: weak connections must not lock users out.
- Cross-origin product images are runtime-cached (StaleWhileRevalidate, opaque allowed) and shown with no-referrer. Why: store photos must display reliably and offline.
