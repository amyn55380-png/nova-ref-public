# NOVA REF — Gemini runtime and product audit

Audit updated: 2026-12-22  
Repository: amyn55380-png/nova-ref-public  
Supabase project: supabase-almond-lighthouse (`lrpegkpfzxsqawzgvcac`, us-east-1)  
Scope: source inspection plus live Supabase database, Edge Function, worker, storage, RLS, and advisor checks.

## Live infrastructure verified

- Supabase project status: `ACTIVE_HEALTHY`.
- Database migration history: 17 applied migrations.
- Edge Function `analyze-case`: ACTIVE, version 23. Its deployed `index.ts` content exactly matches the current main-branch source at the time of this audit.
- Required queue extensions are installed: `pgmq`, `pg_cron`, `pg_net`, `supabase_vault`, and `pgcrypto`.
- Durable worker cron `nova-ref-analysis-worker` is active once per minute.
- Recent `pg_net` worker calls returned HTTP 200, `timed_out=false`, and `{ok:true, processed:0}`. This verifies the scheduled worker route and empty-queue path, not a completed Gemini analysis.
- The function checks for `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `GEMINI_API_KEY` before entering the worker path. Successful worker responses therefore establish that those runtime values are present; they do not establish that the Gemini key is valid, quota-eligible, or able to generate content.
- Vault contains the internal worker token, worker URL, and worker API-key secret names. Secret values were not read or exposed.
- Private Storage bucket `case-evidence` exists, is non-public, has a 50 MiB file limit, and allows MP4, QuickTime MOV, JPEG, PNG, and WEBP.
- RLS is enabled on the inspected public application tables. Storage object policies constrain evidence access to the owner and case. Supabase security advisors returned zero findings.
- Performance advisors returned seven INFO-level unused-index notices. With the current empty case tables, these are observations, not a reason to drop indexes.

## Source and legal-reference status

- Nine IFAB metadata records are present.
- All inspected IFAB records remain inactive and have `permission_required` rights status; ingestion is `metadata_only` or `awaiting_permission`.
- `official_source_passages` currently contains zero rows.
- Therefore the application must label legal analysis as preliminary/editorial, use low confidence, and avoid verified legal citations until exact passages are lawfully obtained, permission is documented, and passage hashes/verification are stored.
- An official IFAB URL is a reference link, not proof that the model has consulted a passage or that a particular rule supports the conclusion.

## Mobile product and video workflow verified in source

- Expo / React Native app with dashboard, case intake, history/truth-room, case detail, account, and bilingual PDF reporting.
- The intake picker accepts up to four images/videos. The supported client MIME types are MP4, QuickTime MOV, JPEG, PNG, and WEBP.
- Intake uploads to private Storage before requesting analysis. The upload-size calculation now uses the actual fetched Blob byte size, not only picker-reported metadata.
- The combined analysis budget is 50 MiB and the server accepts at most four evidence files.
- In-app video preview is implemented with `expo-video` native controls and fullscreen support. There is no frame-by-frame stepping or clip trimming yet.
- Video duration is displayed from picker metadata, but no tested duration cap or strict duration preflight is enforced.
- The backend uploads media through the Gemini Files API and uses `gemini-3.8-flash` with a configured `videoMetadata.fps=2.0` sampling hint.
- Two FPS is sampled review, not frame-by-frame VAR review. It may miss brief contacts, exact ball-played moments, and transient infringements. Reports now disclose the configured sampling rate and mark timestamps as sampled estimates rather than frame-accurate evidence.
- The offside geometry gate remains closed: no validated camera calibration, player/ball tracking, or measured offside line is produced.
- PDF export is generated from saved report data. The PDF now reads the backend's persisted `video_filenames` array.

## Current reliability and product limitations

1. **No real-footage acceptance test.** Live tables currently contain zero referee cases, evidence rows, analysis runs, analyses, and reports. No real phone video has completed upload → queue → Gemini → saved analysis → case detail → PDF on this live project.
2. **Gemini generation eligibility is unverified.** Runtime secret presence is inferred from the successful empty-queue worker route, but no authenticated provider generation request has been made against this exact key/model. Free-tier eligibility and quota remain unverified.
3. **The worker has only processed an empty queue.** Cron/HTTP health is good, but this is not evidence that a video job fits the 150-second Edge Function runtime.
4. **Video timing is not frame-accurate.** The configured 2 FPS sample rate cannot establish precise contact timing, exact ball-played frames, or VAR-grade offside positions.
5. **No validated spatial pipeline.** Do not emit coordinates, calibrated lines, metric distances, or decisive offside outcomes.
6. **Legal grounding is unavailable.** There are no verified/authorized IFAB passage rows. Keep all legal analysis preliminary.
7. **Free tier is not a service guarantee.** Quotas, model access, throughput, and provider terms can change. HTTP 429 quota exhaustion must stop cleanly; no paid fallback or billing enablement is permitted.
8. **Privacy is a release gate.** The unpaid Gemini API tier may use submitted prompts/files/responses to improve Google products and may involve human review. Do not upload personal, confidential, restricted, or unauthorized footage.
9. **Android installation/update is not fully accepted.** A prior signed APK/AAB build succeeded, but the emulator-based in-place update test timed out. A real-device install/update remains required.
10. **iOS is not certified.** Android build success does not establish iOS build, signing, or physical-device behavior.

## Current corrective work

Pull request [#6](https://github.com/amyn55380-png/nova-ref-public/pull/6) is open and contains:
- No-evidence guards in mobile intake, case-detail retry, and the server before queue insertion.
- Explicit post-save Gemini consent for cases already saved with evidence.
- Actual Blob-size enforcement.
- Video sampling/timestamp disclosures in case detail and PDF.
- PDF video filename provenance fix.
- Regression assertions for the above.

The latest GitHub Actions run must pass before this pull request is merged.

## Remaining release acceptance gates

- [ ] Latest GitHub quality workflow passes Expo compatibility, Expo Doctor, analysis-flow guardrails, and TypeScript.
- [ ] Latest Deno type-check passes for the updated Edge Function.
- [ ] An authenticated, minimal Gemini generation/video capability request succeeds for the exact configured key and model without enabling billing.
- [ ] A short, non-sensitive, user-owned football clip completes upload → queue → provider → persisted analysis → case detail → PDF.
- [ ] A quota/provider failure preserves the case and evidence and produces a truthful failed/retryable status.
- [ ] No fake timestamps, tracks, measurements, citations, or decisive offside outcomes.
- [ ] A second account cannot access another user's cases, media, analyses, or reports.
- [ ] Signed Android APK installs, launches, uploads evidence, completes the accepted flow, exports a PDF, and updates over the previous signed installation on a physical device.
- [ ] iOS build and physical-device acceptance are tested separately.
- [ ] IFAB rights/permission and exact passage provenance are resolved before legal citations are activated.
- [ ] No paid service, billing account, or payment card is required.

## Release status

**NOT PRODUCTION CERTIFIED / DEVELOPMENT.** Live Supabase infrastructure and the durable empty-queue worker are verified. The current missing gates are Gemini generation eligibility, real-footage end-to-end validation, authorized IFAB passage ingestion, Android physical-device installation/update, and separate iOS acceptance.
