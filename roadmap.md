# Roadmap — Android → web migration
## Confirmed pregnancy dashboard (Nov 27)
- [ ] Replace the primary IVF tab and Home shortcut with a bilingual Pregnant dashboard; keep Home as the initial landing page
- [ ] Add the confirmed status, daily shared medication checklist, contact directory, pregnancy timeline, and nutrition/safety guide
- [ ] Archive the complete IVF journey in Settings behind the requested 1998 keypad with incorrect-PIN feedback and re-locking
- [ ] Add offline route/data support, realtime sync, backup coverage, focused rule tests, and signed-in phone verification
## Shopping photo fix (Nov 26)
- [x] Wait for real photos on save, recognize old placeholders, and preserve manual photos/offline saves
- [x] Repair affected saved products and verify signed-in immediate save/read-back after reload, 21 loaded real photos, and removal of the temporary verification item; five regression tests pass
- [x] Photo-rule audit: Plan is the only ShoppingList entry; add/edit, auto-preview, save, background repair and display now use product-only validation. Upload preserves manual images; offline queue and shared sync pass stored image values unchanged. Preview server/parser read store photos without stock fallbacks; shopping table functions only assign owner/timestamps. Bought rows and sample data remain unchanged; backup has no shopping-image path.
## Uploaded pregnancy care plan (Nov 25)
- [x] Add the eight complete supplied RMA/Progyny and 32BJ setup tasks inside Plan, with EN/FR and shared completion
- [x] Add the six newly supplied trimester 2/3 milestones and replace the hospital bag medical-records/Vitale line with the supplied NYC/32BJ wording, including the existing shared saved item
- [x] Add the newly supplied Profile Settings, Daily Medications and Nutrition & Hydration reference cards inside Journal, without changing saved profile settings or prescriptions
- [x] Switch hospital to NYC Health + Hospitals/Elmhurst in Plan tasks and bag item; add Questions and Key Contacts Journal cards (EN/FR)
- [ ] Things NOT to Do and PIO Injection Log Journal cards — content not yet supplied
- [x] Verify signed-in completion, reload, language switching and mobile layout for the first eight tasks
- [x] Verify trimester checks and the existing hospital-bag edit after reload, bilingual rendering and phone layout; restore temporary task checks
- [x] Verify all three Journal guides in FR/EN and disconnected, preserve unsaved journal drafts and existing due date, and pass 16 targeted tests

- [x] Foundation: design system (10 palettes), Cloud schema + RLS, storage, sign-in (email + Google), app shell, AI functions
- [x] Screens: week, stats, kicks, log, baby, journal, plan, bag, roadmap, knowledge, newborn, agenda, expenses, wallet, couple, IVF, settings, assistant
- [x] Home screen (Accueil)
- [x] End-to-end check signed in
- [ ] Import existing data — waiting on the user's Firebase export (Firestore collections + Auth users)
- [x] Login + live sync across devices (Lovable sign-in added, realtime refresh, IVF reminder moved to account)
- [x] Linked partner accounts: Fatou invites Bala by code/link; both see and edit the same tracking

## Uploaded brief (Nov 20) — done
- [x] Removed companion + smart search; on-device scans for cards, receipts, business cards
- [x] Wallet stacked cards, expenses scan, leather header/bottom bar (10 themes)
- [x] Offline baby viewer S1–S42 + French audio; bump photo journal with before/after slider
- [x] Health contact book + maternity emergency bar; next-4 live countdown
- [x] Wrapped grids instead of swipe strips; notebook + dictation + voice recorder
- [x] Offline cache + sync limited to the 3 allowed emails
- [x] Offline local assistant (no AI): header button, rule-based answers, save to notebook
- [x] FR/EN switcher across all screens, dialogs, messages, dates and weekly narration

## Offline PWA brief (Nov 20)
- [x] Generated offline page/asset cache with preview guards and Vercel headers
- [x] Restore allowed sessions and account-scoped saved data offline; prefetch main tabs' records
- [x] Bundle local OCR dependencies for offline scanning
- [x] Test cache/access rules and verify preview safety + signed-in cached journal navigation
- [ ] Published airplane-mode cold-start and scanning check — requires deployment; previews intentionally disable service workers

## Remaining UI fixes (Nov 20)
- [x] Synchronize and distinguish all ten leather bar palettes
- [x] Complete English UI, dates, messages and weekly voice across every screen
- [x] Verify signed-in palette and language flows on phone and desktop; drafts preserved and 42 English speech requests checked

## Wallet, expenses and backup upgrade (Nov 21)
- [x] Preprocessed on-device NY ID / insurance and medical receipt OCR
- [x] Private front/back wallet photos, expiration queue and wallet-linked expenses / HSA exports
- [x] Encrypted complete file backup with media, merge/replace restore and Drive file sharing
- [x] Tests and signed-in phone / desktop verification (59 tests; OCR → save → export → encrypted merge → media read-back)
- [ ] Direct Google Drive OAuth verification — requires configured public Google OAuth client ID; download/share and file restore work without it

## Five wallet / receipt fixes (Nov 21)
- [x] Correct ID / insurance / membership categories in both wallet views
- [x] Crisp 1600px photos, PDF card images and full-screen pinch zoom
- [x] ID-only PIN 8888 and editable device-local setting
- [x] Automatic card OCR with progress and complete form autofill
- [x] Receipt title/provider/date and four financial amounts; list and summary totals
- [x] Regression tests and signed-in phone / desktop verification

## Build fix (Nov 23)
- [x] Fix duplicated exports in localScan.ts and broken imports (expenses.tsx, contactCategories.ts, localOcrParser.ts)
- [x] Fix 3 parser regressions (comma decimals, DD-MM dates, integer billed amounts)

## App documentation file (Nov 23)
- [x] Write a complete text file describing the app's contents, design and details (excluding Lovable-specific parts) for the user to save

## Targeted international ID fix (Nov 24)
- [x] Recognize international ID numbers, names, dates and addresses; preserve populated wallet fields
- [x] Run parser regressions (83 tests) and verify signed-in sample photo upload autofill and manual-edit preservation in both wallet forms; no cards saved

## Medication & Health Safety (Nov 24)
- [x] Add local bilingual medication and precaution data with contextual safety tiers
- [x] Add Home access, two searchable sub-tabs and visit-summary PDF export without changing Wallet or navigation tabs
- [x] Run 10 safety/offline-policy tests; verify signed-in Home access, bilingual searches, phone layout, disconnected search and four-page PDF export. Published offline cold-start is covered by the existing deployment-dependent check above.

## Additive pregnancy tools (Nov 24)
- [x] Add a menu-accessible tools page with countdown, 48-hour appointment reminders and pregnancy summary PDF; keep Home and all existing tabs unchanged
- [x] Add shared weight/blood-pressure log and chart; reuse existing kick/contraction tools without replacing them
- [x] Add opt-in weekly/refill reminders, privacy-safe foreground browser alerts and a replayable introduction on first tools visit
- [ ] Background push/email reminders — push connection declined; email requires a verified user-owned sender domain
- [x] Test rules (95 regression tests) and verify signed-in temporary save/read-back, partial edits preserving journal fields, chart rendering, FR/EN PDFs, weekly preference reload, cached offline measurement reading and phone/desktop layout; remove verification records
