# NOVA REF Android Release Signing (Direct APK + Future Google Play)

This workflow produces a release-signed APK for direct distribution and a signed AAB for a future Google Play release. Both artifacts are signed with the same NOVA REF private key so a directly installed APK can be updated by another APK signed with that same key.

## Signing key ownership and backup

The app owner must retain the JKS file and both passwords in at least two secure, encrypted backups. Losing this key prevents direct APK updates for existing sideload users. Never commit the JKS, passwords, Base64 encoding, or any private key material to GitHub source, issues, pull requests, or chat.

The key generated for NOVA REF has alias nova-ref-upload. Its public certificate SHA-256 fingerprint is documented in the owner-only signing package. The certificate (.pem) is public; the JKS and passwords are private.

## Required GitHub Actions secrets

Configure these four repository secrets under Settings -> Secrets and variables -> Actions -> New repository secret:

- ANDROID_UPLOAD_KEYSTORE_BASE64: the complete single-line Base64 contents of novaref-upload.jks.
- ANDROID_UPLOAD_STORE_PASSWORD: keystore password.
- ANDROID_UPLOAD_KEY_ALIAS: nova-ref-upload.
- ANDROID_UPLOAD_KEY_PASSWORD: private-key password.

Never paste private values into ChatGPT or commit them to the repository.

## Build

Open Actions -> NOVA REF Android Production AAB -> Run workflow on branch nova-ref-v4-free-first.

The workflow validates all four secrets, generates the Android project, builds both :app:assembleRelease and :app:bundleRelease, verifies the APK with Android apksigner and the AAB with jarsigner, calculates SHA-256 checksums, and uploads both artifacts. The temporary keystore is removed from the runner afterward.

## Future Google Play continuity

When creating NOVA REF in Play Console, do not let Google silently generate a different app-signing key if continuity with the direct APK installations is required. During Play App Signing setup, choose the option to provide your own app-signing key and follow Google's current secure key-transfer procedure (PEPK / encrypted export) using this same private key. Confirm that the resulting Play app-signing certificate fingerprint matches this key before releasing to testers. The same key can then be used by this workflow for direct APKs and AAB uploads. This is a deliberate continuity choice; a separate upload key is generally safer, but it would not be the same signing identity as the sideload APK unless the Play app-signing key is separately imported as this key.

Google's signing process and available options can change. Follow the exact current Play Console flow and verify the certificate fingerprints before releasing. Official reference: https://developer.android.com/studio/publish/app-signing

## Release gates

A signed APK/AAB is not proof of application readiness or Play Store acceptance. Before public rollout:
- Test installation, startup, authentication, consent, video upload, Gemini analysis, report persistence, and updates on physical Android devices.
- Complete Play Console app details, privacy policy, data safety, content rating, target API and testing requirements.
- Confirm IFAB source text and rights/permissions before enabling legal passages.
- Increment android.versionCode for every release.

## Current limitation

The signed build workflow cannot complete until the app owner adds the four GitHub Actions secrets above. The connected GitHub integration cannot create repository secrets. No private key is stored in this repository.
