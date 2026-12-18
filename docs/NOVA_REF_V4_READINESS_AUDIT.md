# NOVA REF V4 — Free-first readiness audit
Date: 2026-12-16

## Scope
This is an evidence-based audit of the connected GitHub repository and the Supabase project explicitly confirmed for NOVA REF. It is not a production-readiness certificate.

## Confirmed targets
- GitHub repository: `amyn55380-png/nova-ref`.
- Working branch: `nova-ref-v4-free-first`; changes have not been merged into `main`.
- Confirmed Supabase project: `supabase-almond-lighthouse`, ref `lrpegkpfzxsqawzgvcac`, region `us-east-1`.
- Supabase project metadata reports `ACTIVE_HEALTHY`.
- The mobile client and `.env.example` were corrected to use this project's URL and public publishable key. These public values are not server secrets.

## Latest verified GitHub checks
- Commit `d55fedcf984452618032d5f23d3726ecfd082ce7`: quality workflow completed successfully.
- Commit `95a102fc18e53aebd3cbf70a93a46b4ec947c4b8`: quality and Android workflows were queued after correcting the mobile client's Supabase configuration. Their final outcomes must be checked before release.
- A successful backend TypeScript check was recorded in the preceding quality run.
- An Android APK artifact has not yet been verified as available or installable.

## Supabase connectivity and deployment status
- Database table and migration inspection repeatedly failed with connection timeouts.
- Supabase health/security/performance checks reported that the project was hibernated and would wake on a supported request, despite project metadata reporting `ACTIVE_HEALTHY`.
- The connected Supabase function listing returned no deployed Edge Functions.
- Therefore this audit cannot verify production tables, applied migrations, queue/cron/Vault configuration, secrets, RLS policies, or a deployed `analyze-case` function on this confirmed project.
- No migrations or Edge Functions were applied/deployed during this audit. Do not assume prior deployment notes for another Supabase project apply here.

## AI, video and legal evidence status
- The repository contains a server-side Gemini analysis implementation, but code presence is not proof that the function is deployed or that Gemini accepts the configured model/key.
- No authenticated end-to-end analysis of a real football video has been verified on the confirmed Supabase project.
- Official IFAB 2026/27 law passages have not been verified and activated for citation in this audit.
- Until source text, edition, rights/permission and hashes are verified, legal conclusions must remain preliminary/advisory. Never invent law quotations, article references, timestamps, frames, offside lines or outcomes.
- The intended server design samples video and has technical limits; it is not equivalent to frame-accurate VAR review and cannot guarantee precise offside geometry.

## Free-first and security rules
- Do not create paid Supabase projects/branches, enable billing, add a card, or automatically upgrade.
- Never commit Gemini API keys, Supabase service-role keys, or worker tokens.
- The mobile app may contain only the public Supabase URL and publishable key.
- Do not submit confidential match evidence to a provider unless the data owner accepts that provider's applicable data-use terms.
- Stop processing gracefully when free quotas or configured limits are reached. Unlimited free AI/video processing is not guaranteed.

## Release acceptance checklist
- [ ] Latest GitHub quality workflow passes.
- [ ] Android APK workflow completes and the artifact is present.
- [ ] APK installs and opens on a real Android device.
- [ ] Database tables, migrations, RLS and storage policies are inspected on the confirmed Supabase project.
- [ ] Required server secrets are confirmed without revealing their values.
- [ ] The Edge Function is deployed to the confirmed project and its unauthenticated route is rejected.
- [ ] Gemini minimal generation succeeds without paid billing.
- [ ] Authenticated case creation, evidence upload, queue processing and report persistence succeed with a real short, non-sensitive football clip.
- [ ] Cross-user isolation, quota limits and retry/archive behavior are tested.
- [ ] Official IFAB 2026/27 sources, rights, hashes and exact passages are verified before legal citations are enabled.
- [ ] iOS build and installation are tested separately.
- [ ] Qualified human review is completed before public launch.

## Current conclusion
NOVA REF remains under development. The mobile configuration has been corrected in the development branch and automated checks have been triggered. The confirmed Supabase project's database connectivity is still unverified, no Edge Function was listed, and no real video analysis or device installation has been proven. Do not describe this build as production-ready until the checklist above is satisfied.
