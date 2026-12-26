# NOVA REF — Football Model Artifact Intake (2026-12-25)

Status: research only. Candidate is pinned for provenance, but blocked from conversion and production pending license and security review.

## Candidate A: mobadam/football-player-detection

- Repository: https://huggingface.co/mobadam/football-player-detection
- Declared architecture: YOLO26l, trained for football broadcast footage.
- Model card declares Apache-2.0 and labels Ball, Player, Referee, Goalkeeper.
- Exact file: `player_detector.pt`
- File revision: `101de28`
- File size: 53,140,901 bytes.
- SHA-256: `05ee5d6c1ed37d92b0425a4d98cbb656bd71869860615590dbfaae913d75087f`
- Format: PyTorch checkpoint; Hugging Face identifies pickle imports in the checkpoint.

### Critical license conflict — do not ship

The repository card declares Apache-2.0. Ultralytics' current licensing guidance separately states that YOLO-trained models are AGPL-3.0 by default, and that using Ultralytics code, architectures, or trained/fine-tuned models requires either releasing the entire project under AGPL-3.0 or obtaining an Enterprise license for proprietary/closed-source, commercial, embedded, and similar deployments.

These statements create an unresolved rights conflict for this particular fine-tuned checkpoint. Do not infer that the model-card Apache declaration overrides upstream model/architecture terms. Obtain written clarification from the model publisher and, where applicable, Ultralytics; review the complete license chain before conversion, redistribution, or app bundling.

### Security gate

The checkpoint is a pickle-based PyTorch file. Do not deserialize it on a developer workstation or a CI runner with secrets, write permissions, or access to sensitive resources. Any future inspection/conversion must run in a disposable isolated environment with no credentials and restricted network access, after security review.

### Android conversion status

Ultralytics documents YOLO26 export to LiteRT/TFLite for Android, including FP32 and quantized formats. This establishes a possible conversion path for the architecture family, not that this specific YOLO26l checkpoint converts correctly or performs acceptably on NOVA REF's Android devices.

Current status:
- Android artifact: NOT_CREATED
- Conversion recipe: NOT_RUN
- SHA-256 of converted artifact: NOT_AVAILABLE
- Source-vs-converted numerical parity: NOT_RUN
- Android interpreter integration: NOT_IMPLEMENTED
- Offline device benchmark: NOT_RUN
- Held-out football benchmark: NOT_RUN
- Referee-decision validation: NOT_RUN

### Intake decision

`BLOCKED_LICENSE_AND_ANDROID_VALIDATION`

Do not download, deserialize, convert, package, or ship this candidate until licensing and security gates are resolved. Do not use user match videos or extracted frames for cloud conversion, remote inference, or third-party evaluation.

## Current production detector

- EfficientDet-Lite0 INT8, generic COCO.
- MediaPipe Tasks Vision Android runtime.
- Only generic person/sports-ball observations.
- Not a football referee-decision model.
- Must remain observation-only.

## Required approval evidence

1. Written resolution of Apache-2.0 versus AGPL-3.0 applicability and redistribution rights.
2. Security review and isolated checkpoint inspection.
3. Reproducible conversion with pinned source/toolchain and artifact hashes.
4. Source-versus-converted parity on a rights-cleared local test corpus.
5. Android offline cold/warm inference, latency p50/p95, peak RAM, thermal, battery, dropped-frame and crash measurements.
6. Match-separated held-out precision/recall, localization error and uncertainty calibration for every class.
7. Independent referee-reviewed incident validation before any incident classification is exposed.
8. Explicit provenance and model limitations in every saved result.

## Sources

- Model card and Apache-2.0 declaration: https://huggingface.co/mobadam/football-player-detection
- Exact model file and Xet pointer SHA-256: https://huggingface.co/mobadam/football-player-detection/blob/main/player_detector.pt
- Ultralytics LiteRT export guide: https://docs.ultralytics.com/integrations/litert
- Ultralytics licensing: https://www.ultralytics.com/license
- Ultralytics licensing FAQ on trained models: https://www.ultralytics.com/blog/is-yolo-free-for-commercial-use
- SoccerNet data portal: https://www.soccer-net.org/data
