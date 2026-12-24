# NOVA REF — Professional Local Analysis Roadmap

Status: active implementation plan; not a feature-completion or accuracy certificate.
Base branch: `migration/v5-local-evidence`.
Working branch: `feat/nova-ref-professional-workspace`.

## Product contract

- NOVA REF analyzes user-selected football incident video; it is not a football news, league, club, or referee-profile product.
- Original video, extracted frames, thumbnails, audio, embeddings, and all other video-derived evidence stay on the device. No cloud AI, remote video upload, or evidence-bearing analytics requests.
- Free-first: no paid API dependency, billing requirement, or promise of unlimited compute.
- No fabricated player identities, shirt numbers, event labels, timestamps, measurements, legal passages, citations, confidence values, or decisions.
- Every result distinguishes observed evidence, model detections, interpretation, legal reasoning, and human reviewer notes.
- If prerequisites are missing, return a typed insufficient-evidence state. Offside geometry must use `OFFSIDE_GEOMETRY_NOT_VERIFIABLE` unless camera/pitch calibration, relevant frame timing, player/ball localization, and uncertainty checks all pass.
- Preserve Android package/bundle identifier `com.novaref.app`, existing release signing identity, and current production installation path. Development builds must remain separately identifiable.

## Experience architecture

1. **Command Home** — premium dark football-intelligence workspace, quick start, local privacy state, recent cases, and clear module navigation.
2. **Video Intake** — local video picker/player, metadata validation, frame sampling, local archive, integrity verification, and deletion.
3. **Analysis Room** — staged progress with honest states: media validation, frame decoding, detector readiness, object detection, tracking, incident candidates, evidence validation, law mapping, report generation. A stage cannot show completed unless its output exists and passes validation.
4. **Evidence Studio** — frame timeline, source timestamp basis, image dimensions, per-file SHA-256, side-by-side frame review, reviewer annotations, and provenance.
5. **Incident Review** — candidate categories (offside, foul/challenge, handball, penalty, goal/no-goal, violent conduct, DOGSO, ball out), each backed by observable evidence and explicit uncertainty. Candidate detection is not a final referee decision.
6. **IFAB Law Library** — edition selected by match date and applicable competition implementation; metadata and official links only until reuse rights are documented. No verbatim text or copied assets without permission.
7. **Decision Review** — technical findings, alternative interpretations, missing evidence, legal applicability, reviewer approval, and audit trail.
8. **Report Studio** — bilingual Arabic/English PDF with source manifest, evidence timeline, hashes, model/runtime versions, limitations, references, and human-review status.

## Local computer-vision strategy

### Runtime evaluation

- Android-first runtime candidate: Google LiteRT `CompiledModel`, currently version `2.5.0` (official Android release table marks it latest as of 2026-12-16). Official documentation lists Android minSdk 24 for this release family; do not raise the app's minSdk without a separate compatibility decision.
- Keep ONNX Runtime React Native and MediaPipe Tasks as alternatives only; do not add multiple inference runtimes to the same build while the native integration is being proven.
- Before dependency installation, inspect the generated Expo SDK 58 / React Native 0.88.2 Gradle project and Expo Modules integration points. Implement a narrow local native bridge, not a broad third-party wrapper.
- Prove the runtime with a tiny deterministic test model and persisted local PNG frames first. Test CPU inference first; test GPU only with a verified fallback to CPU and measure inference plus output readback.
- Do not add a runtime dependency until clean Expo prebuild, Android debug APK, Android release build feasibility, model loading, airplane-mode execution, app-size/memory impact, and physical-device inference are tested.
- Do not ship a generic COCO detector as a football incident classifier. Generic detection may identify broad objects but does not establish football-specific event understanding.
- Model assets must be versioned, checksummed, licensed for redistribution/use, bundled or imported through an explicit offline flow, and never downloaded silently at analysis time.

### Processing stages

1. Decode video locally and record exact source metadata and timestamp precision.
2. Select bounded, adaptive frames; keep requested and actual timestamps distinct.
3. Detect candidate persons, sports ball, and field features only where the selected model supports them.
4. Track detections across frames with stable track IDs only when continuity metrics pass; do not infer player identity.
5. Detect candidate events using a separately evaluated temporal model or explicit rule-based evidence pipeline.
6. Apply event-specific evidence gates. Example: offside requires the relevant second-last-opponent/ball context, playing moment, body-part visibility, pitch orientation, calibration, and uncertainty bounds.
7. Map only validated observations to the correct IFAB edition and permitted source references.
8. Produce a structured report; if any mandatory stage fails, downgrade the result to inconclusive or insufficient evidence.

## Runtime decision log\n\n- ONNX Runtime React Native 1.24.3 is not approved for installation in this branch yet. npm currently lists 1.24.3, while a September 2026 upstream discussion reports the Gradle `VersionNumber` issue and recommends patching the dependency until a fixed package is published. A separate upstream issue reports dynamic Maven resolution for the Android native runtime. Avoid an unpinned native ML dependency in a release-critical app.\n- MediaPipe Tasks is the next Android-native spike candidate. The official setup guide documents Android SDK 28+ and native Tasks Vision dependencies; feasibility must be proven in the existing Expo prebuild pipeline before implementation.\n- Roboflow's public Soccer AI example identifies separate player, ball, and pitch detection stages, but its current demo uses YOLO checkpoints under AGPL-3.0; it states RF-DETR checkpoints are not yet published in that example. Do not bundle those YOLO weights until the project's distribution/licensing obligations are reviewed. The example also highlights ball detection, occlusion, and camera calibration as open technical challenges. A dataset being CC BY 4.0 does not automatically grant a trained model the same license.\n\n### Android-first vision spike (December 2026)

- The Android build on commit `e10f22a627540b4411074edaa27d57bf6f085692` completed successfully: clean Expo prebuild, standalone debug APK compilation, staging, and artifact upload all passed. The artifact is QA-only and uses a separate `.debug` application ID.
- Updated official Google AI Edge Android documentation (last updated 2026-12-21) marks LiteRT `CompiledModel` v`2.5.0` as the latest Android release and lists minSdk 24. This supersedes the earlier 2.4.1 candidate note; confirm the exact 2.5.0 Maven artifacts resolve in the generated project before pinning them.
- LiteRT's modern `CompiledModel` API supports CPU/GPU/NPU pathways; this app's first spike must use CPU as the deterministic baseline and never block the UI thread. Keep the model instance and reusable buffers confined to one background executor, close buffers before the model, and measure output readback as part of inference timing.
- EfficientDet-Lite0 from the LiteRT community model repository is listed under Apache-2.0 and trained on COCO 2017. It remains a generic detector, not a football incident model. A `person` or `sports ball` detection is only an object hypothesis; it does not establish player identity, ball possession, contact, offside geometry, foul, penalty, or goal validity.
- The model can be evaluated against already-persisted local PNG evidence frames first. Do not decode or upload the source video to a remote service. Model inference results must retain the frame hash, source evidence ID, timestamp basis, class label, confidence, and normalized bounding box.
- Before bundling any weights, verify the exact upstream model artifact, SHA-256, metadata compatibility, redistribution license and third-party dataset terms. A third-party model card is not sufficient proof of the complete legal chain.
- Initial Android acceptance gate: local-only model load; deterministic output schema; graceful `MODEL_NOT_INSTALLED` / `MODEL_INCOMPATIBLE` / `INSUFFICIENT_EVIDENCE`; bounded memory and inference timing; offline airplane-mode test; no change to application ID or signing config. iOS remains explicitly unsupported until a separate native implementation is built and tested.

## Quality and safety gates

- Unit tests for evidence provenance, timestamps, hashes, deletion, malformed media, missing frames, and corrupt manifests.
- Privacy regression tests fail if evidence paths invoke fetch, Supabase Storage, Gemini, or any external network endpoint.
- Model tests use licensed, documented football footage with event-level ground truth and train/validation/test separation.
- Report precision/recall, per-class confusion, localization error, tracking continuity, calibration error, and device latency/memory/battery. Do not publish a single accuracy percentage without a documented benchmark.
- Device tests include offline mode, app restart, low storage, long clips, variable frame rate, rotation, unsupported codecs, thermal throttling, and interruption/retry.
- Release gates include Android physical-device and iOS physical-device tests, package/signing identity verification, privacy audit, and CI.

## Current verified baseline

- Existing V5 code saves a selected source video and sampled PNG frames in app-private document storage with SHA-256 digests and a versioned manifest.
- Existing sampling is a bounded sample of up to six requested timestamps; it is not exhaustive analysis and not an event timeline.
- Current physical-device user test confirmed that the app opens and the user can upload/play a clip. It does not establish offline privacy, frame persistence after restart, or computer-vision accuracy.
- Football-specific detection, player/ball tracking, event classification, calibrated offside geometry, and verified legal passage ingestion remain incomplete.
- The old cloud Gemini Edge Function exists in the repository but is not part of the V5 local evidence workflow and must not be wired into it.

## Implementation sequence

- [x] Establish a separate feature branch from the V5 local-evidence branch.
- [x] Deliver first premium Home workspace redesign without changing account, upload, or evidence-storage behavior.
- [ ] Build a shared design token/component layer and polish all core screens consistently.
- [ ] Build Analysis Room state machine backed only by real local stage outputs.
- [ ] Add LiteRT 2.5.0 offline runtime spike and model compatibility proof before selecting a production model.
- [ ] Add generic object detection as a clearly labelled technical capability only after model/license/device validation.
- [ ] Evaluate football-specific ball/player detection and temporal incident models on a documented dataset.
- [ ] Add event evidence gates and uncertainty-aware result schema.
- [ ] Add verified IFAB edition/reference mapping and bilingual report provenance.
- [ ] Complete privacy, performance, accuracy, and physical-device release gates.

## Official technical references

- ONNX Runtime React Native: https://onnxruntime.ai/docs/get-started/with-javascript/react-native.html
- ONNX Runtime mobile development: https://onnxruntime.ai/docs/tutorials/mobile/
- LiteRT for Android (release table, minSdk, CompiledModel): https://developers.google.com/edge/litert/android
- LiteRT CompiledModel Android implementation guide: https://developer.android.com/agents/skills/device-ai/litert/litert-runtime/skill
- EfficientDet-Lite0 model card and license: https://huggingface.co/litert-community/efficientdet
- Android on-device ML overview: https://developer.android.com/ai/overview
