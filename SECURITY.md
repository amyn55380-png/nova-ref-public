# Security
- Rotate any credentials shared in chat or source control.
- Keep Supabase service-role and Gemini API keys only in server-side secrets.
- Only the Supabase publishable/anon key belongs in the mobile app; enforce RLS.
- Test RLS with two independent real accounts.
- Restrict Edge Function CORS to approved app/web origins.
- Add rate limits, monitoring, consent, evidence retention/deletion, and reviewer access controls before public release.
- Never log tokens or private evidence. AI assessments require human review.
