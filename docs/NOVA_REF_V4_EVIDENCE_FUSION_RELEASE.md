# NOVA REF V4 — Evidence Fusion & Durable Analysis Queue

> **Historical snapshot:** The version-25 deployment note and HTTP 400 provider-probe result below describe an earlier verification point. They are not the current live deployment status. The latest live inspection on 2026-12-22 found Edge Function version 23 with source exactly matching the current main branch, a healthy durable worker empty-queue path, and no authenticated Gemini generation test. See [the refreshed runtime audit](GEMINI_RUNTIME_AND_PRODUCT_AUDIT_2026-12-21.md) for the current verified status.


## Implemented in the development branch

- Supabase Edge Function `analyze-case` deployed as version 25.
- Manual Supabase Auth validation for app requests and a separate 256-bit internal worker token stored in Supabase Vault.
- Durable Postgres queue `pgmq.nova_ref_analysis`, service-role-only RPCs, and a `pg_cron` + `pg_net` worker trigger running once per minute.
- Queue messages use a 180-second visibility timeout and are archived after three reads/attempts. Each scheduled invocation claims at most one job.
- App receives a run ID immediately, polls `analysis_runs`, and only displays a report after successful persistence.
- Up to four supported image/video files per case, combined 50 MiB AI-processing budget.
- Multiple camera views are compared only when visible evidence supports comparison; synchronization is never invented.
- Still-image observations are separate from video observations and do not receive invented timestamps.
- SHA-256 fingerprints are stored for bytes retrieved from private storage, with an explicit limitation that they do not prove original capture authenticity.
- Versioned Gemini processing consent is persisted and enforced by the server.
- Analysis-run ledger, per-case duplicate protection, daily quota enforcement at enqueue, retry tracking, and terminal failure archiving.
- Fixed authenticated owner assignment in the Edge Function; added internal readiness probes that return no secret values.
- Android build workflow now restricts React Native native builds to `arm64-v8a` to reduce free GitHub runner disk usage for phone-first testing.

## Verification performed

- Previous completed quality workflow passed Deno type-check, Expo compatibility, Expo Doctor, and TypeScript checks.
- Supabase security/health advisor returned no Warning-or-higher findings.
- Scheduled internal worker path returned HTTP 200 with an empty queue; unauthenticated request returned HTTP 401.
- Vault-backed worker readiness returned HTTP 200 and confirmed Gemini secret presence.
- Minimal Gemini generation probe returned HTTP 400; provider generation is not yet certified.
- Earlier Android compilation exhausted GitHub runner disk during native-library merge. Workflow now targets ARM64 only; a new build is in progress/queued and has not yet produced an APK.
- Latest code changes, including the authenticated owner fix and provider probe, are undergoing CI.

## Not certified as production-ready

- No real authenticated user-owned case with a real short football clip has completed an end-to-end analysis.
- The Gemini secret exists, but the provider rejected the minimal generation probe with HTTP 400; the exact provider error must be retrieved and corrected.
- Official IFAB 2026/27 source records remain inactive; there are zero verified official-law passages. The system must continue to label analysis as preliminary/advisory and must not claim official legal citations.
- Worker runs under Supabase Free Edge Function limits (150 seconds, 256 MiB). The 2 FPS video sampling hint is not frame-by-frame VAR review and cannot establish precise offside geometry.
- Android APK artifact, physical-device installation, and iOS build/install are not yet verified.

## Free-first policy

No billing upgrade or paid resource has been enabled. Supabase and Gemini free quotas are finite and provider-controlled. No dummy referee decisions or invented legal passages are seeded into production data.
