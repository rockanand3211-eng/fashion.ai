# Klosetly — Project State Handoff

**Purpose of this file:** context-reset checkpoint. Read this first in a fresh session instead of re-deriving history from the transcript.

**Last updated:** 2026-08-04 (End-to-end smoke test of `POST /api/clothing` PASSED with real Gemini key — Cloudinary, Gemini Vision, and Neon/Prisma all confirmed live and working together; next up is Task 4 — Redis Caching Middleware & Queue Management)

---

## Stack Overview

- **Backend:** Node.js (ESM, `"type": "module"`), Express, deployed as `backend/` in an npm-workspaces monorepo (root `package.json` has a `workspaces` field — installs from within `backend/` still hoist to the root `node_modules`, this is expected/correct).
- **Database:** PostgreSQL on **Neon.tech** — ✅ **COMPLETED**, live, connected, migrated, seeded (see below). Prisma (`@prisma/client` v6.19.3). A legacy MongoDB/Mongoose connection also still exists side-by-side for one old model (`Product`) — unrelated to the wardrobe/stylist system, not touched.
- **Image storage:** **Cloudinary** — ✅ **COMPLETED**, `services/imageStorageService.js`. Real account, real credentials, live-verified end-to-end with real `res.cloudinary.com` URL output (including a real bug caught and fixed once actual credentials were available — see Phase 12). No local-disk image persistence remains anywhere in the wardrobe/closet pipeline.
- **Validation:** Zod everywhere (request bodies, AI response shapes). No TypeScript on the backend.
- **Auth:** Custom JWT bearer middleware (`middleware/authMiddleware.js`, `requireAuth`) — expects `sub` or `userId` claim. No login/signup flow exists; tokens are assumed to be issued elsewhere (or hand-signed for testing).
- **AI:** Provider-abstracted (`lib/aiProvider.js`) — switches between **Gemini** (`gemini-2.5-flash`, default, free tier) and **Anthropic** (Claude) via `AI_PROVIDER` env var. ⚠️ **`GEMINI_API_KEY` is a placeholder — this is the one remaining boundary dependency.** Every AI-calling request today reaches the real Gemini API and fails only on `"API key not valid"`; dropping in a real key is the only thing needed to unblock every AI-dependent endpoint (no code changes).
- **Cache:** Redis (`ioredis`) exists but is minimal today — used only by `POST /api/v1/stylist/generate` (`lib/redis.js` singleton + `services/cacheService.js`, hardcoded 12h TTL, fail-open on error). **This is the target of Task 4** (see Next Steps).
- **Frontend:** React/Vite (`frontend/`). AI Stylist modal exists. **One real backend connection now exists** (Phase 17): My Closet's photo-upload flow → `POST /api/clothing` → real Cloudinary/Gemini/Neon, authenticated via a hand-signed demo JWT (`frontend/.env`'s `VITE_DEMO_JWT` — there's still no real login flow, see Known Gaps). Everything else (stylist pipelines, outfit generation, the rest of the wardrobe grid) still renders from local mock arrays with no backend consumer.

---

## Chronological Task Log

Every completed unit of work, in order. (Tasks tracked via the session's task list; grouped here by phase for readability.)

**Phase 1 — Initial Prisma schema + first stylist pipeline**
1. Prisma schema for User/ClothingItem/Outfit + first migration
2. Refactored `server.js` into `app.js` + thin entrypoint (for testability)
3. Pipeline 1: `retrievalService.getRetrievalCandidates` (deterministic candidate retrieval)
4. Pipeline 2: `POST /api/stylist/generate-outfit` endpoint
5. Swagger/OpenAPI docs for that endpoint
6. Unit tests for retrievalService + stylist controller
7. Env placeholders + package.json scripts

**Phase 2 — Frontend AI Stylist modal**
8. Built `AiStylistModal` controlled overlay component
9. Wired it into `MyClosetView` with local state
10. Retired the standalone `/ai-stylist` route

**Phase 3 — v1 stylist API, auth, caching**
11. Prisma: added ClothingItem laundry-status field + migration
12. JWT auth middleware
13. Redis client + cache service
14. Wardrobe service: fetch active (non-laundry) items
15. Claude prompt + v1 response schema (Zod)
16. `POST /api/v1/stylist/generate` route + controller
17. Tests + Swagger docs for the v1 endpoint

**Phase 4 — Schema rework, closet upload, curate-and-complete**
18. Reworked Prisma schema to match a new ClothingItem spec + added `PartnerProduct`
19. Updated existing services/controllers for renamed fields
20. Updated existing tests for renamed fields
21. Shared Anthropic client helper
22. Pipeline: image auto-categorization endpoint (`POST /api/v1/closet/upload-categorize`)
23. Pipeline: `POST /api/v1/stylist/curate-and-complete` (closet outfit + B2B gap-fill)
24. Tests for new endpoints + Swagger docs

**Phase 5 — User photo profile extraction**
25. Prisma: added `UserProfile` model + migration
26. Shared `parseBase64Image` helper + refactored `closetController`
27. Vision profile extraction service + Zod schemas
28. `POST /api/v1/user/profile/extract-photo` endpoint
29. Wired `UserProfile` into the curate-and-complete pipeline
30. Tests for the new profile endpoint + updated curate-and-complete tests

**Phase 6 — Multi-provider AI abstraction (Gemini + Anthropic)**
31. Provider abstraction: `anthropicProvider` + `geminiProvider` + `AI_PROVIDER` switch
32. Migrated all 3 AI-calling services to the provider abstraction
33. Env vars + package.json for the provider switch
34. Tests for provider abstraction + migrated services
35. Ran full suite + verified no controller/frontend contract breakage

**Phase 7 — Synthetic seed data + ReAct recommendation engine ("Task 1" / "Task 2")**
36. Zod schemas for seed data (wardrobe items + mock user profiles)
37. Seed generator script (100+ wardrobe items + mock user profiles, JSON-file output)
38. `recommendationService`: hard constraints + silhouette rules + ReAct pipeline
39. Recommendation response Zod schema
40. Tests + runnable smoke-test script for the recommendation pipeline

**Phase 8 — DB architecture consolidation + CRUD endpoints ("Task 3")**
41. Consolidated Prisma schema per the Task 3 spec (renames, `OutfitHistory` model, removed dead `Outfit`/`OutfitItem`)
42. Migrations + client regeneration
43. Updated dependent services for renamed fields
44. `recommendationService`: added failure codes for controller status mapping
45. `POST`/`GET /api/clothing` CRUD endpoints
46. `POST /api/outfits/generate` endpoint
47. Updated existing tests for renamed fields + new tests

**Phase 9 — Live Neon database**
48. Applied migrations to the live Neon DB (`prisma migrate deploy`)
49. Built a real DB-writing seed script (`prisma/seed.js` — didn't exist before; the Task 1 generator only wrote JSON)
50. Ran the seed against the live DB (found and fixed a category-distribution bug along the way)
51. Verified live connection: booted the server, ran the full test suite, hit live endpoints as a real seeded user

**Phase 10 — Context handoff**
- Created `PROJECT_STATE.md` (this file) — and, in doing so, corrected a factual error in the handoff request: Cloudinary had **not** actually been integrated at that point (grepped the repo to confirm), contrary to what the request assumed.

**Phase 11 — Cloudinary integration ("Task 4") — this update**
52. Installed the `cloudinary` npm SDK (`backend/package.json`)
53. Added `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` to `.env` and `.env.example` (placeholders — no real Cloudinary account provided this time)
54. Rewrote `services/imageStorageService.js`: removed all local-disk code (`uploadsDir`, `saveBase64Image`, `readImageFileAsBase64`), added `uploadImageToCloudinary()` (lazy-configured client, `quality: 'auto'` + `fetch_format: 'auto'` for mobile-optimized delivery), made `resolveImagePayloadFromRequest()` async
55. Updated call sites: `closetRoutes.js` + `clothingRoutes.js` switched multer from `diskStorage` to `memoryStorage` (image buffer goes straight to Cloudinary, never touches disk); `closetController.js` now awaits the async `resolveImagePayloadFromRequest` and wraps it in the existing try/catch
56. Rewrote `tests/imageStorageService.test.js` for the Cloudinary-based implementation (mocked the `cloudinary` SDK); updated `tests/closetController.test.js`'s mocks to `mockResolvedValue`. Full suite: **128/128 passing** (up from 125 — 3 new Cloudinary-specific tests)
57. Live-verified: booted the server, called `POST /api/clothing` with a real base64 image as a real seeded user — request reached Cloudinary's actual API and got Cloudinary's own error (`"Unknown API key your-cloudinary-api-key"`), confirming correct wiring up to the real credential boundary. Confirmed no file was written to `backend/uploads/` during the request (local-disk path fully retired).

**Phase 12 — Real Cloudinary credentials + a real bug found and fixed**
58. User added real `CLOUDINARY_CLOUD_NAME`/`CLOUDINARY_API_KEY`/`CLOUDINARY_API_SECRET` to `.env`.
59. Re-ran the live smoke test. `POST /api/clothing` now got a **Gemini** error ("API key not valid") instead of a Cloudinary one — meaning the Cloudinary step silently succeeded and the request moved on. Isolated `uploadImageToCloudinary()` directly (bypassing the AI step) and got back a real `https://res.cloudinary.com/...` URL — confirmed reachable (`HTTP 200`, real image bytes).
60. **Bug found while verifying against the real account:** the returned URL did **not** contain any `f_auto`/`q_auto` transformation segment, meaning requirement 4 ("compression parameters applied before saving") was silently unmet — `quality`/`fetch_format` passed to `cloudinary.uploader.upload()` do **not** get baked into the response's `secure_url`; that field always points at the unoptimized original. Confirmed empirically (uploaded the same image both ways side-by-side) that `cloudinary.url(publicId, { quality: 'auto', fetch_format: 'auto', ... })` is what actually produces an optimized delivery URL (`.../image/upload/f_auto,q_auto/v.../...`).
61. **Fixed** `uploadImageToCloudinary()`: upload call no longer passes `quality`/`fetch_format` (they had no effect there); the function now explicitly builds the delivery URL via `cloudinary.url(result.public_id, { secure: true, quality: 'auto', fetch_format: 'auto', version: result.version })` and returns that instead of `result.secure_url`.
62. Rewrote `tests/imageStorageService.test.js`'s Cloudinary-upload assertions to match (added a `cloudinary.url` mock, asserts upload is called *without* the transformation params and `url()` is called *with* them). Full suite still **128/128 passing**.
63. Re-verified against the real account: the corrected function now returns a URL containing both `f_auto` and `q_auto`, and that exact URL is publicly reachable (`HTTP 200`, correct `content-type`). Re-hit the real `POST /api/clothing` endpoint once more to confirm the fixed code path is what's actually running.

**Phase 13 — Real Gemini key + end-to-end smoke test of `POST /api/clothing`**
64. User added a real `GEMINI_API_KEY`. Booted the server, signed a JWT for seeded user `demo1@klosetly.ai`, hit `POST /api/clothing` with a real image (`klosetLogo.jpg`) — got a Gemini error: `models/gemini-2.5-flash` returns 404 "no longer available to new users" (Google deprecated it for this account despite it still appearing in `ListModels`).
65. Probed `ListModels` + tried `generateContent` directly against a few flash variants with the same key: `gemini-2.0-flash` → quota=0 on the free tier (billing-gated, not a 404); `gemini-2.5-flash-lite` → same "no longer available" 404; `gemini-flash-latest` → succeeded.
66. Updated `GEMINI_MODEL` in `backend/.env` from `gemini-2.5-flash` to `gemini-flash-latest` (no code changes — this is exactly the provider-abstraction env switch already in place). Restarted the server, re-ran the smoke test.
67. **Full pipeline confirmed live end-to-end:** `POST /api/clothing` with a real photo → `200 OK` with a complete `ClothingItem` JSON — Cloudinary URL (`https://res.cloudinary.com/aktfdkgt/.../f_auto,q_auto/...`) independently confirmed publicly reachable (`HTTP 200`), Gemini Vision categorization populated real values (category/subCategory/silhouette/dominantColors/formalityScore/warmthRating), and the row was independently re-queried straight from Neon via a fresh Prisma client to confirm real persistence (not just an echoed response).

**Phase 14 — Smoke-tested every remaining AI-calling endpoint; found and fixed a real Gemini thinking-token bug**
68. Smoke-tested the other 5 AI endpoints against the live server: `POST /api/v1/closet/upload-categorize` ✅ and `POST /api/v1/user/profile/extract-photo` ✅ passed immediately. `POST /api/v1/stylist/generate`, `POST /api/v1/stylist/curate-and-complete`, `POST /api/outfits/generate`, and the legacy `POST /api/stylist/generate-outfit` **all failed** with `"Gemini returned a response that was not valid JSON"`.
69. **Root cause:** `gemini-flash-latest` is a "thinking" model — it spends part of its `maxOutputTokens` budget on invisible internal reasoning before writing the actual JSON. Reproduced directly against the live API: a trivial 3-item prompt burned 472 of a 1024-token budget on `thoughtsTokenCount`, leaving only 72 for real output. The stylist/outfit endpoints reason over full wardrobes (up to 24 items) with a tighter 1024–1536 token budget, so the entire budget got consumed by thinking, `response.text` came back empty/truncated, and `JSON.parse` failed. The two endpoints that passed (image categorization, profile extraction) apparently need less thinking for single-image classification and stayed under budget.
70. **Fixed** in `lib/providers/geminiProvider.js`: added `thinkingConfig` to the Gemini `generateContent` call. First tried `{ thinkingBudget: 0 }` (fully disable thinking) — this model rejects that outright with `400 INVALID_ARGUMENT` (confirmed by direct probing: `0` → error, `1`/`128`/`-1` → all accepted). Settled on `{ thinkingBudget: 128 }`, the lowest budget that both (a) is accepted by the API and (b) leaves it enough room to still produce a short internal plan without meaningfully eating into `maxOutputTokens`.
71. Also raised `maxTokens` for headroom in the 3 services that reason over full wardrobes/candidate lists: `services/claudeStylistService.js`'s `generateOutfitRecommendation` (1024→2048) and `generateCuratedOutfit` (1024→2048) and `generateCurationWithGap` (1536→2560); `services/recommendationService.js`'s `generateStyledOutfit` call (1536→2560). Image-categorization/profile-extraction services were left untouched (already passing, no evidence they need more).
72. Re-ran all 4 previously-failing endpoints after the fix — **all 6 AI endpoints across the whole backend now pass** with real Gemini responses, real Cloudinary/Neon writes where applicable. No test suite was run for this change yet (see Known Gaps) — verification was live/manual via curl against the running server only.

**Phase 15 — Hybrid categorization pipeline (AI Vision + backend rule engine)**
73. Goal: cut Gemini token usage / latency in `POST /api/v1/closet/upload-categorize` (and its `POST /api/clothing` alias) by having the AI only extract what it can actually see in a photo (`category`, `sub_category`, `dominant_colors`), and deriving `silhouette`/`formalityScore`/`warmthRating` deterministically from `sub_category` via a new rule engine instead of asking the vision model to guess them.
74. Added `utils/clothingScorer.js` — `calculateDerivedAttributes(subCategory)`: keyword-matches a lowercased `subCategory` against ~25 rules (t-shirt/polo/shirt/blazer/coat/jeans/sneakers/boots/belt/etc.) and returns `{silhouette, formalityScore, warmthRating}`; falls back to a sane default (`Tailored`/5/2) for anything unrecognized rather than throwing. **Deliberately kept `formalityScore` on the existing 1-10 scale** (not the 1-5 the request described) — 1-10 is load-bearing elsewhere (`retrievalService.js`'s formality-tolerance matching, `CreateClothingItemManualSchema`, seed data, the Prisma column itself); switching it would've silently desynced this path from everything else. `warmthRating` is 1-5 as requested.
75. Trimmed `services/closetCategorizationService.js`'s Gemini prompt/schema down to `category`/`sub_category`/`dominant_colors` only (removed `silhouette`/`formality_score`/`warmth_rating`); `maxTokens` 1024→512.
76. `schemas/closetSchemas.js`: added `ClothingItemVisionExtractionSchema` (the new lightweight AI-response shape) alongside the existing `ClothingItemExtractionSchema` (now used to validate the *merged* AI+rule-engine object right before the DB write, as a final sanity check).
77. `controllers/closetController.js`'s `uploadAndCategorize`: validates the lightweight AI response → `calculateDerivedAttributes(sub_category)` → merges into the full shape → validates that → persists. No change to the multer/Cloudinary/response-shape parts of the flow.
78. Added `tests/clothingScorer.test.js`; updated `tests/closetCategorizationService.test.js` and `tests/closetController.test.js` for the new prompt/schema/token-budget and derived (not AI-guessed) formality/warmth values. Full suite: **132/132 passing** (up from 128).
79. **Live-verified** against the real Gemini/Cloudinary/Neon stack: `POST /api/clothing` with `klosetLogo.jpg` → `200 OK`, `subCategory: "Pin"` → rule engine correctly derived `silhouette: "Slim"`, `formalityScore: 5`, `warmthRating: 1` (matches the `pin`/`brooch`/`jewelry` rule) — independently re-queried from Neon via a fresh Prisma client to confirm real persistence.
80. **Measured actual token savings** by calling the real Gemini API directly with the old 6-field vs. new 3-field prompt/schema on the same real photo: prompt text tokens 63→25 (**-60%**), output tokens 39→20 (**-49%**). Total tokens per call only dropped ~6% (1366→1284) — the image itself is a fixed ~1089-token cost no prompt trimming can reduce, so that's the real ceiling on total-token savings here, distinct from the prompt/output-token wins which are substantial.
81. Ran into the Gemini free-tier daily quota (20 requests/day for the resolved `gemini-3.6-flash` model) mid-verification from cumulative testing this session — waited for the reset window and re-ran successfully. Not a code issue, just a quota ceiling worth knowing about for future live testing today.

**Phase 16 — Client + server image compression pipeline**
82. Goal: cut Cloudinary storage/bandwidth by compressing images both before upload (client) and at/after upload (server).
83. **Frontend** (`frontend/src/components/UploadSection.tsx`): installed `browser-image-compression`. `UploadSection` was previously a **fully simulated demo** — no file was ever actually sent anywhere, its "Compressing image payload to 420KB..." log was a hardcoded string on a fake timer (confirmed via repo-wide grep: no `fetch`/`axios`/`FormData` call exists anywhere in the closet-upload path). Flagged this to the user rather than silently building a full upload-to-backend wire-up that wasn't asked for. Replaced the fake timer with a real `imageCompression()` call (`maxSizeMB: 0.5`, `maxWidthOrHeight: 1080`, `fileType: 'image/webp'`, `useWebWorker: true`) at the actual file-selection point (`handleFileChange`/`handleDrop` → `beginPreprocessing`), with the existing "Pre-processing" panel now doubling as the real loading indicator. Logs real before/after sizes to the console. Broadened `onPreprocessComplete`'s signature to optionally receive the compressed `File` (backward compatible — existing zero-arg callers still type-check) so it's ready to feed a real upload call whenever that gets wired up.
84. **Backend** (`backend/services/imageStorageService.js`): `uploadImageToCloudinary()` now passes an incoming `transformation: [{ width: 1080, height: 1080, crop: 'limit' }]` to `uploader.upload()`, which actually resizes the *stored* master (verified: a 2400x1800 test image came back 1080x810). Delivery URL (built via `cloudinary.url()`, same pattern as Phase 12) now uses `quality: 'auto:eco'` instead of `'auto'`. Logs original-vs-stored size and % savings to the console on every upload.
85. **Found a second instance of the Phase-12-class bug empirically**, this time worse: putting `quality: 'auto:eco'`/`fetch_format: 'auto'` *inside* the incoming `transformation` array (not just as top-level upload params, which was the original Phase-12 finding) also doesn't work — and actively backfires. A live test uploading the same JPEG with `quality`/`fetch_format` nested in the transform came back as a **272KB PNG from a 265KB JPEG source** (larger, wrong format) instead of smaller, because "auto" quality/format need request-time browser context (Accept headers) that doesn't exist at upload time. Confirmed the fix is unchanged from Phase 12: `quality`/`fetch_format` belong exclusively in the `cloudinary.url()` delivery-time call; only `width`/`height`/`crop` belong in the upload-time `transformation`. Documented this directly in the function's docstring so it doesn't get re-discovered the hard way a third time.
86. Updated `tests/imageStorageService.test.js` for the new `transformation` upload param and `auto:eco` delivery quality. Full backend suite: **132/132 passing**.
87. **Live-verified against the real Cloudinary account** (bypassing Gemini entirely — the free-tier daily quota, see Phase 15, was likely still exhausted from cumulative testing): uploaded a synthetic 2400x1800 test JPEG (258.8KB) → stored master resized to 1080x810 / 223.8KB (13.5% smaller from resize alone) → delivered via the `f_auto,q_auto:eco` URL at **170.7KB (35.6% smaller than the original)**, confirmed reachable (`HTTP 200`) — and that's *without* WebP/AVIF negotiation, since `curl` doesn't send an `Accept: image/webp` header the way a real browser would; real-browser savings would be larger still. Cleaned up the test upload from the live account afterward (`cloudinary.uploader.destroy`).
88. **Live-verified the frontend compression** in a real browser (Vite dev server via the Browser pane): simulated a real file selection (fetched `frontend/public/klosetLogo.jpg`, 259695 bytes, via the DOM File API + `DataTransfer`, since the Browser pane tool has no native file-picker action) and dispatched a real `change` event on the file input. Console showed the real compression run: **`254KB -> 121KB (52.2% smaller, image/webp)`** — confirms the actual `browser-image-compression` call executes on real file selection, converts to WebP, and the existing pre-processing UI/AI-Stylist-modal flow completes correctly afterward. No console errors.
89. Not yet tested: an end-to-end run where the *client-compressed* file is what actually reaches Cloudinary — since there's still no real network call wired from the frontend upload UI to any backend endpoint (see Known Gaps #3, unchanged). Client-side and server-side compression were each verified independently, in their own real environments, but not yet chained together over the network.

**Phase 17 — Wired the frontend upload UI to the real backend (closing the gap flagged at the end of Phase 16)**
90. User reported the My Closet upload button/dropzone "does nothing" — no item saved or rendered. Ran a background audit agent first rather than guessing: confirmed **zero** network wiring existed anywhere in the closet-upload path (this was already suspected/flagged at the end of Phase 16, now confirmed root cause). Also surfaced two bonus findings: `ThriftBagView.tsx:93` has a stray `axios.post` to a **stale port 5000** (backend is 5001) — left untouched, out of scope for this fix, but worth a follow-up; and every existing network call in the frontend hardcodes `http://localhost:5001` inline (no shared client, no env var) — `HomeHeroView.tsx:58`, `ShopView.tsx:242`.
91. **Auth blocker, and the judgment call made to unblock it:** `POST /api/clothing` requires a Bearer JWT (`requireAuth` middleware) but the frontend has **no login flow, no token storage, nothing auth-related anywhere** — confirmed via the audit. Since the backend itself already operates this way (JWT_SECRET is a hand-typed placeholder, tokens are "assumed to come from elsewhere or hand-signed for testing" per the Known Gaps list), used the same stopgap: hand-signed a long-lived (365d) JWT for the already-seeded `demo1@klosetly.ai` user, stored as `VITE_DEMO_JWT` in a new `frontend/.env` (auto-gitignored — root `.gitignore`'s `.env` pattern matches at every directory level, confirmed, no new gitignore entry needed) + `frontend/.env.example` with instructions for signing a fresh one. **This is explicitly a stopgap, not real auth** — flagging clearly rather than burying it: every request from the frontend authenticates as the same one demo user until a real login flow exists.
92. New `frontend/src/api/clothing.ts`: `uploadClothingItem(file)` — builds `FormData` with field name `image` (matches multer's `upload.single('image')` in `clothingRoutes.js`), POSTs to `${VITE_API_BASE_URL}/api/clothing` with the demo JWT, deliberately does **not** set `Content-Type` (browser sets the multipart boundary itself — setting it manually breaks the upload), and throws a typed `ClothingUploadError` with a specific message for each failure mode (network unreachable, non-2xx, malformed JSON, `success:false`). Also `mapClothingItemToClosetCard(item)` — adapts a real backend `ClothingItem` into the mock-shaped `{id,title,category,description,price,img,utilizationScore,daysIdle}` the closet grid renders (`MyClosetView.tsx`'s `initialClosetItems` shape) — synthesizes `description` from real `dominantColors`/`silhouette`, sets `price: '—'` (honestly absent, not fabricated — the backend has no price concept for owned wardrobe items), `utilizationScore: 0` and `daysIdle: 'Never worn yet'` for a freshly-uploaded item (`usageCount`/`lastWornAt` are genuinely 0/null at creation).
93. **Endpoint choice**: used `POST /api/clothing` over `POST /api/v1/closet/upload-categorize` — both are backed by the exact same controller function (`closetController.uploadAndCategorize`) for a multipart payload, so functionally identical; `/api/clothing` picked as the primary REST resource endpoint. Documented the equivalence in `clothing.ts`'s docstring so this doesn't need re-deriving later.
94. `types.ts`: added `ClothingItem` (mirrors the Prisma model/backend response) and `ClosetCardItem` (the grid's actual render shape) — first real TypeScript types for wardrobe data in the frontend; everything else in this area was still `any[]`.
95. `UploadSection.tsx`: no changes to its compression responsibility (Phase 16, unchanged) — but added a `disabled` prop so the parent can lock file selection during the *network* upload phase, which is a separate window in time from the component's own internal compression phase (`isBusy = isPreprocessing || disabled`). Applied to the file input and all 4 Choose-File/Take-Photo button variants (both the embedded-luxury and default layouts) plus the dropzone's drop handler.
96. `MyClosetView.tsx`: `handleUploadComplete` is now `async (file?: File)` — calls `uploadClothingItem`, maps the result, calls a new `onClosetItemAdded` prop to append it to the shared `closetItems` list (bubbled up to `App.tsx`, which owns that state), auto-switches to the "Browse Collection" tab so the new item is immediately visible (the literal "refreshes the wardrobe list immediately" ask), and shows a toast — success or failure — that auto-dismisses after 4s. A "Uploading & categorizing your item..." status line shows during the network phase. No toast library was added; built a ~15-line local toast (this component is still the only consumer, so no shared/context-based system was justified yet).
97. `App.tsx`: added `handleClosetItemAdded` — `setClosetItems(prev => [item, ...prev])`, prepending so the newest upload shows first. This is the **first** mutator that adds to `closetItems`; previously the only mutator removed items (`handleThriftItAction`'s filter).
98. **Live-verified the entire chain in a real browser against the real backend/Cloudinary/Gemini/Neon stack** (Vite dev server + backend, both real, via the Browser pane — simulated a real file selection the same way as Phase 15/16, since the Browser pane tool has no native file-picker action): network tab showed the correct CORS preflight (`OPTIONS → 204`) then `POST http://localhost:5001/api/clothing → 200 OK`; console showed the full compression chain end to end — **client 254KB→121KB (WebP) → server-received 121.2KB→33.1KB stored (87% total reduction from the original 259.7KB)**; the new item ("Slim Green Pin", real Gemini-categorized + clothingScorer-derived attributes) appeared **prepended** in the Browse Collection grid immediately, with zero console errors.
99. **Live-verified the error path too**, not just happy path: stopped the backend mid-session, dispatched another upload — client-side compression still succeeded (independent step), the network request failed with `net::ERR_CONNECTION_REFUSED` as expected, and the UI showed the exact designed error toast: *"Could not reach the backend at http://localhost:5001. Is the server running?"* — confirming the failure is caught and surfaced, not silently swallowed or left hanging. Restarted the backend afterward and left both the toast/loading states verified working in both directions.
100. **Known limitation, stated plainly**: the demo-JWT approach means every upload from any browser session authenticates as the same single seeded user (`demo1@klosetly.ai`) — there is still no real login/signup flow. This was the pragmatic call to make the literal ask ("fix the disconnect, test it") actually testable today; a real auth system is a separate, larger piece of work not attempted here.

**Phase 18 — Gemini model-fallback chain + fail-safe DB insertion (429 quota resilience)**
101. User hit `429 RESOURCE_EXHAUSTED` from `gemini-3.6-flash` (the model `gemini-flash-latest` currently resolves to) blocking `POST /api/clothing` entirely. Also swapped in a **new** `GEMINI_API_KEY` in `.env` around this time (noted, not reverted).
102. **Model fallback (`lib/providers/geminiProvider.js`)**: before hardcoding a fallback list, live-probed every model the user suggested plus the ones already known from Phase 13 against the *current* key — `gemini-2.5-flash` and `gemini-1.5-flash` (both explicitly suggested by the user) came back `404` for this account/key, unconditionally, regardless of quota state; using either as a fallback would've been dead weight that always fails. `gemini-2.0-flash` still 429s (real quota exhaustion, not deprecation) and `gemini-flash-lite-latest` is live and working — so the actual chain implemented is `[GEMINI_MODEL env var, 'gemini-flash-latest', 'gemini-flash-lite-latest', 'gemini-2.0-flash']`, deduplicated. `generateStructuredContent` now walks this chain, catching `ApiError` (imported from `@google/genai`) and falling through to the next model only on status `429`/`404`/`503` (availability issues) — a `400` (e.g. bad request/invalid argument) fails fast without wasting retries across every model, since that's a request bug no model swap fixes. Logs a `console.warn` on each fallback.
103. **Fail-safe DB insertion (`controllers/closetController.js`)**: wrapped only the `categorizeClothingImage()` call in its own try/catch (not the whole handler) — on any failure, logs a `console.warn` and substitutes `FALLBACK_VISION_EXTRACTION` (`category: 'Top'`, `sub_category: 'Shirt'`, `dominant_colors: ['Unknown']`), then the existing pipeline continues unchanged (rule-engine `calculateDerivedAttributes` still runs for real against `'Shirt'`, Cloudinary upload is untouched, Neon write proceeds normally). **Deviated from the user's literal suggested fallback category `'Topwear'`** — `CLOTHING_CATEGORIES` (the Zod enum / Prisma-validated set) is `['Top', 'Bottom', 'Footwear', 'Outerwear', 'Accessory']`; `'Topwear'` isn't a member and would have failed the very validation step this fix exists to survive, so substituted the closest valid value, `'Top'`.
104. Updated `tests/geminiProvider.test.js` (added an exported `ApiError` mock class; new tests for the fallback-on-429, fallback-on-404, no-fallback-on-400, and all-models-exhausted cases) and `tests/closetController.test.js` (replaced the old "throws → 500" test, since that's no longer the behavior, with one asserting the fallback item still gets created and returns 200, plus a new test confirming a genuinely non-AI failure — e.g. the database — still correctly returns 500). Full suite: **138/138 passing** (up from 132).
105. **Live-verified both fixes for real, not just in mocked tests** — server restarted with the real key first: a normal upload succeeded using real Gemini output (quota was available at that moment, confirming no regression on the happy path). Then, to actually exercise the fail-safe path end-to-end rather than trust the unit tests alone: backed up `.env`, temporarily swapped in a deliberately invalid `GEMINI_API_KEY`, restarted, and re-uploaded — got back `200 OK` with the item saved under fallback metadata (`"Tailored Unknown Shirt"`, `category: Top`, `dominantColors: ['Unknown']`, plus real rule-engine-derived `silhouette`/`formalityScore`/`warmthRating` for `'Shirt'`), confirmed via the server log that the failure was caught with a clean `console.warn` (no crash, no stack trace — the invalid-key error was a `400`, correctly identified as non-retryable so it failed fast rather than cycling all 3 models pointlessly), then restored the real key from the backup (diffed byte-identical against the original) and restarted again. Finally confirmed via `GET /api/clothing` that the fallback-created item persists in Neon and appears in the returned array, exactly as asked.

---

## Completed Work (by subsystem)

### 1. Database Schema & Migrations (Prisma)

Models in `backend/prisma/schema.prisma`: `User` (identity only), `UserProfile` (1:1, body/skin/location/color-palette/raw Vision JSON), `ClothingItem` (name/category/subCategory/silhouette/dominantColors/formalityScore/warmthRating/usageCount/lastWornAt/isLaundry/imageUrl), `PartnerProduct` (B2B catalog, still uses `color` not `dominantColors` — known asymmetry), `OutfitHistory` (topId/bottomId/outerwearId-nullable/footwearId as real FKs to ClothingItem, rating/wornDate/weatherCondition/stylingRationale).

- `bodySilhouette`/`skinUndertone`/`silhouette` are plain `String` columns, not Prisma enums — the AI Vision prompt's JSON schema is the real contract, enforced by Zod.
- Old `Outfit`/`OutfitItem` were removed (confirmed dead via grep) in favor of `OutfitHistory`.
- Indexes: `@@index([userId, category])`, `@@index([userId, isLaundry])`, `@@index([warmthRating])` on ClothingItem; `@@index([userId])` on OutfitHistory; `@@index([category])` on PartnerProduct.
- Migrations (`prisma/migrations/`): `20260808000000_init_wardrobe_schema`, `20260808010000_add_wardrobe_indexes` — both applied for real via `npx prisma migrate deploy` against the live Neon DB.

### 2. Live Database (Neon.tech) — ✅ COMPLETED

- `DATABASE_URL` in `backend/.env` is a real Neon connection string (confirmed gitignored, never committed).
- Seeded via `backend/prisma/seed.js` (`npx prisma db seed`): 3 demo users (`demo1/2/3@klosetly.ai`), each with a `UserProfile` and 24 `ClothingItem` rows (6 per category). Idempotent (upserts users, skips re-seeding items if present).
- Live-verified end-to-end: real `GET`/`POST /api/clothing` round-trips, AI-dependent endpoints reach the correct (AI-provider) boundary rather than any DB error.

### 3. Image Storage — Cloudinary — ✅ COMPLETED (real account, live-verified, one bug fixed)

- `services/imageStorageService.js`: `uploadImageToCloudinary(base64Data, mimeType)` uploads a data URI directly (no temp files) with an incoming `transformation: [{ width: 1080, height: 1080, crop: 'limit' }]` (resizes the actual stored master — verified), then explicitly builds the delivery URL via `cloudinary.url(result.public_id, { secure: true, quality: 'auto:eco', fetch_format: 'auto', version: result.version })` for mobile-optimized delivery. **Do not** return `result.secure_url` from the upload call directly, and **do not** put `quality`/`fetch_format` anywhere in the upload-time `transformation` either — verified twice empirically (Phase 12, then Phase 16 again inside the `transformation` array) that "auto" quality/format need delivery-time browser context and can make the *stored* file larger/wrong-format if applied at upload time; only `cloudinary.url()` bakes `f_auto,q_auto:eco` into the path correctly. Logs original-vs-stored size to the console on every upload (Phase 16). Client is lazily configured from env vars on first use (same pattern as the AI provider modules) so a missing key fails clearly at call time.
- Real credentials are in `.env` (`CLOUDINARY_CLOUD_NAME=aktfdkgt` + real key/secret) — live-tested: uploads succeed, returned URLs are publicly reachable and contain `f_auto,q_auto:eco`. Phase 16 measured real savings on a 258.8KB test image: 223.8KB stored (resize only), 170.7KB delivered (resize+quality, no WebP negotiation from `curl`) — 35.6% smaller end to end, more with a real browser's WebP/AVIF support.
- Client-side pre-compression also exists now (`frontend/src/components/UploadSection.tsx`, Phase 16) — `browser-image-compression` at 0.5MB/1080px/WebP, live-verified in-browser (254KB→121KB, 52.2% smaller) — but nothing in the frontend actually sends the compressed file to this backend yet (see Known Gaps #3); the two halves of the pipeline are each real and independently verified, not yet connected to each other.
- `resolveImagePayloadFromRequest(req, schema)` — now **async** — handles both a multer memory-buffer upload and a JSON-body base64 string, uploads either to Cloudinary, and returns `{ base64Data, mimeType, imageUrl }` (or `{ validationError }`).
- `parseBase64Image` is unchanged (pure, no I/O).
- Consumers: `closetController.js` (`uploadAndCategorize`, awaits it), `clothingController.js` (delegates to the above for the auto-categorize path). `userProfileController.js` only ever used `parseBase64Image` (photos are deliberately never persisted there, for privacy) — untouched.
- `closetRoutes.js` / `clothingRoutes.js` multer configs switched from `diskStorage` to `memoryStorage` — the upload buffer goes straight to Cloudinary.
- Local disk (`backend/uploads/`) is no longer written to by any wardrobe/closet code path. (It still exists physically with old leftover test files from before this change, and is still used by the unrelated legacy `analyzeRoutes.js` silhouette-analysis feature, which has its own independent multer setup — not touched.)

### 4. AI Provider Abstraction

- `lib/aiProvider.js` — `generateStructuredContent({ prompt, image?, responseSchema, toolName, maxTokens })`, routes to Gemini or Anthropic based on `AI_PROVIDER`.
- `lib/providers/geminiProvider.js` (`@google/genai`, `gemini-2.5-flash`, `responseJsonSchema`) and `lib/providers/anthropicProvider.js` (tool-use forcing) — same schema objects work for both, no translation layer.
- All 3 AI-calling services use this abstraction: `closetCategorizationService.js`, `profileVisionService.js`, `claudeStylistService.js`.

### 5. Backend Endpoints (mounted in `backend/app.js`)

| Method & Path | Auth | Purpose |
|---|---|---|
| `POST /api/stylist/generate-outfit` | none | Legacy/earliest pipeline. |
| `POST /api/v1/stylist/generate` | JWT | Event/weather → curated outfit. Redis-cached 12h. |
| `POST /api/v1/stylist/curate-and-complete` | JWT | Closet outfit + B2B "missing piece" gap-fill. |
| `POST /api/v1/closet/upload-categorize` | JWT | Photo → Cloudinary → Vision categorization → new ClothingItem. |
| `POST /api/v1/user/profile/extract-photo` | JWT | Full-body photo → Vision body-shape/color profile → upserts UserProfile. Photo never persisted anywhere (privacy). |
| `POST /api/clothing` | JWT | Create ClothingItem — auto (photo, via Cloudinary) or manual (direct metadata JSON). |
| `GET /api/clothing` | JWT | List wardrobe, filterable by `category`/`minWarmth`/`maxWarmth`/`isLaundry`. |
| `POST /api/outfits/generate` | JWT | Real wardrobe + profile → ReAct `recommendationService` → persists to `OutfitHistory`. |

All documented at `/api-docs`.

### 6. ReAct Recommendation Pipeline (`services/recommendationService.js`)

Hard weather constraint (excludes heavy Outerwear when `ambientTempC >= 24`), silhouette compatibility rule (blocks two voluminous silhouettes paired together), Thought→Action→Observation prompt, forced structured JSON, post-validation of the AI's actual picks with a `code` field (`NO_CANDIDATES`/`SCHEMA_INVALID`/`POST_VALIDATION_FAILED`) for HTTP status mapping.

### 7. Seed / Synthetic Data Generators

- `scripts/seedWardrobe.js` — JSON-file generator (100+ items, mock profiles).
- `prisma/seed.js` — the actual DB-writing seeder (rescales warmth 1-10→1-5, adds placeholder `imageUrl`, per-category-balanced slicing).
- `scripts/testRecommendationPipeline.js` — standalone runnable smoke test.

### 8. Testing

**128 tests passing across 22 files** (`cd backend && npx vitest run`). All mocked at the module boundary — no test hits the real Neon DB, a real AI provider, or the real Cloudinary API.

---

## Files Created / Modified (backend)

**New directories:** `controllers/`, `routes/`, `services/`, `schemas/`, `lib/`, `middleware/`, `docs/`, `prisma/`, `scripts/`, `tests/`, `uploads/` (legacy, no longer written to by wardrobe code).

**Key files:** `app.js`, `prisma/{schema.prisma,seed.js,migrations/*}`, `lib/{prisma,redis,aiProvider}.js`, `lib/providers/{anthropicProvider,geminiProvider}.js`, `middleware/authMiddleware.js`, `controllers/*.js` (7 files), `routes/*.js` (6 new + `analyzeRoutes.js`/`thriftRoutes.js`/`productRoutes.js` pre-existing), `services/*.js` (10 files, including the rewritten `imageStorageService.js`), `schemas/*.js` (8 files), `scripts/*.js` (2 files), `docs/swagger.js`, `tests/*.test.js` (22 files).

**Modified pre-existing files:** `.env`, `.env.example`, `package.json`, `seed.js` (legacy content untouched), `server.js` (thinned to just the listener), `controllers/productController.js` (unrelated legacy tweak, not part of this work).

**Frontend:** unchanged since Phase 2 — `AiStylistModal.tsx`, `MyClosetView.tsx` wiring, `App.tsx` route cleanup. Still not connected to any backend work from Phase 3 onward.

---

## Environment Variables (`backend/.env`, gitignored — confirmed never committed)

| Variable | Status |
|---|---|
| `DATABASE_URL` | ✅ Real, live Neon Postgres connection string |
| `AI_PROVIDER` | ✅ Set to `gemini` |
| `GEMINI_API_KEY` | ✅ Real (Google AI Studio) |
| `GEMINI_MODEL` | ✅ `gemini-flash-latest` (changed from `gemini-2.5-flash` — Google returns 404 "no longer available to new users" for that model name on this account; `gemini-2.0-flash` also fails, but with a zero-quota free-tier error, not a 404) |
| `ANTHROPIC_API_KEY` | ⚠️ Placeholder (fallback provider) |
| `JWT_SECRET` | ⚠️ Placeholder |
| `REDIS_URL` | ⚠️ Points to `localhost:6379`, not verified against a running instance |
| `CLOUDINARY_CLOUD_NAME` | ✅ Real (`aktfdkgt`) |
| `CLOUDINARY_API_KEY` | ✅ Real |
| `CLOUDINARY_API_SECRET` | ✅ Real |
| `MONGO_URI` | Legacy, unrelated |

`.env.example` intentionally has placeholders only — never put real secrets there, it's version-controlled.

---

## Known Gaps / Not Done

1. ✅ **Resolved (Phase 13, verified Phase 15).** `GEMINI_API_KEY` is real, `GEMINI_MODEL` is `gemini-flash-latest`. All 6 AI-calling endpoints live-verified individually and passing (closet categorization, profile extraction, both stylist pipelines, outfit generation, the legacy stylist route). (`ANTHROPIC_API_KEY` is still a placeholder but is only the fallback provider, toggled via `AI_PROVIDER=anthropic`; not currently in the critical path.)
2. **Redis caching is minimal** — see "Next Steps" below, this is Task 4.
3. **Frontend integration — partially resolved (Phase 17).** My Closet's photo upload → `POST /api/clothing` is now real and live-verified end to end. Everything else (`POST /api/outfits/generate`, both stylist pipelines, the rest of the wardrobe grid beyond a fresh upload) still has no frontend consumer.
4. **No real auth/login flow — stopgap only (Phase 17).** The one wired frontend call authenticates via a hand-signed demo JWT (`frontend/.env`'s `VITE_DEMO_JWT`) for a single seeded user; every upload from any browser session is attributed to that same user. A real login/signup flow is still entirely unbuilt, frontend or backend.
5. **`PartnerProduct.color`** not renamed to `dominantColors` (harmless asymmetry).
6. **`ThriftBagView.tsx:93`** has a stray `axios.post('http://localhost:5000/...')` — stale port (backend is 5001). Found during the Phase 17 audit, not fixed (out of scope for the upload-wiring fix, and not something this session touched otherwise).

Cloudinary and Neon are both fully resolved — not gaps anymore (see Stack Overview above and Phases 9/11/12 in the task log).

---

## Next Steps — Task 4: Redis Caching Middleware & Queue Management

**What exists today** (starting point for Task 4, don't rebuild from scratch):
- `lib/redis.js` — a lazy-connect `ioredis` singleton (`REDIS_URL`, defaults to `redis://localhost:6379`), reused across module reloads the same way `lib/prisma.js` is. **Not yet verified against a real running Redis instance this session** — worth confirming first (`redis-cli ping` or similar, or point `REDIS_URL` at a hosted instance like Upstash).
- `services/cacheService.js` — narrow and single-purpose today: `buildStylistCacheKey(userId, event, weather)`, `getCachedOutfit(key)`, `setCachedOutfit(key, value, ttl)`. Hardcoded 12h TTL. Fails open (a Redis error just falls through to calling the AI provider — logs but doesn't throw). Used by exactly one call site: `controllers/stylistV1Controller.js` → `POST /api/v1/stylist/generate`.
- No queue library installed yet (no BullMQ/Bull/Agenda in `package.json`). No background job processing exists anywhere in the codebase — every request is handled synchronously within its HTTP request/response cycle, including slow AI calls.

**What "Task 4" likely means** (confirm scope with the user before starting — this wasn't specified beyond the title):
1. **Caching middleware** — generalize `cacheService.js`'s one-off pattern into reusable Express middleware (or a shared helper) so other expensive endpoints can opt into Redis caching without hand-rolling the get/set/key-building dance each time. Strong candidates given what's already built: `POST /api/v1/stylist/curate-and-complete`, `POST /api/outfits/generate`, `GET /api/clothing` (list queries) — none of these are cached today despite doing real AI calls or DB scans.
2. **Queue management** — likely means offloading slow/AI-bound work (image categorization, outfit generation) to a background job queue (e.g. BullMQ, which is Redis-backed and would reuse the existing `lib/redis.js` connection) so the HTTP response isn't blocked on a multi-second AI round-trip, plus retry/backoff handling for flaky AI provider calls.

**Before writing code:** clarify with the user — (a) which endpoints should get caching, (b) whether "queue management" means a real job queue (BullMQ) with async job status polling from the client, or something lighter (e.g. just request de-duplication/rate-limiting), and (c) whether a Redis instance is actually available to test against yet (none was verified this session).
