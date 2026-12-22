# NOVA REF — Free durable analysis worker

## Architecture
- The mobile client authenticates with its own Supabase user session and explicit Google Gemini processing consent.
- The `analyze-case` Edge Function validates the user's JWT itself, verifies account self-attestations and case ownership, persists the consent version, creates an `analysis_runs` row, and enqueues a job through the service-role-only `enqueue_nova_ref_analysis_job` RPC.
- `pgmq` stores the durable `nova_ref_analysis` queue message.
- `pg_cron` invokes `analyze-case` every minute through `pg_net`.
- The worker branch accepts only a private bearer token verified against a SHA-256 digest held in Supabase Vault. It then claims one job, rechecks owner, case ownership and consent, processes evidence, stores the analysis, and acknowledges or archives the queue message.
- Retryable provider/timeout errors are retried at most three times. Jobs that exceed the retry limit are archived and marked failed.

## Live deployment verified
- Supabase project ref: `lrpegkpfzxsqawzgvcac`.
- `pgmq`, `pg_cron`, `pg_net`, `supabase_vault`, and `pgcrypto` are installed.
- Queue `nova_ref_analysis` exists.
- Service-role-only RPCs exist: verify worker token, enqueue, claim, complete, archive.
- Vault contains only the worker URL, private worker token, and public publishable API key names; secret values must never be printed or committed.
- Cron job `nova-ref-analysis-worker` is active and scheduled once per minute.
- `analyze-case` deployed as version 23 with gateway JWT verification disabled only because it performs its own user JWT validation and private worker-token validation. The worker endpoint is not anonymous.
- A direct worker smoke test returned HTTP 200 with `{ok:true, processed:0}` while the queue was empty. This proves the worker route and Vault token validation work; it does not prove Gemini video analysis.
- A negative worker-authentication test with an invalid bearer token returned HTTP 401. The cron worker has repeatedly returned HTTP 200 after deployment.

## Free-plan constraints
- Supabase Free Edge Functions have a 150-second wall-clock cap and 256 MB memory cap. The worker request timeout is 145 seconds to leave a safety margin.
- The analysis path currently caps combined evidence at 50 MB and at four files.
- Offside cases pass through a hard Geometry Integrity Gate: without validated multi-frame camera calibration/tracking, the system withholds a conclusive offside verdict, clears unverified measurements/lines, and labels the result inconclusive with low confidence.
- The case form stores an optional ISO match date. The Edge Function requires the actual match date to select the applicable IFAB edition by its effective date; it does not use the season label as a legal-grounding fallback. Missing dates, or the 21 March–30 June 2024 Circular 28 transition window where competition adoption is unverified, produce preliminary/editorial analysis only. For the 21 March–30 June 2024 transition window (Circular 28 was issued on 21 March 2024) it also links IFAB Circular 28 without assuming that a competition adopted the changes early.
- The queue is durable, but a single job that consistently exceeds the Edge Function runtime cap will be retried and then marked failed. It must not be described as unlimited processing.
- Gemini API free quotas are subject to model availability, rate limits and current Google terms. No paid fallback or automatic billing is configured.
- Do not upload confidential match footage unless the data owner accepts Google's applicable API data-use terms.

## Google Gemini Free-tier privacy and region constraints
- The backend is hard-pinned to `gemini-3.8-flash`; no environment override or automatic paid-model fallback is accepted.
- Google's unpaid Gemini API tier may use submitted prompts/files/responses to improve Google products and may involve human review. Do not upload personal, sensitive, confidential, or otherwise restricted footage. Upload only material the account holder is authorized to process.
- The API client must be intended for adults (18+) and professional/business use, not consumer use. The current UI collects explicit self-attestations and processing consent; these are not independent identity verification.
- Google's terms require Paid Services for API clients made available to users in the EEA, Switzerland, or the UK. Do not launch the free Gemini path to users in those regions; use a regional gate or a compliant local/paid alternative first.
- Keep Google Cloud billing disabled if a hard $0 ceiling is required. The code prevents paid-model selection, but it cannot inspect the Google Cloud billing-account state.

## Operational checks
- Check `cron.job` for an active `nova-ref-analysis-worker` schedule.
- Check `cron.job_run_details` for successful scheduler runs.
- Check `net._http_response` for worker HTTP responses.
- Check Supabase Function Logs for `analyze-case` failures.
- Check `analysis_runs.status`, `error_code`, and `finished_at` for each real case.
- Never manually mark a run succeeded unless its evidence, result and report records exist.

## Still required before release
- Run a real authenticated short, medium and longer clip through the app using a non-sensitive user-owned file.
- Confirm the deployed `GEMINI_API_KEY` secret exists and the selected Gemini model is accessible on the free tier. Secret values must never be exposed.
- Verify the actual Android APK (not only an AAB) installs on a physical phone.
- Test iOS separately on a physical iPhone.