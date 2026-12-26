# NOVA REF — Authentication setup and troubleshooting

## App-side flow
- Email/password sign-up and sign-in use Supabase Auth.
- Confirmation and password-reset links return to the native app using `novaref://auth/callback`.
- The app handles callback tokens in `app/auth/callback.tsx`; it never sends match videos or derived evidence to Supabase Auth.
- Keep email confirmation enabled. Do not disable confirmation as a workaround for delivery problems.
- Account creation/sign-in is independent from the age/professional attestation used only for Gemini eligibility.

## Required Supabase Dashboard configuration
1. Open **Authentication → URL Configuration**.
2. Add this exact value to **Redirect URLs**: `novaref://auth/callback`.
3. Keep the production **Site URL** set to the real website URL if one exists; the mobile redirect above is an additional allow-list entry.
4. Open **Authentication → Sign In / Providers → Email** and verify that Email provider and **Confirm email** are enabled.
5. In **Authentication → Logs**, inspect the latest signup/resend/recovery event if delivery fails.

## Why confirmation email may not arrive
Supabase's built-in email sender is for testing. Its current documented restrictions are:
- It sends only to pre-authorized addresses belonging to the Supabase organization team.
- It is limited to 2 emails per hour per project.
- It is best-effort and has no delivery SLA.

Therefore, a code-only change cannot make the built-in sender deliver to every public email address. For real users, configure a custom SMTP provider under **Project Settings / Authentication SMTP** (Dashboard wording may vary). A provider may offer a free tier, but quotas, domain verification, sender reputation, and terms must be checked with that provider. Do not add SMTP credentials to the mobile app, GitHub source, or `.env.example`; enter them only in Supabase's protected SMTP settings.

## Safe delivery checklist
- Verify the sender/domain with SPF and DKIM; configure DMARC where supported.
- Use a dedicated transactional sender address.
- Disable click tracking/link rewriting for auth messages if the SMTP provider offers it.
- Test with an address outside the Supabase organization team.
- Check Inbox, Spam/Junk, Promotions, and mail-provider quarantine.
- Avoid repeated resend taps; wait for the rate-limit window.
- Never tell users an email was delivered merely because the API accepted a send request.

## Security and privacy
- Never disable email confirmation solely to avoid SMTP setup.
- Never put Supabase service-role keys, SMTP passwords, or Gemini secrets in the app.
- User auth metadata is not an authorization boundary. Enforce ownership with database RLS and server-side checks.
- The auth service receives identity/session data only. Match videos and evidence frames remain local-only under NOVA REF's privacy requirement.
