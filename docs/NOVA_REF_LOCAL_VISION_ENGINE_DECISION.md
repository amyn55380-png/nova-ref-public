# NOVA REF — Local Football Vision Engine Decision (V5)

Status: engineering decision / evaluation plan; **not an implemented detector or accuracy claim**.
Target branch: `feat/local-football-analysis-foundation`
Privacy invariant: source video, decoded frames, crops, embeddings, detections and derived evidence stay on the device. No remote inference or evidence upload.

## Verified baseline

- The current mobile intake selects one video, previews it, samples up to six requested timestamps, and can persist the source video and PNG samples in app-private Documents storage with SHA-256 hashes.
- The six-frame sample is not exhaustive and is not an incident detector.
- The current V5 plan explicitly records that there is no verified football-specific player/ball detection, tracking, calibrated pitch geometry or real-video end-to-end analysis.
- A legacy Supabase Edge Function still contains a Google Gemini evidence-processing path with explicit consent. It is not acceptable for the local-only V5 workflow and must not be called by mobile evidence intake or the new local engine.

## Runtime candidates and licensing gate

### Candidate A — NanoDet-Plus (first mobile feasibility spike)

- Upstream repository: https://github.com/RangiLyu/nanodet
- Upstream repository advertises Apache-2.0 and an Android demo using ncnn; it reports small model artifacts and mobile CPU performance.
- Use it only to benchmark the native Android inference integration and frame preprocessing. The upstream generic detector is **not** a football referee model and its generic labels cannot establish ball possession, contact, offside, handball or a foul.
- Before shipping any weights, independently record the exact weight URL, SHA-256, training dataset, dataset terms, label map, model license and redistribution rights. The repository license alone does not automatically establish the rights for every third-party checkpoint or dataset.

### Candidate B — ONNX Runtime React Native

- Upstream integration: https://github.com/microsoft/onnxruntime/tree/main/js/react_native
- Official project documentation describes direct ONNX inference in React Native on Android and iOS and an Expo config-plugin/prebuild integration.
- This is a runtime option, not a model. It does not supply football-specific weights, labels, tracking or legal reasoning. Native build size, device compatibility, memory and thermal behavior must be benchmarked before adoption.

### Explicitly not selected for a $0/private deployment

- Do not silently adopt Ultralytics YOLO weights or code. Ultralytics states its default AGPL-3.0 terms require the complete corresponding derivative project to be open-sourced, or an Enterprise licence for proprietary/commercial deployment. This repo must complete a project licensing review before any such use. See https://www.ultralytics.com/license.

## Required staged engine

1. **Local preflight** — verify file exists, metadata, duration, codec readability, storage headroom and SHA-256. Failure is explicit and retryable.
2. **Frame sampling** — deterministic, bounded, configurable sampling with timestamps labelled requested vs actual. Preserve source frame dimensions and sampling policy.
3. **Object detection** — separate classes for player, goalkeeper, referee, ball and relevant pitch landmarks. Every detection stores model/version, frame timestamp, bounding box, score and preprocessing transform. Unknown/low-score objects remain unknown.
4. **Tracking** — link detections across adjacent frames with track IDs and lost-track intervals. Never infer identity, jersey number or team without validated evidence.
5. **Event proposals** — propose candidate moments only (challenge/contact, possible handball, ball crossing, possible offside phase). Event proposals are not referee decisions.
6. **Geometry gate** — offside geometry is disabled unless the relevant frame timing, calibrated camera/pitch mapping, player/ball locations and uncertainty bounds all pass. Otherwise emit `OFFSIDE_GEOMETRY_NOT_VERIFIABLE`.
7. **Law review** — use the match-date edition and verified/authorized IFAB references only. If the exact legal passage is not licensed and verified, label legal reasoning preliminary and cite only the official external reference link.
8. **Decision support** — separate observed facts, model inferences, alternative interpretations, missing evidence and human reviewer findings. Output `insufficient_evidence` rather than a guessed verdict when gates fail.
9. **Local report** — generate bilingual report and PDF on device from the saved, auditable analysis record.

## Output contract (no fabricated analysis)

Every analysis run must record:
- case ID, source SHA-256, manifest schema, engine version and model/checkpoint hashes;
- device/platform/runtime, sampling policy, frame timestamps and timestamp basis;
- detections/tracks/events with per-item provenance and uncertainty;
- gate results and machine-readable failure codes;
- applicable law edition selection basis and verified source snapshot IDs (or explicit absence);
- final status: `supported`, `inconclusive`, or `insufficient_evidence`;
- human review status, creation time and audit history.

Never output invented player identities, jersey numbers, timestamps, event categories, measurements, confidence values or official decisions.

## Validation gates before enabling any analysis result

- Unit tests for preprocessing, coordinate transforms, timestamps, tracking continuity and uncertainty handling.
- A legally usable, documented football evaluation set with separate train/validation/test splits; no user videos used for training without explicit rights and consent.
- Per-class precision/recall, ball detection recall, tracking metrics, false-positive rate and calibration/uncertainty evaluation, reported by camera angle, resolution, lighting and occlusion.
- Physical Android tests on low/mid-range devices: decode success, latency, peak RAM, thermal throttling, battery and offline operation.
- Network inspection proving no source media, frames, crops, embeddings or derived evidence leave the device.
- Regression tests proving uncalibrated offside geometry and unsupported legal citations are rejected.
- Human expert review before any claim of professional-grade performance.

## Immediate implementation order

1. Add an isolated local-analysis domain contract and deterministic preflight that cannot issue a referee verdict.
2. Benchmark the NanoDet Android feasibility spike and ONNX Runtime alternative without bundling unlicensed weights.
3. Choose one runtime only after APK size, native build, device and licence checks.
4. Obtain or create a football-specific dataset/model with documented rights; train/evaluate offline.
5. Add player/ball detection, then tracking, event proposals, geometry gates and reporting in separate reviewed pull requests.

**Current truth:** V5 has local video/evidence intake. It does not yet have automated football incident analysis.