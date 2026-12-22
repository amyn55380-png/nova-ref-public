# NOVA REF V4 — Professional Product Upgrade & Release Gates

## Purpose
Upgrade the existing evidence-led referee decision intelligence app without fabricating match facts, legal passages, timestamps, geometry, confidence, or analysis outcomes. This document is an engineering plan and release contract, not a claim that every capability is already implemented.

## Verified baseline (repository review, 2026-12-23)
- Expo / React Native Android-first application with Supabase Auth, Postgres, private evidence storage, Edge Function `analyze-case`, durable queue and a bilingual report screen.
- Account confirmation resend flow has been added in PR #8; the merged commit is recorded as `b29b57b31fdd09af883109ce99279f1e9cae3c03`. Verify the exact deployed app build before assuming a phone has the change.
- Home dashboard has been redesigned in this branch to provide direct routes to New Case, Truth Room, Report Studio and Account, and to show only actual saved cases.
- New Case currently accepts up to four media files with a combined 50 MiB client/server budget and persists a local draft. Re-select media after returning to the form because device media URIs are not persisted in the draft.
- Video sampling is configured around 2 FPS in the current processing path. This is not frame-by-frame review, calibrated VAR, or proof of exact offside geometry.
- Current official-source governance remains restrictive: no verified official IFAB passage corpus is available in the project database. Do not display official-law citations until exact source text, edition, permission, hash and pinpoint have been verified.
- The Gemini integration is not certified end-to-end merely because a key exists or a worker returns HTTP 200. A real authenticated, consented, non-sensitive video must pass provider generation, persistence and report validation.
- Free quotas are finite and can change. No design may silently switch to a paid model or require a billing upgrade.

## Product experience target
1. **Onboarding and identity:** explain account confirmation, password recovery, session expiry and AI-processing consent in plain Arabic/English. Never weaken email confirmation or bypass account ownership.
2. **Case intake:** progressive disclosure; required fields clearly marked; optional unknown match metadata; save/resume draft; upload progress; file type/size/duration validation; explicit consent before external processing.
3. **Evidence desk:** local preview, playback controls, clip metadata, evidence list, per-file upload state, retryable failures and clear evidence integrity scope. Never imply that a hash proves source authenticity.
4. **Analysis timeline:** distinguish observed video facts, model interpretations, user-reported context, missing evidence and legal reasoning. Each observation should link to source file and supported timestamp. Show sampling limitations.
5. **Decision workspace:** incident-specific checklists for offside, handball, penalty/foul, disciplinary incidents and goal validity. Unsupported incident classes must be marked unavailable rather than guessed.
6. **Report Studio:** bilingual PDF generated only from persisted results; include case metadata, evidence inventory, processing/model version, legal source edition and pinpoint when verified, limitations, confidence calibration, and human-review status.
7. **Accessibility and polish:** consistent dark visual system, high-contrast typography, RTL/LTR correctness, scalable text, touch targets, loading/empty/error states and clear navigation.

## High-value differentiators (only when supported by evidence)
- **Evidence provenance ledger:** SHA-256 per retrieved object, original filename, MIME, byte count, source and processing timestamps; explicitly state what provenance does not prove.
- **Angle consistency review:** compare multiple supplied views only when they can be aligned using evidence; never invent synchronization.
- **Uncertainty map:** list which legal elements are visible, obscured, inferred or unobservable.
- **Replay markers:** timestamped observations and user bookmarks, clearly distinguishing human bookmarks from automated observations.
- **Decision trace:** show the chain from observation → relevant law element → limitation → supported finding, with links to exact source passages.
- **Evidence sufficiency gate:** stop a definitive outcome when the decisive frame, camera view, player/ball identity or legal passage is missing.

## Engineering priorities
### P0 — release blockers
- Fix and test Auth lifecycle, email confirmation resend, recovery, redirect/deep-link configuration and stale-session handling on a physical Android device.
- Verify upload and queue ownership/RLS isolation with two separate test accounts.
- Retrieve and classify the exact Gemini provider error for the configured model; validate a minimal generation request and a short real video end-to-end before enabling production analysis.
- Add robust worker idempotency, timeout recovery, retry/backoff for transient errors only, quota-aware no-retry behavior, and user-readable terminal states.
- Ensure every failure leaves a recoverable case/evidence record and does not imply analysis success.
- Confirm Android package ID and signing certificate continuity before in-place update; preserve keystore and backups.
### P1 — analysis integrity
- Build an explicit media pipeline: metadata probe, safe file validation, bounded frame sampling, timestamp provenance, frame-quality scoring, duplicate-frame suppression, and structured model output.
- Keep visual observations separate from legal conclusions.
- Use a calibrated spatial pipeline only when camera calibration, player/ball localization, field-plane assumptions and uncertainty bounds are validated. Otherwise return “geometry not established”.
- Add incident-specific evaluation sets from licensed/consented footage, reviewed by qualified refereeing experts. Never train or score against invented labels.
- Establish model regression tests for hallucinated citations, unsupported timestamps, invented measurements and overconfident conclusions.
### P2 — product quality
- Complete accessible bilingual UI, robust RTL/LTR, clear progress, offline draft recovery, upload retry and report sharing.
- Add privacy controls: consent receipt/version, revoke consent, delete case/evidence, retention notice and transparent external-provider disclosure.
- Add exportable audit trail and model/prompt version metadata.

## Required acceptance tests
- Account: sign-up, confirmation, resend cooldown, confirmation deep link, sign-in, expired session, refresh, sign-out and password recovery.
- Storage: valid MP4/MOV/JPEG/PNG/WEBP; unsupported MIME; zero-byte; over-limit; partial upload; retry; cross-user access denied.
- Queue: duplicate enqueue, worker timeout, provider 429 quota, transient 5xx, malformed model output, retry exhaustion and durable report persistence.
- Analysis: timestamp provenance, separate still-image/video observations, no fabricated geometry, no unsupported legal citations, uncertainty and abstention.
- PDF: generated only for persisted analysis; bilingual text, evidence list, source references, limitations and correct case identity.
- Android: install, cold start, sign-in, upload, background/foreground, low network, update-in-place with same signing certificate, and data retention.
- iOS: separate build and device validation; Android success does not certify iOS.

## Release rule
Do not label NOVA REF “fully operational”, “VAR-grade”, or “officially IFAB-grounded” until the corresponding end-to-end tests pass. A successful CI/build is necessary but not sufficient. Keep the app advisory and make uncertainty visible.
