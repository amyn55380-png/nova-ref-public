# NOVA REF — Referee Decision Intelligence System

منظومة ثنائية اللغة (العربية / English) لمراجعة وتحليل أدلة الحالات التحكيمية لكرة القدم.

An evidence-led Arabic/English football refereeing analysis assistant. This repository is a clean source mirror; it does not include the original repository history.

## Project status

**Development only — not production certified.** The presence of application code, database migrations, or an AI integration does not prove that the backend is deployed, that Gemini accepts the configured model/key, or that a real video has completed end-to-end analysis.

Before any public release, verify:
- Supabase schema, migrations, Storage policies, and Row Level Security (RLS).
- Server-only secrets and authenticated access to the analysis function.
- A real, non-sensitive video upload, provider processing, and persisted report.
- Isolation between two independent user accounts.
- Android APK build, installation, startup, and update on a physical device.
- Official law passage provenance, edition, rights/permission, and citation hashes.

## Accuracy and legal-source policy

- Do not fabricate match events, frames, timestamps, offside lines, measurements, laws, quotations, or citations.
- Separate visible observations, user-reported context, assumptions, missing evidence, and conclusions.
- IFAB 2026/27 source metadata is intentionally inactive until exact passages, provenance, and permitted usage are verified.
- Without verified and permitted passages, legal analysis must remain preliminary and must not claim official legal grounding.
- AI output is advisory and is not an official decision by IFAB, FIFA, or a competition authority. Qualified human review is required.

## Free-first and privacy policy

- No paid upgrade, billing activation, or payment method is required by this source mirror.
- Free provider quotas and availability are finite and can change; unlimited free video/AI operation is not promised.
- Gemini API free-tier data-use terms may permit provider product improvement. Do not upload confidential or sensitive match evidence unless its owner accepts the applicable terms.
- Keep Gemini and Supabase service-role secrets server-side only. Never put them in the mobile app, source files, issues, or chat.
- The Supabase URL and publishable client key are public configuration, not server secrets; database access still depends on correctly enforced RLS.

## Development

- Expo / React Native mobile application.
- Supabase Auth, Postgres, private evidence storage, and Edge Function.
- Server-side Gemini integration with explicit consent and evidence limitations.
- GitHub Actions for quality checks and Android builds.

See `docs/` for deployment, accuracy, security, privacy, and Android signing guidance.

## License and third-party materials

No license to redistribute IFAB documents or third-party protected material is granted by this repository. Confirm all applicable rights before storing or redistributing source passages.
