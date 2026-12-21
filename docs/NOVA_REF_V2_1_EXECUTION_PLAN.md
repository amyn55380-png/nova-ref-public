# NOVA REF 2.1 — Professional hardening and acceptance plan

Status date: 2026-12-21
Base: main at 67ae580a33468756ea3e6f5ff7b9872bb44442d4
Working branch: nova-ref-v2.1-professional-hardening

## Non-negotiable product rules
- Keep Android applicationId / iOS bundleIdentifier: com.novaref.app.
- Keep the original Android upload signing key; never generate a replacement key for an update.
- Keep free-first operation: no billing enablement, payment card, paid model fallback, paid Supabase plan, or automatic upgrade.
- Never claim an incident was analyzed unless evidence processing and a persisted result are verified.
- Never invent IFAB text, citations, timestamps, player/ball tracks, offside lines, measurements, or decisions.
- Offside remains inconclusive unless validated camera calibration and multi-frame tracking support the geometry.
- Show Arabic and English together; distinguish reported facts, machine observations, legal interpretation, limitations, and human review.

## Repository baseline observed
- Expo / React Native app, version 2.0.2, package com.novaref.app.
- Screens exist for case intake, case history/truth room, case detail, report, and account.
- Case intake saves a case and selected evidence before invoking analysis; it requires explicit Google Gemini consent.
- Current intake limit: four selected media items and 50 MB combined; accepted media types are MP4, MOV, JPEG, PNG, WEBP.
- A server-side analyze-case Edge Function and durable pgmq worker path exist in source; code presence is not proof of current live deployment.
- The analysis-flow verification script protects authentication, ownership, consent, queue retries, legal-source provenance, and offside geometry guardrails.
- The production workflow builds APK and AAB, verifies package/version/signing certificate, and uploads artifacts.
- The hosted Android emulator did not boot in the last recorded upgrade-test attempt; therefore in-place update has NOT been proven on emulator or the user's physical device.
- Current Supabase project inspection through the connected account returned a permission error. Live database, Edge Function, cron, Vault, and Gemini secret state therefore remain unverified.

## Release and installation hardening
1. Preserve the original signing certificate fingerprint:
   15c43b109306f7d1058fd79c78eb7880dfbfb285f6df61c51c0d6421fa899dfb
2. Verify each release APK for:
   - package = com.novaref.app
   - versionName matches app.json
   - versionCode is strictly greater than the preceding production release
   - signature matches the original certificate
   - APK archive integrity and expected arm64-v8a native libraries
3. Produce a release manifest containing version, versionCode, package, SHA-256, certificate fingerprint, build run, and artifact file names.
4. Do not label emulator upgrade test passed unless adb install -r succeeds without uninstall, installed package version is verified, and app launches.
5. If hosted emulator boot fails, report the test as NOT RUN / INFRASTRUCTURE FAILURE, never PASS.
6. Test physical-device update over the existing installation before calling the release update-safe.

## Analysis-engine acceptance
- Confirm current live Edge Function deployment, required secrets, worker schedule, queue, database migrations, RLS, and private evidence storage before enabling the production AI path.
- Confirm Gemini API key eligibility and selected model access without enabling Cloud Billing.
- Implement bounded retry with exponential backoff only for transient 429/500/502/503/504/timeouts; do not retry invalid credentials, consent failures, unsupported media, or malformed requests.
- Persist provider request status, safe error category, retry count, model identifier, prompt version, evidence hashes, and completion time; never log API keys, JWTs, private URLs, or raw footage.
- Stop cleanly on free-tier quota exhaustion and show a clear retry-later message; never switch to a paid model.
- Confirm a real user-owned, non-sensitive MP4 can pass: upload -> private storage -> durable queue -> Gemini processing -> evidence observations -> grounded report -> history/detail view.
- A successful model description of a clip is not a VAR-grade decision. The report must state sampling limits and uncertainty.
- Keep Gemini processing optional, explicit-consent gated, and limited to footage the user is authorized to submit. The unpaid Gemini tier may use submitted content to improve Google products.

## User experience and design acceptance
- Premium dark football-analysis visual system with consistent spacing, typography, status colors, cards, navigation, and accessible touch targets.
- Arabic-first bilingual labels with correct RTL layout; English remains available beside Arabic.
- Intake supports phone media picker, preview, file validation, upload progress, cancel/retry, and clear per-file errors.
- Case timeline shows real timestamps only when extracted from evidence; unknown timestamps stay unknown.
- Report separates: evidence inventory, visual observations, technical limitations, applicable official source edition, legal analysis, outcome confidence, and human-review status.
- PDF export contains the same persisted result shown in the app; no fabricated sample data.
- History supports queued / processing / succeeded / failed / needs-review states and safe retry without duplicate runs.

## Required automated checks
- npm ci
- npm run typecheck
- npm run doctor
- npm run verify:analysis-flow
- Android production APK build
- APK package/version/signature/SHA-256 verification
- Android install + update test on a booted emulator
- Physical Android 14 install/update/launch and real short-clip analysis acceptance test

## Definition of done
A build is not "complete" merely because CI compiled an APK. Release readiness requires all automated checks, live backend verification, a real authenticated short-clip analysis with a persisted report, and a physical-device update/launch test. Until then, status must remain DEVELOPMENT / NOT VERIFIED.

## Free-tier reality
Gemini API free tier is limited to eligible models and quotas; it is not unlimited or guaranteed for every account. Free-tier content-use terms differ from paid-tier terms. The app must remain functional in a transparent non-AI/manual-evidence mode when the quota is unavailable, without fabricating an AI report or enabling billing.
