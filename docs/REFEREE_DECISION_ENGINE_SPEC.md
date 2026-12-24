# NOVA REF — Referee Decision Engine Specification

Status: architecture and evidence-gating foundation only. This document is not a claim that an automatic referee-decision model is implemented or validated.

## Product boundary

The application must analyze user-selected football video locally on the device. Source media, extracted frames, audio, player/ball tracks, model embeddings, and derived evidence must not be transmitted to Supabase, Gemini, or any other network service. The free implementation must not depend on paid inference APIs, billing, or an unlimited-compute promise.

The current production model is a generic COCO object detector. It is not qualified to classify football events or issue refereeing decisions. The new decisionEvidenceGate module evaluates evidence readiness only and always returns verdictPermitted=false.

## Incident taxonomy

The system data model must support separate workflows for:

- Offside and offside-position involvement.
- Direct/indirect free-kick offences, challenges, holding, pushing, tripping, careless/reckless/excessive-force assessments.
- Handball.
- Penalty-area incidents and penalty/no-penalty review.
- Goal/no-goal, ball crossing the goal line, interference, and attacking-phase offences.
- Violent conduct and serious foul play.
- DOGSO and SPA assessments.
- Ball in/out of play, touchline, goal line, corner, and goal kick.
- Advantage, restart errors, goalkeeper restrictions, and other law-specific incidents.

A category is a routing label, not a model prediction. Every category needs its own annotated training/validation corpus, model card, confidence calibration, error analysis, and abstention threshold before automated inference can be considered.

## Required processing stages

1. Intake and provenance: preserve original file bytes, media metadata, source hash, codec, dimensions, frame rate, variable-frame-rate metadata, and duration. Keep all artifacts app-private.
2. Full-clip decode: decode the complete clip locally with bounded memory, adaptive sampling, exact presentation timestamps, cancellation, resumability, thermal/battery safeguards, and explicit storage limits. Six sampled frames are not a full-video review.
3. Video quality assessment: detect blur, compression, low resolution, occlusion, camera shake, cuts, missing frames, and uncertain timestamps. These checks must be visible and feed abstention.
4. Football perception: independently validated player, ball, field-line, goal, and goalkeeper detection. Generic person and sports ball labels are not sufficient for player identity, possession, contact, or offside.
5. Temporal tracking: track continuity, ball trajectory, camera motion, occlusion, player association, and uncertainty. Do not infer real-world identity, team, shirt number, or role without evidence.
6. Event proposal: generate candidate events with source time ranges and supporting frames. Candidates must be distinguished from confirmed facts.
7. Incident-specific reasoning: run only the validated model and law-specific checks applicable to the incident class. Unsupported incident types abstain.
8. Law mapping: map the match date to the correct IFAB edition; use only verified official theifab.com sources. Store edition, law, section, source URL, retrieval/verification date, and exact applicability. Do not fabricate legal text or cite unverified passages.
9. Counter-analysis: record plausible alternative interpretations and the evidence that would distinguish them. Do not suppress contradictory frames.
10. Decision review: separate machine observation, model interpretation, law mapping, and human review. Until a validated decision model and independent benchmark exist, the app must not issue a final automated referee verdict.
11. Local report and audit: persist source and frame hashes, model/runtime versions, timestamps, evidence references, uncertainty, limitations, law edition, reviewer actions, and status transitions. Export bilingual PDF from local data only.

## Offside-specific geometry gate

An offside assessment must not proceed unless all required elements are verified:

- Exact moment the ball is played/touched by a teammate, with source timestamp.
- Camera calibration and a defensible mapping to the playing surface.
- Relevant attacker body parts visible; arms are excluded from the offside-position comparison under the applicable Law.
- Ball position and the relevant second-last-opponent context established.
- Correct attacking direction and goal-line reference.
- Occlusion, perspective, camera motion, lens distortion, and frame timing accounted for.
- Measurement uncertainty quantified and within a prevalidated tolerance.
- Any applicable exception or involvement/interference assessment separately supported.

A single broadcast frame, an uncalibrated camera, a drawn line, or a generic object detector is not proof. If any required item is absent or uncertainty exceeds tolerance, return OFFSIDE_GEOMETRY_NOT_VERIFIABLE, list missing evidence, and do not draw a definitive line or issue onside/offside.

## Decision states

- EVIDENCE_INTEGRITY_FAILED: source or frame hash validation failed.
- INSUFFICIENT_EVIDENCE: the relevant event or required view/time information is not established.
- OFFSIDE_GEOMETRY_NOT_VERIFIABLE: the offside geometry gate is incomplete or uncertainty is too high.
- REFEREE_MODEL_NOT_VALIDATED: no independently validated model for this incident type/runtime/device is available.
- REVIEW_READY: an evidence packet can be reviewed; this is not a verdict.
- SUPPORTED, NOT_SUPPORTED, and INCONCLUSIVE may only be added as decision outcomes after a specific model is validated and an audited decision protocol is approved. They are not emitted by the current evidence gate.

## Validation and release gates

No professional accuracy claim is allowed until the project has:

- Licensed footage and referee-reviewed ground truth, with permissions documented.
- Match-level train/validation/test separation to prevent leakage.
- Multiple competitions, camera angles, lighting conditions, broadcast formats, and incident severities.
- Per-incident precision, recall, confusion matrices, false-positive/false-negative review, localization error, tracking metrics, calibration curves, abstention coverage, and uncertainty analysis.
- Independent review by qualified refereeing experts.
- Physical Android benchmarks across supported devices: latency, memory, thermal behavior, battery, storage, offline operation, restart recovery, and long clips.
- Reproducible model artifacts, licenses, checksums, model cards, and regression tests.

The current local generic detector and emulator CI do not satisfy these gates.

## Current implementation delta

Implemented in this branch:
- Deterministic incident taxonomy for the major requested event families.
- Fail-closed source-integrity gate.
- Required evidence checks for timestamps, relevant moment, and unobstructed view.
- Offside-specific geometry/calibration/uncertainty gate returning OFFSIDE_GEOMETRY_NOT_VERIFIABLE.
- Explicit REFEREE_MODEL_NOT_VALIDATED state when an incident-specific validated model is absent.
- Contract that no result from this module can issue an automated verdict.
- Node tests for the above safety and abstention behavior.

Not implemented by this change:
- Full-video decoding/tracking.
- Football-specific perception or event models.
- Calibrated offside lines or spatial measurements.
- IFAB legal interpretation engine.
- Professional decision accuracy, physical-device validation, or completed referee-decision reports.

## Public research datasets and licensing checks (reviewed 2026-12-25)

- SoccerNet maintains separate tasks for camera calibration, player tracking, re-identification, and ball-action spotting. Its repository describes the calibration and tracking resources as public, while some ball-action datasets are gated or NDA-gated. Access availability is not a redistribution or commercial-use license. Obtain and archive the specific dataset terms before any training or bundled use.
- The SoccerNet tracking challenge material includes full-game/clip tracking annotations, but challenge data access and usage rules must be followed. It is a research benchmark, not a ready-made offside decision model.
- TACDEC contains tackle-event clips and labels, but its stated terms restrict use to research and education; competition or commercial use requires prior written permission. It must not be assumed eligible for a production commercial app without that permission.
- SoccerNet's original action-spotting benchmark focuses on sparse events such as goals, cards, and substitutions; it does not provide the comprehensive referee adjudication labels needed for handball, DOGSO, penalty decisions, or offside legality.
- The official IFAB document index lists the 2026/27 Laws of the Game in Arabic and English. For a match played under that edition, retrieve the applicable official edition and record its exact law/version metadata; do not silently use a latest URL for historical matches.

References:
- https://github.com/SoccerNet/SoccerNet
- https://github.com/SoccerNet/sn-tracking
- https://github.com/SoccerNet/sn-calibration
- https://datasets.simula.no/tacdec/
- https://zenodo.org/records/10611979
- https://www.theifab.com/documents/?language=en
- https://theifab.com/laws/latest/offside/

No dataset listed above alone provides complete ground truth for all refereeing decisions. Dataset rights and the lack of comprehensive adjudicated labels are release blockers for a truthful professional-accuracy claim.

Implementation note: the offside missing-geometry labels are normalized to the same explicit evidence descriptions used by the regression tests; the follow-up CI run must verify the corrected branch head.
