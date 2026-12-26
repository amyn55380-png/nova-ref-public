# NOVA REF — Local Referee Model Acceptance Gates

## Purpose

Define the evidence, privacy, licensing, runtime, and validation gates that must pass before NOVA REF may present any automated referee-decision conclusion. This document does not certify or introduce a model.

## Non-negotiable privacy boundary

- Match videos, extracted frames, crops, embeddings, detections, tracking data, and derived evidence remain on the user's device.
- No upload to Supabase Storage, Gemini, analytics, telemetry, crash-report attachments, hosted inference, or third-party evaluation.
- Model files may be downloaded as application assets during a separately documented build/release process; user media must never be part of that process.
- Runtime networking tests must prove that analysis of a local fixture produces no outbound requests.
- If any future remote workflow is proposed, it must be disabled by default and require a separate, informed, per-operation opt-in. It is outside the current implementation scope.

## Current capability statement

The installed EfficientDet Lite0 COCO model is a generic object detector. It may report generic classes such as person and sports ball. It is not a football event classifier, player tracker validated for match footage, or referee-decision model. It must never emit a foul, handball, penalty, goal-validity, DOGSO, ball-out, or offside verdict.

## Model admission gates

A candidate model is ineligible for integration until every gate below has documentary evidence:

1. **Identity and provenance**
   - Exact upstream repository and immutable revision.
   - Exact checkpoint URL, byte size, SHA-256, architecture, input/output tensor contract, and preprocessing.
   - Reproducible conversion path to a mobile-safe format; no unsafe pickle deserialization in production.
2. **License and rights**
   - Code, checkpoint weights, training data, and evaluation data licenses checked independently.
   - Commercial-use, redistribution, derivative-work, attribution, and app-bundling rights documented.
   - A permissive code license alone does not establish checkpoint or dataset rights.
   - Reject unknown, non-commercial-only, research-only, or incompatible copyleft terms unless explicitly approved for this app.
3. **Task fit**
   - Separate evidence for object detection, multi-object tracking, event recognition, and referee-law reasoning.
   - A detector is not treated as an event classifier; an event classifier is not treated as a legal decision engine.
   - Offside requires calibrated camera geometry, pitch-plane mapping, ball-contact moment, second-last-opponent context, relevant body-part visibility, and uncertainty bounds.
4. **On-device feasibility**
   - Android CPU/GPU/NNAPI compatibility and minimum supported device requirements.
   - Peak memory, model size, cold-start, per-frame latency, thermal behavior, battery use, and long-video behavior measured on physical devices.
   - No network permission or runtime network dependency for inference.
5. **Validation**
   - A rights-cleared, representative, independently annotated dataset with annotation protocol and adjudication.
   - Split by match/game, not random adjacent frames, to prevent leakage.
   - Per-class precision, recall, F1, confusion matrix, calibration, false-positive/false-negative analysis, and confidence intervals.
   - Stress tests for occlusion, camera cuts, low resolution, motion blur, compression, frame-rate changes, and ambiguous incidents.
   - Pre-registered acceptance thresholds for each incident class; no single aggregate accuracy score may hide a weak class.
6. **Safety and product behavior**
   - Abstain when evidence is incomplete, conflicting, out of distribution, or below calibrated thresholds.
   - Preserve evidence timestamps, source hashes, model identity, preprocessing version, and limitations.
   - Human-review status remains distinct from an automated legal conclusion.
   - No invented identities, shirt numbers, timestamps, geometry, or law citations.

## Incident-specific release gates

- **Offside:** blocked until all geometry and moment-of-play prerequisites are verified. Otherwise return `OFFSIDE_GEOMETRY_NOT_VERIFIABLE`.
- **Foul / handball / penalty / DOGSO / violent conduct:** blocked until a validated temporal event model and incident-specific evaluation exist.
- **Goal validity / ball out:** blocked until ball-boundary and line-crossing evidence is validated under perspective and occlusion.
- **Generic person/ball detection:** may be displayed only as observations with model scope and confidence, never as a referee verdict.

## Required release evidence

Every candidate-model pull request must attach:
- model card and provenance record;
- license matrix for code, weights, and datasets;
- checkpoint SHA-256 and conversion reproducibility log;
- dataset composition, rights statement, annotation guide, and split manifest;
- evaluation report with per-class metrics and confidence intervals;
- Android physical-device benchmark report;
- automated offline/network-boundary test report;
- privacy regression test results;
- explicit list of supported and unsupported incident types.

## Current status

**BLOCKED — no specialized referee-decision model has been admitted or validated.**

The existing generic COCO detector remains observation-only. A successful build, model-load smoke test, or synthetic-bitmap inference test is not evidence of football-domain accuracy.
