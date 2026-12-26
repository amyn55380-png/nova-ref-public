# NOVA REF — Initial Local Football Vision Candidate Review

Review date: 2026-12-26

This is a source-and-license screening only. No checkpoint was downloaded, executed, converted, or admitted. No match footage or user evidence was transmitted.

## Findings

### 1. RF-DETR / Roboflow sports soccer example — conditional research path

- The RF-DETR model family/package is described as Apache-2.0 and suitable for local use, including commercial use, according to the Roboflow materials reviewed.
- The soccer example lists player/goalkeeper/referee/ball detection, pitch detection, tracking, and team classification as separate components.
- The soccer example explicitly says its port is experimental/in progress and that no RF-DETR checkpoints are published yet; its current YOLO demo checkpoints are AGPL-3.0.
- Decision: **not an immediately usable pretrained checkpoint**. Keep as a possible architecture for a future model trained with independently rights-cleared football images/video and labels. Re-check exact package, architecture, model-weight, and dataset terms at the time of adoption.

Sources:
- https://github.com/roboflow/sports/tree/main/examples/soccer
- https://roboflow.com/build/player-tracking-app

### 2. reco-yolo26s-football — reject for current product integration

- Model card describes a detector for ball, player, and referee in amateur football.
- The published model card identifies the license as AGPL-3.0.
- It is a detector, not an incident/event or referee-decision model.
- Decision: **do not bundle or integrate** under the current permissive-license preference. It also does not solve foul/handball/offside legal reasoning.

Source:
- https://huggingface.co/Dura-S/reco-yolo26s-football

### 3. SoccerNet datasets — not eligible as product-training data without a rights change

- SoccerNet states its video dataset is research-only and not for commercial purposes; the underlying broadcast video is copyrighted.
- Some raw video repositories are NDA-gated.
- Individual SoccerNet algorithms have their own licenses and must be reviewed separately.
- Decision: **do not include SoccerNet broadcast video in product training, bundled fixtures, or redistribution** under the current product constraints. Research-only reading of papers/protocols is distinct from using restricted data.

Sources:
- https://www.soccer-net.org/faq
- https://www.soccer-net.org/data
- https://huggingface.co/datasets/SoccerNet/SoccerNet_raw_HQ

### 4. FootAndBall — insufficient artifact-rights evidence

- The public repository describes an integrated player/ball detector and contains source and a LICENSE file.
- The repository landing-page evidence reviewed does not establish the redistribution/commercial rights for every model weight/checkpoint artifact.
- Decision: **do not use or redistribute model weights** until each exact artifact's provenance, license, training-data rights, hash, and reproducibility are verified.

Source:
- https://github.com/jac99/FootAndBall

### 5. Other football-analysis repositories — not a ready decision engine

- Several public repositories combine object detection, tracking, pitch mapping, and overlays, but their checkpoints may be absent, AGPL-licensed, or tied to narrow/demo datasets.
- Even a strong player/referee detector does not identify a foul, handball, DOGSO, goal validity, or offside law outcome.
- Decision: use such repositories only as architecture references after per-file and per-weight licensing review; do not import their checkpoints by implication.

## Current recommendation

There is **no candidate in this initial scan that is ready to integrate as a licensed, validated, on-device referee-decision model**.

The safest next engineering step is to preserve the current generic detector as observation-only and prepare an independent, rights-cleared evaluation path:
1. Use synthetic fixtures for pipeline correctness only, clearly labeled as synthetic.
2. Obtain football footage and annotations only where the provider grants explicit rights for the intended training/evaluation and product use.
3. Train or select each perception component separately (players/officials, ball, pitch geometry, temporal events).
4. Validate on match-disjoint data and physical Android devices.
5. Keep every legal decision blocked until the incident-specific evidence gate passes.

## Scope reminder

This review does not authorize network access from the mobile analysis runtime. It does not authorize sending user clips to Roboflow, SoccerNet, Hugging Face, hosted inference, or any external service. All future model downloads are build-time artifacts only; user media stays on-device.
