# Football Model Candidate and Dataset Rights Review — 2026-12-26

## Decision

Do not replace the current EfficientDet-Lite0 model in this release. Keep it as an offline generic observation baseline only. No specialist referee model is admitted yet.

## Candidate: RF-DETR

Official project and package documentation currently describe:
- The RF-DETR code package and Nano/Small/Medium/Large detection checkpoints as Apache-2.0.
- The optional Atto/Femto/Pico/XL/2XL detection checkpoints as Roboflow Platform Model License components, with self-hosted commercial deployment requiring an Enterprise add-on.
- TFLite export is documented as experimental/work-in-progress with known conversion and tensor-layout instability.
- LiteRT export is documented as a mobile/edge route, but requires target-device profiling and output parity checks.

Sources:
- https://github.com/roboflow/rf-detr
- https://pypi.org/project/rfdetr/
- https://github.com/roboflow/rf-detr/blob/develop/docs/exports/tflite.md
- https://rfdetr.roboflow.com/latest/cookbooks/export-mobile/

Conclusion: RF-DETR Small may be a lawful generic detector candidate to benchmark, but it is not a referee model, does not recognize fouls or handball, and is not yet proven to run efficiently on the supported Android device. No checkpoint is downloaded or bundled by this change.

## Dataset candidates and restrictions

Official SoccerNet material currently lists useful task families including camera calibration, player tracking, ball-action spotting, multi-view foul recognition, and game-state reconstruction.

Access differs by dataset:
- Some calibration/tracking/re-identification datasets are listed as public.
- Multiple broadcast video and ball-action datasets are gated or NDA-gated.
- SoccerNet Raw HQ is explicitly restricted to research/non-commercial use under its NDA; access does not grant copyright or redistribution rights.
- Each dataset's exact card, license, access gate, and terms must be checked independently before any training or inclusion in a shipped product.

Sources:
- https://www.soccer-net.org/data
- https://github.com/SoccerNet/SoccerNet
- https://huggingface.co/datasets/SoccerNet/SoccerNet_raw_HQ

Conclusion: do not download, train on, bundle, or redistribute NDA-gated or research-only broadcast footage for a commercial/product model. Public task labels do not automatically grant rights to the underlying footage. Use only a rights-cleared dataset or user-owned/consented clips with a documented legal basis.

## Proposed model-development plan

1. Keep the existing generic detector for local person/ball observations.
2. Build a dataset manifest with source URL, exact license, rights holder, access type, permitted use, redistribution permission, consent basis, and content hash.
3. Prioritize a small, separate football perception model for player/referee/ball detection and tracking, trained only on cleared data.
4. Develop incident-specific temporal classifiers only after collecting independently adjudicated examples and counterexamples:
   - contact/challenge candidate;
   - possible handball context;
   - ball-out / goal-line evidence;
   - possible offside sequence and ball-contact time;
   - violent conduct / serious foul play candidate;
   - DOGSO context.
5. Treat each model output as a review candidate with supporting frames, uncertainty, alternative explanations, and explicit abstention.
6. Require match-disjoint train/validation/test splits, per-class precision/recall, false-positive analysis, calibration, and independent adjudication.
7. Export to Android LiteRT/TFLite only after reproducible conversion, numerical parity tests, and physical-device latency/memory/thermal profiling.
8. Keep all runtime inference offline. The application must not send video, frames, or derived evidence to cloud services.

## Release gate

This review is research and admission planning only. It does not validate a checkpoint or claim professional referee accuracy. No new model weights, dataset media, or remote inference are introduced.
