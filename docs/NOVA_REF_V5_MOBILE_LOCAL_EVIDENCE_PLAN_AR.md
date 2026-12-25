# NOVA REF V5 — Mobile-first local evidence plan

Status: active engineering branch; not a release certificate.
Base: `main` at `0a760837d4ab8abb8dcc5d434fb179692f5e875a`.
Branch: `nova-ref-v5-mobile-first-local-evidence`.

## 1. Verified repository findings

- The app is Expo / React Native and has existing Home, Truth Room, Case Intake, Report and Account routes.
- The current Case Intake implementation uploads selected media to the private Supabase Storage bucket before analysis. The Gemini consent switch controls AI processing, but does not prevent the preceding Storage upload.
- The current Edge Function downloads stored video and uploads a copy to Google Gemini. This conflicts with the product requirement that original match videos and extracted frames remain on the device.
- The open V4 video-first pull request is cloud-upload based; it must not be merged as-is under the local-only evidence requirement.
- The current codebase has no verified on-device football-specific detection, tracking, calibrated offside geometry, or real-video end-to-end analysis.
- Existing CI history includes failed quality and Android build runs. A green build must be demonstrated on this V5 branch before release claims.

## 2. Immediate safety change in V5

- The Case Intake route no longer imports or calls Supabase, Storage, Gemini, or network fetch for evidence.
- The picker is restricted to one video at a time and the selected asset is previewed using SDK-58-compatible `expo-video` (`~58.0.14`).
- File name, duration, size, dimensions and MIME type are displayed only when supplied by the device; missing metadata is labelled unavailable.
- The UI explicitly states that on-device automated analysis is not enabled yet and does not fabricate a report.
- Selected videos can now be copied into the app-private Documents directory with a versioned JSON manifest and SHA-256 digest; users can re-verify and delete this app-owned copy.
- Native `VideoThumbnail` references are converted with the SDK 58 `expo-image-manipulator` API into PNG files inside each app-private case directory; the manifest records each image filename, dimensions, timestamp basis and SHA-256 digest.
- The archive reloads the saved PNGs as a local frame-sample timeline. Manifest schema v1 remains readable for previously saved cases.
- No sample incidents, fake decisions, fabricated law passages, demo analysis or seeded user records are permitted.

This is a temporary privacy lock, not the final video-analysis feature.

## 3. Target architecture

### On device
- Video selection, preview, playback, metadata inspection and frame extraction.
- Local frame cache and local evidence manifest.
- Local computer-vision inference only.
- Local report rendering and PDF export.
- User-controlled deletion of source video, derived frames and reports.
- No upload of source video, extracted frames, thumbnails, audio, or video-derived embeddings.

### Optional remote services
- Authentication and non-sensitive account metadata only, if retained.
- Never send source media, frames, thumbnails, transcripts, or derived visual features.
- Do not call Gemini or any remote AI provider with match evidence.
- Fail closed if an implementation path attempts network transfer of evidence.

## 4. Engineering sequence

### V5.1 — privacy and app stability
- Preserve current main and all previous branches.
- Confirm the privacy lock is before all network/database operations.
- Add tests or static checks that prevent evidence upload calls from Case Intake.
- Run Expo install check, Expo Doctor and TypeScript checks.
- Run the Android standalone APK workflow.

### V5.2 — local video experience
- [x] Add `expo-video ~58.0.14`, matching the official Expo SDK 58 reference.
- [x] Add one-video selection and an on-device preview using the selected asset URI.
- [x] Display available duration, dimensions, file size and MIME type without inventing missing metadata.
- [ ] Verify codec support and file-read behavior on physical Android and iOS devices.
- [ ] Add robust unsupported/unreadable-file recovery after device tests.
- [ ] Verify that playback and preview work offline with network disabled.

### V5.3 — local evidence processing
- [x] Implement bounded local frame sampling (up to six timestamps) using `expo-video.generateThumbnailsAsync` and render native thumbnail references with `expo-image`.
- [x] Display requested timestamps, and display `actualTime` only on platforms where the SDK exposes it (iOS); Android is labelled as requested time.
- [x] Copy the selected source video into the app-private Documents directory and write a versioned local JSON evidence manifest.
- [x] Calculate SHA-256 for the saved source video and provide an integrity re-check action.
- [x] Provide explicit deletion of the app-private video copy and its manifest; the original library item is not deleted.
- [x] Record sampled frame timestamps and dimensions in the manifest.
- [x] Convert native `VideoThumbnail` references into app-private PNG files using `expo-image-manipulator ~58.0.16`.
- [x] Record each persisted image filename, dimensions, timestamp basis and SHA-256 digest in manifest schema v2.
- [x] Reload saved PNGs from the app-private archive and display a persistent frame-sample timeline.
- [ ] Build an event timeline with detected football events; current timeline is only a bounded sample of video frames, not an event timeline.
- [ ] Validate save/list/verify/delete on physical Android and iOS devices.
- Add automated tests using synthetic fixtures only in test environments, never as production evidence or outcomes.

### V5.4 — validated computer vision
- Evaluate open-source on-device runtimes and compatible model licenses.
- Separate object detection, tracking, event classification and geometry into independently testable modules.
- Do not claim player/ball tracking until benchmarked on representative match footage.
- Do not draw an offside line unless camera calibration, pitch geometry, frame timing and uncertainty are available.
- Return “insufficient evidence” when prerequisites are not met.

### V5.5 — law traceability and reports
- Ingest only exact, verified IFAB 2026/27 passages from permitted official sources.
- Store edition, language, law/section, page, source URL, retrieval date and SHA-256.
- Treat English as controlling where official-language wording differs; label Arabic rendering accurately.
- Generate bilingual reports from real evidence and verified passages only.
- Distinguish observed facts, model inferences, legal reasoning and reviewer notes.

## 5. Release gates

- [ ] Privacy lock verified in code and tests.
- [ ] No media upload, network transfer or cloud AI invocation from the evidence workflow.
- [ ] CI quality checks pass on this branch.
- [ ] Android APK artifact exists and installs on a physical Android phone.
- [ ] Video preview and metadata are read from a real phone-selected clip.
- [ ] Local frame extraction is verified on a physical Android phone and iPhone with real user-selected clips.
- [ ] Physical-device test confirms local video copy, manifest, SHA-256 verification and deletion on Android and iOS.
- [ ] Physical-device test confirms saved PNG frame files reopen after app restart and are deleted with the case.
- [ ] Memory, thermal and battery behavior tested on representative devices.
- [ ] Computer-vision metrics measured on a documented, licensed evaluation set.
- [ ] Offside geometry disabled unless calibration and uncertainty checks pass.
- [ ] Law citations match verified source snapshots and hashes.
- [ ] PDF report contains only actual analysis results.
- [ ] iOS build and physical-device testing completed separately.

## 6. Explicit non-goals

- No fabricated incidents, referee decisions, law text, timestamps, frames, player identities or confidence scores.
- No cloud AI processing of match evidence.
- No promise of unlimited free compute or guaranteed professional-grade decisions.
- No claim of official IFAB/FIFA certification.
- No public-release claim based on a successful APK compilation alone.
