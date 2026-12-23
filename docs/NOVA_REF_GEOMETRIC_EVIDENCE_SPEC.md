# NOVA REF — Geometric Analysis & Evidence Extraction Specification

Status: required engineering specification; implementation and validation remain pending.

## Purpose

Create a reproducible geometric evidence layer from locally decoded match footage. It must describe what is measurable, in which coordinate system, with what uncertainty, and why a measurement is or is not fit for a legal assessment. Geometry is evidence, not a legal verdict.

## Required extraction record

For each source video:
- local media identifier (random local ID; never a remote URL);
- codec/container, coded and display dimensions, rotation, frame rate mode, nominal frame rate, presentation timestamps (PTS), duration, decode errors;
- frame index and exact PTS for every derived frame;
- image-quality metrics: blur, exposure, compression artifacts, occlusion, motion blur, effective object pixel size;
- camera-motion estimate and its confidence;
- detected field markings and landmark candidates, each with image-space coordinates, visibility, confidence and source frame;
- player/ball detections and track IDs, each with bounding box, keypoints where available, visibility and uncertainty;
- transform/calibration identifier and version;
- evidence provenance and local integrity hashes.

## Coordinate systems

Keep coordinate spaces explicit and never mix them:
1. Pixel coordinates: origin, axis direction, displayed-vs-coded frame mapping.
2. Normalized image coordinates: explicitly defined normalization convention.
3. Camera coordinates: only when camera model and calibration support them.
4. Field-plane coordinates: metric or normalized field coordinates only after a valid field-plane calibration.
5. Body landmark coordinates: image-space 2D unless genuine depth/multi-view evidence supports 3D.

Every point/vector/line carries its coordinate-space ID, frame/time reference, transform chain and uncertainty. No metric distances may be claimed from raw pixels.

## Camera and field calibration

- Detect reliable field markings and stable landmarks across multiple frames.
- Estimate lens distortion only when sufficient evidence and a suitable camera model exist; otherwise mark uncorrected distortion as a limitation.
- Estimate camera pose / field-plane homography only when the visible field geometry supports it.
- Use robust fitting and outlier rejection; retain inlier count, spatial distribution, residuals and conditioning.
- Validate using independent landmarks not used for fitting.
- Track camera motion; a transform calibrated for one view must not be reused after pan/zoom/cut unless revalidated.
- Detect cuts, zoom changes, rolling-shutter risk and strong perspective changes.
- Store reprojection error distribution and uncertainty, not only a single mean error.
- Reject calibration when landmarks are collinear, clustered, occluded, inconsistent, or insufficiently distributed.
- Do not extrapolate beyond the calibrated field region without an explicit uncertainty warning.

## Offside-specific geometry

A defensible offside assessment needs, at minimum:
- the exact instant the ball is played/touched by a teammate, with temporal uncertainty;
- the attacker and second-last opponent identities at that instant;
- the relevant playable body parts, with visibility and landmark uncertainty;
- ball and player positions in a common valid field coordinate system;
- the direction of play and relevant field reference;
- evidence that calibration remains valid at the event instant;
- a separate assessment of involvement in active play under the applicable edition of Law 11.

The app must distinguish offside position from an offside offence. It must not draw or publish a definitive offside line when calibration, event timing, identity or relevant body-part visibility fails the acceptance gate.

## Other incident geometry

- Fouls/penalties: preserve contact candidates, body-part visibility, relative motion and temporal sequence; geometry alone cannot establish careless/reckless/excessive-force judgments.
- Handball: identify arm/body landmarks and ball-contact candidates with uncertainty; do not infer intent or legal criteria from pose alone.
- Goal-line: use calibrated view and full ball/line visibility; a single oblique low-resolution view may be insufficient.
- Identity/restart: preserve continuity, field location and event sequence; do not infer identity when tracking is ambiguous.

## Evidence presentation

For each geometric conclusion show:
- original frame and timestamp;
- crop/zoom as a derivative linked to the original;
- detections, landmarks and tracks with visibility state;
- calibration reference and overlay;
- coordinate-system label and uncertainty/residual;
- alternative plausible measurements where uncertainty overlaps;
- reason for accepting, degrading or rejecting the measurement.

All overlays and crops are local derivatives and inherit the source media's privacy classification.

## Validation metrics

- Landmark detection: precision/recall and localization error.
- Calibration: independent reprojection error, stability over time, failure-detection rate.
- Tracking: HOTA / IDF1 and identity switches, with separate ball metrics.
- Event timing: absolute timing error distribution against frame-accurate expert labels.
- Offside geometry: signed positional error and false definitive-call rate under borderline/occluded cases.
- Uncertainty: coverage/calibration curves and error conditioned on visibility, angle, resolution and camera motion.
- Abstention: false definitive rate when evidence is insufficient; target must be specified before benchmark evaluation.
- Report results by camera angle, frame rate, resolution, lighting, occlusion and device class.

## Mandatory abstention conditions

Return "Evidence insufficient to determine" when any required element is unavailable or outside validated limits, including:
- event instant cannot be localized within the validated tolerance;
- relevant player identity is ambiguous;
- relevant body part is occluded or too small;
- camera/field calibration is invalid or residual exceeds the validated threshold;
- camera cut/motion invalidates calibration;
- the relevant line/ball position is not visible;
- evidence sources conflict beyond validated tolerance.

No fixed numeric acceptance thresholds are to be invented. Establish them using labeled validation data and independent review before enabling definitive outputs.
