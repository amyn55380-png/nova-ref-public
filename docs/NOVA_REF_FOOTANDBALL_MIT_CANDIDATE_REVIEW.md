# NOVA REF — FootAndBall MIT Candidate Review

Date: 2026-12-25
Decision: `RESEARCH_CANDIDATE_ONLY` — not approved for Android production.

## Why this candidate is worth evaluating

Repository: https://github.com/jac99/FootAndBall

The repository publishes a custom, fully-convolutional football detector and declares the repository code under the MIT License. The accompanying VISAPP 2020 paper describes an FPN-style architecture with separate output heads:
- A high-resolution ball confidence map designed for small ball detection.
- A player confidence map and player bounding-box regression head.

The published checkpoint is `models/model_20201019_1416_final.pth` (825,503 bytes in the Git tree). This is materially smaller than the previously screened YOLO26l checkpoint and is not based on the Ultralytics YOLO codebase.

## Important limits

- The published model detects only ball and players. It does not identify referees, goalkeepers, teams, or incidents.
- It is an object-perception component only; it cannot decide offside, foul, handball, penalty, DOGSO, goal validity, or any law interpretation.
- The project was tested with PyTorch 1.10.2 / Python 3.8 in 2020; current Android support is not demonstrated.
- The README states the code is MIT. It does not separately and unambiguously state the license/redistribution rights of the pretrained checkpoint.
- The checkpoint was trained using ISSIA-CNR Soccer and SoccerPlayerDetection datasets. Their applicable terms, derived-weight rights, and redistribution permissions have not been verified here.
- No ONNX, LiteRT, TFLite, MediaPipe task, or other Android deployment artifact is provided.
- No parity, mobile-device performance, or independent contemporary-footage benchmark has been run.

## Required gates

1. Obtain written clarification of checkpoint licensing and rights in weights derived from the named datasets.
2. Pin an immutable repository commit and compute the checkpoint SHA-256 from the exact downloaded bytes.
3. Review the checkpoint format safely; do not load untrusted pickle content in a CI runner containing secrets.
4. Build a reproducible ONNX/LiteRT/TFLite conversion proof-of-concept in a disposable, no-secrets environment.
5. Compare source PyTorch outputs with converted outputs on a rights-cleared fixed image corpus.
6. Integrate only a local Android runtime; verify airplane-mode inference and absence of network calls.
7. Measure cold/warm p50/p95 latency, peak RAM, thermal behavior, battery impact, dropped frames, and crash rate on lower-memory and representative Android devices.
8. Benchmark separately on match-separated broadcast and phone-recorded footage, reporting ball/player precision, recall, localization error, and uncertainty.
9. Keep referee-decision status disabled until a separate, referee-reviewed incident model and legal-evidence validation are completed.

## Privacy boundary

No user match video, frame, or evidence may be uploaded to a hosted conversion service, remote inference API, or third-party evaluation platform. Any evaluation must use rights-cleared test media locally. No model may be downloaded at app runtime.

## Current decision

`NOT_APPROVED`

Keep the existing EfficientDet-Lite0 detector unchanged and observation-only. FootAndBall is a promising low-size MIT-code research candidate, not a ready-to-ship model. The MIT code license must not be mistaken for proof that the checkpoint weights and training datasets can be redistributed.
