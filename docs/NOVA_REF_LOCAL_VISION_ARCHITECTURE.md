# NOVA REF — Local Vision & Privacy Architecture

Status: engineering baseline / implementation plan (not a claim of completed functionality).

## Non-negotiable privacy boundary

All match media and all derivatives remain on the Android device:
- original video, audio, thumbnails, decoded frames, crops, optical-flow fields, masks, detections, tracks, pose landmarks, calibration data, geometric overlays, evidence bundles, and generated reports containing media-derived information.
- No upload, synchronization, telemetry attachment, crash-report attachment, remote inference, cloud backup, or external sharing is permitted for these artifacts.
- No Gemini, Supabase Storage, Edge Function, or other remote analysis endpoint may receive media or derivatives.
- Do not transmit media-derived text, coordinates, event descriptions, player identities, timestamps tied to evidence, or derived confidence values either.
- Any future export/share action must be an explicit user-initiated local OS share action, clearly distinguished from analysis; it must never happen automatically. Default: disabled.

Supabase may only remain for strictly non-media account/authentication or generic app configuration if separately justified. Case descriptions, incident metadata, analysis results and law-linked conclusions are also treated as sensitive case data and remain local by default. No cloud case persistence.

## Android architecture

Expo / React Native is the presentation layer. Video decoding, frame scheduling, computer vision, geometry, and local evidence persistence belong in an Android-native module (Kotlin, with C++ only where justified).

Proposed modules:
1. LocalMediaIntake: Android Photo Picker / SAF URI access, MIME/codec/duration/resolution validation, persisted URI permission where available, no copy to remote storage.
2. FrameDecoder: MediaExtractor + MediaCodec; preserve presentation timestamps (PTS), rotation, dimensions, variable-frame-rate information and decode errors.
3. FrameQuality: blur, exposure, compression, occlusion, motion blur, effective resolution and visibility scoring.
4. Detection: independently evaluated player, goalkeeper, referee and ball detectors. Ball detection has its own high-resolution/temporal path.
5. Tracking: multi-object tracking with identity continuity, uncertainty and explicit lost/reacquired states.
6. Pose: body landmarks and visibility/occlusion per landmark; never infer invisible body parts as observed facts.
7. Camera/Field Geometry: camera motion, lens distortion where estimable, field-line/landmark detection, calibration and coordinate transforms with residual/error estimates.
8. Event Timing: ball-contact / kick instant and event candidates with temporal uncertainty.
9. Incident Modules: separate rule-specific evidence evaluators (offside, handball, penalty/foul, violent conduct, goal/no-goal, identity and restart). No universal classifier.
10. IFAB Rules Engine: deterministic, edition-aware rule predicates using verified official references; separate observed facts from legal interpretation.
11. Evidence Ledger & Report: reproducible local artifacts, provenance, timestamps, model/version identifiers, confidence/uncertainty and reasons for abstention.
12. Privacy Guard: deny network access to all media and media-derived types; static source guard plus runtime network instrumentation tests.

## Pipeline contract

Every stage consumes typed, versioned inputs and emits:
- data and coordinate/time reference system;
- source frame/time references;
- model and preprocessing version;
- confidence and calibrated uncertainty (where calibration exists);
- visibility/occlusion and failure reasons;
- provenance and integrity hash calculated locally;
- explicit status: valid, degraded, unavailable, or failed.

A downstream stage must not silently convert degraded/unavailable inputs into a definitive result.

## Decision policy

Allowed user-facing outcomes:
- Supported by available evidence (with scope and limitations);
- Evidence insufficient to determine;
- Inconclusive / conflicting evidence;
- Not assessable from this footage.

A definitive legal conclusion is blocked when required evidence, temporal precision, geometry, calibration or visibility thresholds are not met. Confidence must be calibrated against held-out labeled data; do not invent percentages or use model raw scores as probabilities.

## Engineering gates

Gate 0 — privacy: remove client upload/invoke paths and remote worker paths from the product workflow; add static and runtime guards; prove zero media egress under tests.
Gate 1 — local media: decode selected video and preserve timestamps/orientation accurately on supported Android devices.
Gate 2 — baseline CV: evaluate separate player/ball detection and tracking on representative labeled football footage.
Gate 3 — geometry: validate calibration and coordinate uncertainty on controlled and match footage.
Gate 4 — incident-specific evaluation: each incident type has a labeled benchmark, independent metrics, failure analysis and abstention tests.
Gate 5 — legal traceability: every legal proposition is edition-specific and traceable to permitted official material.
Gate 6 — release: performance, thermal, battery, storage, privacy, upgrade and device-compatibility checks pass.

## Constraints and honesty

This architecture is not itself a working VAR engine. Professional-level accuracy cannot be asserted without suitable synchronized multi-angle footage, camera calibration, representative labeled datasets, independent expert adjudication and published test results. A single uncalibrated phone video may be fundamentally insufficient for some decisions. The app must say so.
