# NOVA REF — Gemini runtime and product audit

Audit date: 2026-12-21
Repository: amyn55380-png/nova-ref-public
Audit branch: nova-ref-v2.1-professional-hardening
Scope: source-level inspection of the mobile intake, case detail, truth-room, PDF report, analysis Edge Function, and existing static guardrail script.

## Verified in source (not a live-service test)

### Mobile product already present
- Expo / React Native app with tab screens for dashboard, case intake, truth room/history, PDF report, and account.
- Case intake stores a referee case before attempting provider processing, and uploads evidence to the private `case-evidence` bucket before enqueueing Gemini work.
- The picker accepts up to four selected image/video assets. The client and worker enforce a combined 50 MiB evidence cap.
- Accepted MIME types in the intake are MP4, QuickTime MOV, JPEG, PNG, and WEBP. The worker also accepts WEBM.
- The case-detail screen can open private evidence using a short-lived signed URL, shows the analysis run state, and offers a bounded retry path.
- PDF export is generated from the saved report data rather than a fabricated example.
- The app has explicit external-AI consent and 18+/professional-use self-attestations. The consent copy warns that unpaid Gemini API content may be used by Google to improve products and may be reviewed by people.
- The report separates observations, technical/geometric analysis, legal grounding, uncertainty, evidence integrity, and limitations.
- The backend pins `gemini-3.8-flash` in source and does not accept a paid model override from environment variables.
- The backend uses Gemini Files API for uploaded media, then passes file URIs to `generateContent`. Video metadata sets a sampling rate of 2 FPS.
- The backend has bounded provider retries, a durable Supabase pgmq queue, a geometry integrity gate for offside, and validates generated legal citation IDs against verified source passages.

### Critical product and reliability limitations
1. **No live backend verification in this audit.** The connected Supabase project inspection returned a permission error. Deployment version, Edge Function secrets, worker cron, Vault configuration, RLS, storage policies, migrations, and current Gemini key eligibility remain unverified.
2. **No real clip acceptance test.** Source code shows an intended pipeline, but does not prove that a real phone video completes upload → queue → Gemini → persisted analysis → report.
3. **No in-app video playback/trim review found in the intake screen.** The picker displays file names and sizes, not an actual playback/seek/trim experience. Add a native video playback dependency only after checking Expo SDK compatibility and native build impact; do not simulate playback with a static thumbnail.
4. **No clip duration preflight found.** The app checks count and size but does not read/validate duration before upload. A safe duration cap must be selected from tested Gemini model/endpoint limits, not guessed.
5. **2 FPS is a coarse sample, not frame-accurate VAR review.** It can miss brief contacts, exact ball-played moments, and transient infringements. Every timestamp must be labelled as sampled/estimated unless the source frame/time is independently established.
6. **AI-generated observation quality is not independently validated.** Model JSON parsing and legal citation grounding are present, but model visual claims still need a labeled real-footage test set and human comparison before any reliability claim.
7. **Free tier is not a service guarantee.** Quotas, model availability, account/project eligibility, and throughput can change. HTTP 429 hard quota exhaustion must stop cleanly; no paid fallback or billing enablement is permitted.
8. **Privacy is a release gate.** The free-tier data-use warning must remain visible immediately before consent. Do not upload confidential, personal, or restricted match footage unless the user is authorized and accepts the applicable terms.
9. **Emulator update test previously did not run to completion.** Emulator boot timed out. A build success is not an installation/update success.

## Required next implementation sequence

### Phase A — stabilize the existing pipeline
- Confirm Supabase project access and inspect the live deployment without printing secret values.
- Confirm migrations, private bucket policies, RLS, worker RPC permissions, active cron, and deployed Edge Function version.
- Confirm `GEMINI_API_KEY` exists as a secret and make one minimal authenticated readiness request against the exact pinned model. Never expose the key in app code, logs, or Git.
- Record sanitized provider status/category, model, request ID, retry count, and duration in the analysis run; never store API keys, JWTs, signed URLs, or raw provider bodies containing sensitive content.
- Add a hard provider capability probe that checks the pinned model can accept the required video input path before queueing a case. A failed probe must not discard the already-saved case/evidence.
- Add a test fixture with a short, user-owned, non-sensitive football clip. Compare sampled observations against a human-annotated reference and record misses/false observations. Do not use synthetic placeholder data.

### Phase B — improve the real video workflow
- Add native playback with seek/pause/replay and a clear clip metadata panel (duration, resolution, frame rate, size, MIME type) using an Expo-SDK-compatible video package.
- Add pre-upload validation for duration, file count, file size, supported codec/container, and total evidence size. Show exact per-file failure reasons.
- Add a visible upload/queue/processing/result state machine with cancel-before-submit, retry-after-failure, and safe refresh. Never create duplicate analysis runs on repeated taps.
- Show which video was actually processed, actual sampled frame timestamps, sampling rate, provider model, and whether timestamps are exact or estimated.
- Separate video-level observations from legal reasoning. The model must not infer a legal outcome from absent or occluded evidence.
- Keep the offside geometry gate closed until validated camera calibration, ball/player tracking, and independent accuracy testing exist.

### Phase C — report and presentation
- Keep the premium dark visual system but standardize typography, spacing, status badges, RTL/LTR behavior, and touch targets across every screen.
- Use a report structure: incident overview; evidence inventory and integrity; video observations/timeline; technical analysis; applicable official IFAB edition and verified passages; legal interpretation; outcome status; confidence limitations; reviewer status.
- Display clear states: `Queued`, `Processing`, `Completed`, `Failed`, `Insufficient evidence`, and `Human review required`.
- PDF must be generated only from the persisted report snapshot, include report/version identifiers and source provenance, and never invent missing data.

## Free-only operating contract
- No payment card, Cloud Billing activation, paid model fallback, or automatic plan upgrade.
- Do not promise unlimited analysis or guaranteed uptime on Gemini Free Tier.
- When free quota is exhausted, preserve the case and evidence, mark the run as quota-limited, show a retry-later message, and keep the non-AI evidence viewer/report available.
- Gemini API keys belong only in server-side Supabase Edge Function secrets. Never put a key in Expo public environment variables or the mobile binary.
- The free-tier privacy trade-off must be disclosed before each explicit consent action.

## Release acceptance gates (all required)
- [ ] Supabase live configuration verified (without exposing secret values).
- [ ] Gemini free-tier model access verified for the exact account/project.
- [ ] Short non-sensitive real clip completes upload → queue → Gemini → saved analysis → case detail → PDF.
- [ ] A second test with quota/provider failure preserves evidence and shows a truthful failed/queued state.
- [ ] No fake timestamps, tracks, measurements, citations, or decisive offside outcomes.
- [ ] `npm ci`, `npm run typecheck`, `npm run doctor`, and `npm run verify:analysis-flow` pass.
- [ ] Android APK package, versionCode, original signing certificate, and SHA-256 verified.
- [ ] In-place update over existing installation passes on a booted emulator and the user's physical Android device.
- [ ] No paid service, billing account, or payment card is required.

## Release status
**NOT VERIFIED / DEVELOPMENT.** The source has meaningful workflow foundations, but the missing live Supabase/Gemini checks, playback/preflight UX, real-footage validation, and physical-device update test prevent calling this a finished professional release.
