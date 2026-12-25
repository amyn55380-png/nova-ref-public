# NOVA REF — Football Referee Model Selection & Deployment Decision

Status: research decision; **no referee model is approved for production deployment yet**.
Target: Android-first, offline, on-device analysis.
Branch: `feat/nova-ref-professional-workspace`.

## Decision summary

Do not ship a generic object detector, a research desktop demo, or a foul-only classifier under the name "referee decision model". NOVA REF needs a staged, multi-task evidence system. The first deployable model must be selected only after its weights, license, runtime conversion, memory/latency, and held-out referee-reviewed benchmark have been verified.

The app's current local evidence store and video player are not an AI inference engine. Until an on-device model is integrated and tested, the Analysis Room must continue to say that visual detection and referee decisions are unavailable.

## Relevant specialist research

### X-VARS

- Repository: https://github.com/heldJan/X-VARS
- Paper: https://doi.org/10.48550/arXiv.2404.06332
- Described as a football-refereeing video-language research system.
- Its SoccerNet-XFoul collection contains more than 22,000 video-question-answer examples annotated by more than 70 experienced referees, with multiple answers retained for subjective decisions.
- The published implementation describes a CLIP-based spatio-temporal visual encoder and a Vicuna/LLaVA-derived language component, and documents an offline demo on a laptop.
- **Deployment decision:** research reference only. The public description does not establish a small Android-compatible model, a verified mobile conversion, a complete redistribution license chain, or production-level performance on the target phone. Do not package it as an Android model without those proofs.

### VARS / SoccerNet-MVFoul

- Repository: https://github.com/SoccerNet/sn-mvfoul
- Paper: https://doi.org/10.1109/CVPRW56347.2023.00552
- Focuses on foul type and severity using multi-view video.
- The dataset repository describes 3,901 actions with multiple live/replay views and annotations, and says video downloads require an NDA/password.
- **Deployment decision:** valuable foul-analysis research and evaluation reference, not a ready-to-ship single-view mobile model. Dataset access and model-weight licensing must be cleared before training or redistribution.

### General player/ball detectors

- Generic COCO models can at most provide broad object hypotheses.
- A player/ball box is not proof of contact, foul, handball, offside, penalty, DOGSO, or goal validity.
- Some football-specific YOLO weights are distributed under AGPL-3.0; dataset licensing does not automatically change the model or framework license.
- **Deployment decision:** use only as a separately labelled perception component after license review and mobile benchmarking. Never expose its class output as a referee decision.

## Required NOVA REF model architecture

1. **Video decoding and temporal sampling:** local decoder, source timestamps and actual timestamps kept distinct, variable-frame-rate handling, no network media calls.
2. **Pitch/camera understanding:** field-line and camera geometry estimates with measurable calibration quality; no offside line if calibration is untrusted.
3. **Football perception:** player, goalkeeper, referee, ball and relevant field-feature detection; confidence and localization uncertainty retained.
4. **Temporal tracking:** stable track IDs only when continuity is measured; no inferred identity or shirt number.
5. **Incident proposal models:** separate temporal heads for foul/contact, handball, offside phase, penalty-area incident, goal-line event, violent conduct and DOGSO. A proposal is not an adjudication.
6. **Event-specific evidence gates:** require the exact frames, visible body parts, camera view, timing, spatial calibration and contextual observations needed by that law.
7. **Law mapping:** IFAB edition selected by match date; cite official source metadata and link. No generated or unverified law quotations.
8. **Decision review:** show observed facts, model hypotheses, alternative interpretations, missing evidence, uncertainty and reviewer disposition separately.

## Minimum evidence gates

- **Offside:** playing moment, relevant ball/player locations, second-last-opponent context, legal body-part visibility, calibrated pitch/camera geometry, uncertainty bounds and enough temporal context. If any prerequisite fails, return `OFFSIDE_GEOMETRY_NOT_VERIFIABLE`.
- **Foul / challenge:** temporal context before and after the action, visible interaction/contact evidence where applicable, involved-player localization, occlusion and camera-angle quality. Do not infer contact from proximity alone.
- **Handball:** ball trajectory/contact evidence, arm/body visibility and relevant movement/context. A hand/arm bounding box alone is insufficient.
- **Penalty-area incident:** validated foul evidence plus calibrated penalty-area geometry. A location estimate alone is insufficient.
- **Goal / no goal:** ball crossing evidence relative to the goal line and camera geometry; ordinary goal-mouth proximity is insufficient.
- **Violent conduct / DOGSO:** event-specific temporal and contextual evidence; do not classify solely from a single frame.

## Android deployment gates

A model is not "integrated" until all of the following pass:

- Exact model artifact, source, version, SHA-256, license and redistribution rights recorded.
- Runtime and conversion path pinned and built in the actual Expo SDK 58 / React Native 0.88.2 generated Android project.
- Model is bundled or imported explicitly for offline use; no silent runtime downloads.
- Inference runs on a background executor with bounded memory and deterministic resource cleanup.
- Airplane-mode test proves inference works with no external network access.
- Output includes model/runtime version, source evidence ID, source frame hash, timestamp basis, class, score, normalized geometry and processing duration.
- Missing model, incompatible model, corrupt frame and low-quality evidence produce typed non-success states.
- Physical Android device test records latency, peak memory, thermal behavior, battery impact and crash rate.
- Held-out football footage is independently annotated by qualified referees. Report per-class precision/recall, confusion matrix, localization error, calibration error and uncertainty calibration. No single accuracy claim without the dataset split and protocol.
- No production release until Android upgrade/signing tests and privacy regression tests also pass.

## Privacy and licensing boundary

- Original video, extracted frames, thumbnails, audio, model embeddings, detections and derived evidence stay on the user's device.
- No Supabase, Gemini, cloud inference, remote telemetry or external analytics may receive media or media-derived evidence.
- Research dataset access restrictions must be respected. Do not bypass NDAs or redistribute restricted footage.
- Model, code, dataset and framework licenses are reviewed independently. A dataset's license does not automatically license model weights or a training pipeline.

## Immediate implementation order

1. Preserve the current local-only intake, player, archive and SHA-256 evidence manifest.
2. Complete the native Android runtime compatibility spike with a tiny deterministic test model before selecting a football model.
3. Build and test the local inference bridge and result provenance schema.
4. Evaluate separate player/ball/pitch perception models under compatible licenses.
5. Train or adapt temporal incident models on legally accessible referee-labelled clips; retain disagreement and uncertainty rather than forcing one label.
6. Add conservative event gates and connect only validated outputs to the Analysis Room timeline and report.
7. Run physical-device and held-out referee benchmark gates before enabling any referee-decision status.

## Sources reviewed

- X-VARS repository and research description: https://github.com/heldJan/X-VARS
- X-VARS paper: https://doi.org/10.48550/arXiv.2404.06332
- SoccerNet-MVFoul / VARS repository: https://github.com/SoccerNet/sn-mvfoul
- VARS paper: https://doi.org/10.1109/CVPRW56347.2023.00552
- OpenSportsLib (AGPL-3.0 project): https://github.com/OpenSportsLab/opensportslib
- Football-specific YOLO model card and AGPL-3.0 notice: https://huggingface.co/gianpaj/football-players-detection-1

## Updated candidate screening — 2026-12-25

### Candidate: mobadam/football-player-detection (YOLO26l)

- Model card: https://huggingface.co/mobadam/football-player-detection
- The model card declares Apache-2.0 and lists classes Ball, Player, Referee, Goalkeeper for football broadcast footage.
- It is a useful candidate for a controlled player/referee/ball perception evaluation, not a referee-decision model.
- NOT APPROVED for Android integration yet: the card's example uses the Ultralytics Python stack and a .pt weight. A supported Android/TFLite/MediaPipe conversion, exact artifact SHA-256, actual file size, inference latency/RAM on target devices, full dependency licensing, redistribution compatibility, and held-out test metrics have not been verified.
- The model card reports no complete evaluation table. Do not infer accuracy from its demo or class list.

### Candidate: martinjolif/yolo-football-pitch-detection

- Model card: https://huggingface.co/martinjolif/yolo-football-pitch-detection
- The model card declares AGPL-3.0, describes 32 pitch keypoints and explicitly notes that evaluation metrics are not yet provided.
- Rejected for the current $0 distributable app path unless the project deliberately accepts AGPL obligations after legal review and the missing performance metrics are supplied. No weights are to be bundled now.

### Research systems and data restrictions

- X-VARS describes referee-oriented video-language research and a laptop offline demo, but its public setup does not establish a small, supported Android artifact or production deployment compatibility. SoccerNet video access is NDA-gated for protected content.
- SoccerNet's current data portal states that some video datasets require an NDA and approval; its FAQ says the datasets are research-purpose only and not for commercial purposes. Do not include protected SoccerNet footage in a distributed product, training pipeline, or test bundle without the applicable rights.
- SoccerNet-MVFouls 2025 is gated behind an electronic NDA and approval. It is not a freely redistributable test set.

### Current decision

No candidate is integrated in this change. The next safe technical gate is a model-artifact intake manifest and Android conversion benchmark, with an explicit NOT_APPROVED state until every deployment and license gate is satisfied. The existing generic COCO model remains the only bundled detector and stays observation-only.

## Android candidate benchmark protocol

No candidate model may be approved based on a model-card demo alone. The benchmark must be run with the exact pinned artifact that would ship in the APK.

### Dataset and annotation
- Build a rights-cleared, locally stored evaluation set; never download or upload users' match clips.
- Split by match, not by adjacent frames, to prevent near-duplicate leakage.
- Have two qualified annotators label ball, player, referee, goalkeeper boxes and visibility/occlusion; adjudicate disagreements.
- Keep a separate incident set for later referee-law research; object detections alone are not referee decisions.

### Device protocol
- Record device model, Android API, RAM, ABI, model artifact SHA-256, runtime and app build commit.
- Run airplane-mode cold start and warm start; verify no runtime model download or network request.
- Measure per-frame latency (p50/p95), peak memory, sustained thermal behavior, battery use, dropped frames, and crash rate over repeated runs.
- Repeat on a lower-memory supported device before declaring compatibility.

### Metrics and acceptance
- Report per-class precision/recall and AP at stated IoU thresholds, ball-center localization error, and false positives per minute.
- Report results separately for broadcast wide shots, close-ups, occlusion, motion blur, low resolution, and camera cuts.
- Define thresholds before testing; do not tune on the held-out test split.
- Publish sample counts, confidence intervals, failure examples, and limitations.
- A pass only permits a perception-model release review. It does not authorize referee verdicts; incident-specific legal reasoning requires a separate validated evidence system and expert adjudication.

### Current measurement state
All candidate Android measurements remain NOT RUN. No latency, accuracy, battery, or memory figures are claimed.
