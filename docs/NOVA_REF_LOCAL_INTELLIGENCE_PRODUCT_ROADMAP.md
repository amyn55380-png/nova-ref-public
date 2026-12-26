# NOVA REF — Local Intelligence Product Roadmap

Status date: 2026-12-26
Target branch: `feat/nova-ref-local-intelligence-roadmap`
Baseline: `442c7c71f15add2fe1c75fdaa50f881a5e31b336`

## Non-negotiable product constraints

- Match videos, extracted frames, derived evidence, and analysis remain on the user's device. No remote inference, upload, telemetry payload containing media, or cloud fallback.
- Free-first: no paid model endpoint, API billing, or mandatory subscription.
- Preserve package ID `com.novaref.app`, existing Android signing identity, and local user data during upgrades.
- Never represent generic object detections as a foul, handball, offside, penalty, DOGSO, or goal decision.
- Abstain when evidence, calibration, model validation, or applicable law text is missing.

## Product experience: high-value additions

### P0 — Make the current workflow understandable and reliable
1. **One-tap local case scan**: a single primary action that validates the source hash, confirms frame availability, checks the on-device model, runs the available observation pipeline, and saves a truthful result.
2. **Live stage and recovery panel**: explicit states for waiting, integrity check, frame extraction, model loading, inference, tracking, saving, completed, insufficient evidence, and failure. Every failure includes a human-readable cause and a retry action where safe.
3. **Evidence timeline**: show sampled frame timestamps, preview thumbnails, confidence, source hash, and whether timestamps are actual or estimated. Clearly label unsampled intervals.
4. **Review navigator**: jump between evidence frames, compare adjacent samples, and mark a moment for human review without claiming the mark is an automatically detected incident.
5. **Honest capability card**: separate "generic player/ball observation" from "incident recognition" and "law-based referee review". Show which layers are installed, validated, and currently unavailable.
6. **Local case history**: persist processing status, model/version identifiers, evidence integrity, failure reasons, and report generation state without duplicating cases.
7. **Bilingual accessible UI**: Arabic RTL and English LTR, readable contrast, large touch targets, clear progress, and short explanations for every technical status.

### P1 — Improve football-specific perception (still observation-only)
1. Evaluate a compact player/referee/ball detector trained only on rights-cleared data.
2. Add stable multi-object tracking with track confidence and explicit identity uncertainty; never infer names or shirt numbers.
3. Evaluate pitch-line/keypoint detection and camera calibration as separate components.
4. Add camera-cut and replay-shot detection so unrelated broadcast views are not stitched into one false trajectory.
5. Add occlusion, blur, low-resolution, and timestamp-quality diagnostics.
6. Benchmark latency, peak memory, thermal throttling, battery use, and model size on physical Android devices.

### P2 — Incident-specific temporal evidence (no verdict yet)
Build and validate separate temporal models for each incident family rather than one vague "AI referee" classifier:
- contact/challenge and possible foul;
- handball context;
- goal-line / ball-out evidence;
- possible offside sequence and ball-contact moment;
- penalty-area incident;
- possible violent conduct / serious foul play;
- DOGSO-related context.

Each output must be a review candidate with a time interval, supporting frames, uncertainty, alternative explanations, and missing evidence. It must not be a legal verdict.

### P3 — Law-aware human review
1. Versioned IFAB law library using verified official IFAB text only.
2. Incident-specific checklist that maps observed facts to relevant law elements without assuming the facts are true.
3. Side-by-side supporting and counter-evidence.
4. Reviewer notes and a transparent audit trail.
5. Bilingual PDF report with evidence hashes, source timestamps, model versions, law edition, limitations, and explicit "human review required" status.

## Model and data admission gates

A candidate model cannot ship until all are true:
- Exact code, checkpoint, preprocessing, postprocessing, and dependency licenses are reviewed.
- Training/evaluation dataset rights cover the intended use; research-only or NDA-gated footage is not silently treated as product data.
- Model file hash, source URL, version, license notices, and reproducible export are recorded.
- Export to an Android-compatible offline runtime succeeds; no runtime network dependency exists.
- Evaluation uses match-disjoint train/validation/test splits and independently adjudicated labels.
- Metrics are reported per incident class, camera/quality stratum, and abstention category, including false positives and false negatives.
- Physical Android tests cover memory, latency, battery, heat, and offline operation.
- A failed or uncertain case abstains; no threshold is tuned on the held-out test set.

## Candidate research notes

- RF-DETR Nano/Small/Medium/Large may be evaluated as generic detector baselines under their documented Apache-2.0 terms. This does not establish football-domain performance or incident recognition.
- RF-DETR Android export paths (TFLite/LiteRT) are a technical route to test, not proof that a particular checkpoint is fast or accurate on target phones.
- SoccerNet contains useful research tasks such as tracking, calibration, and ball-action spotting, but each exact dataset's access conditions and rights must be reviewed before any product training or redistribution.
- Do not bundle AGPL model weights or use gated/research-only broadcast footage as product training data without an explicit rights review.

## Release acceptance matrix

| Layer | Current status | Release condition |
|---|---|---|
| Local evidence storage and SHA-256 | Implemented in current branch | Physical-device integrity and upgrade regression |
| Generic COCO object detection | Observation-only | Per-device runtime and detection benchmark |
| Football-specific player/ball/referee perception | Not admitted | Rights-cleared dataset + match-disjoint benchmark |
| Temporal incident recognition | Not admitted | Per-incident model + independent adjudication |
| Offside geometry | Blocked unless calibrated | Camera/pitch calibration, ball-contact time, opponent context, body-part visibility, quantified uncertainty |
| IFAB law mapping | Human-review preparation only | Verified official edition and section references |
| Automated referee verdict | Disabled | Remains disabled unless a separately governed, independently validated program explicitly authorizes it; default product behavior is human review and abstention |

## Immediate engineering sequence

1. Verify the on-device model availability and actual pipeline state on the user's installed 2.0.2 build.
2. Fix any startup, loading, or retry defect without clearing local app data.
3. Add robust per-case processing state and recovery semantics.
4. Improve evidence timeline and human review navigation.
5. Establish the rights-cleared football dataset and annotation plan before training or adopting a specialist checkpoint.
6. Integrate only the smallest specialist model that passes offline Android runtime and independent evaluation.
7. Run quality, privacy, Android release-signature, and in-place-upgrade checks before publishing an update.

## Explicit non-claims

This roadmap does not claim that a specialist referee model, automatic incident detection, or professional decision accuracy is currently available. Synthetic tests prove software contracts only. The current generic detector remains observation-only.
