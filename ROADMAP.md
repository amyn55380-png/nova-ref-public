# NOVA REF roadmap
## Included in this starter
- Expo Router bilingual mobile foundation, account authentication, and case intake.
- Supabase client and owner-protected case records.
- Official source registry schema without fabricated source records.
- Edge Function foundation for advisory analysis (see deployment checklist).
## Required before production
- Configure environment values and server-side secrets.
- Deploy migration and Edge Function; verify authentication and RLS with separate real accounts.
- Ingest official IFAB law text with exact edition, passage, hashes, and citation validation.
- Add evidence upload/storage with consent, access control, and retention.
- Add analyst/reviewer roles, audit review and human sign-off.
- Add automated tests, accessibility, crash reporting, rate limits, monitoring, backups.
- Validate Gemini model availability/cost, CORS, Expo SDK compatibility, device testing, and store compliance.
