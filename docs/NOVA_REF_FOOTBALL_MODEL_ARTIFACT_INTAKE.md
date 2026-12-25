# NOVA REF — Football Model Artifact Intake (2026-12-25)

Status: screening only. No football-specific model is approved or bundled by this intake.

## Candidate A: mobadam/football-player-detection

- Repository: https://huggingface.co/mobadam/football-player-detection
- Model family declared by card: YOLO26l, trained for football broadcast footage.
- Declared license: Apache-2.0 (model repository card only; independently review upstream Ultralytics code/runtime and all dependencies before redistribution).
- Declared labels: Ball, Player, Referee, Goalkeeper.
- Repository file listing exposes `player_detector.pt` at approximately 53.1 MB; the repository reports approximately 80.7 MB total.
- Documented example uses the Ultralytics Python package and PyTorch `.pt` weights.
- Model card does not publish a complete held-out evaluation table or a supported Android/TFLite/MediaPipe deployment artifact.

### Intake decision

`NOT_APPROVED_FOR_ANDROID`

Reasons:
1. No verified Android-compatible converted artifact (TFLite/LiteRT/MediaPipe task) has been produced.
2. No converted-artifact SHA-256, conversion recipe, numerical parity report, or reproducible build record exists.
3. No physical-device latency, peak RAM, thermal, battery, or crash measurements exist.
4. No independently verified match-separated precision/recall, confusion matrix, small-ball recall, or calibration report exists.
5. Model labels support object perception only; they do not establish contact, foul, handball, offside, DOGSO, penalty, or goal validity.

Do not download, convert, package, or ship this candidate until these gates are met. No user match video or frame may be used for cloud conversion or inference.

## Current bundled detector

- Artifact: EfficientDet-Lite0 INT8, generic COCO.
- Runtime: MediaPipe Tasks Vision Android.
- Scope: generic `person` and `sports ball` detections only.
- Explicitly not a football referee-decision model.
- Keep it observation-only; do not translate detections into referee verdicts.

## Data and evaluation constraints

- SoccerNet offers task-specific tracking, calibration, action spotting and ball-action annotations; some video datasets are NDA-gated and access requires approval.
- Do not bypass dataset access controls or redistribute protected footage.
- Build a rights-cleared local evaluation set, split by match, with referee-reviewed incident labels. Do not upload user evidence to create a benchmark.
- Object-detection validation and incident-decision validation are separate gates.

## Required acceptance evidence before any Android model approval

1. Exact source revision, weight filename, immutable revision, byte size, SHA-256, license and redistribution review.
2. Reproducible conversion and pinned Android runtime version.
3. Numerical parity test against the source model on a fixed, rights-cleared local image set.
4. Android offline cold/warm inference test on a lower-memory and a representative device.
5. p50/p95 latency, peak memory, thermal, battery, dropped-frame and crash measurements.
6. Match-separated held-out metrics for each class, including small/occluded ball and referee/player confusion.
7. Explicit statement that object detection does not issue referee decisions.
8. Separate temporal incident model, evidence gates, calibrated geometry and independent referee-reviewed validation before any incident classification is enabled.

## Sources

- Model card: https://huggingface.co/mobadam/football-player-detection
- Model files: https://huggingface.co/mobadam/football-player-detection/tree/main
- SoccerNet data portal: https://www.soccer-net.org/data
- SoccerNet action spotting toolkit: https://github.com/SoccerNet/sn-spotting
