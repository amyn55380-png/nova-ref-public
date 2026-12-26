# NOVA REF — Local Evaluation Protocol

## Objective

Establish a reproducible, match-disjoint evaluation process before any model can move from generic observations to incident-specific review support. This protocol does not authorize verdicts and does not contain or request any real match video.

## Dataset admission

1. Every source must have documented rights for the exact intended use: local evaluation, training, derivative labels, and (if applicable) redistribution.
2. Unknown or research-only rights are not eligible for product training or bundled evaluation fixtures.
3. User-uploaded match videos are never collected into a central dataset. Any optional local evaluation on a user's own device remains local and is not uploaded.
4. Synthetic fixtures may validate software behavior and abstention paths only. They cannot establish football-domain accuracy.
5. Split by match or source recording, not adjacent frames. No match, camera sequence, or near-duplicate clip may cross TRAIN/VALIDATION/TEST.
6. Keep an immutable manifest, source hash, annotation protocol version, label-set version, and adjudication status for each case.

## Incident annotation

Each case should be independently reviewed by at least two qualified annotators; disagreements require documented adjudication. Preserve:
- incident category and subcategory;
- relevant time interval and uncertainty interval;
- visible evidence and occlusion/blur/camera-cut flags;
- whether the relevant moment is actually observable;
- law edition and exact IFAB law/section when applicable;
- alternative interpretations and reasons;
- an abstain label where evidence is insufficient or ambiguous.

Do not infer identities, shirt numbers, or player roles when they are not visually established.

## Metrics

Report per incident class and per camera/quality stratum:
- precision, recall, F1 and confusion matrix;
- false-positive and false-negative examples;
- calibration error and reliability plot;
- coverage versus selective risk (performance only on cases where the system does not abstain);
- confidence intervals and sample counts;
- failure/abstention reason distribution;
- latency, peak memory, model size, battery and thermal measurements on named physical Android devices.

Do not publish one aggregate score without class-level results. Do not set thresholds after inspecting the held-out test set.

## Staged acceptance

A. Runtime correctness: model loads, tensor contract matches, outputs are deterministic within documented tolerance, offline operation proven.

B. Perception baseline: detection/tracking/pitch keypoints measured against the admitted, rights-cleared dataset.

C. Temporal event recognition: incident-specific event model evaluated separately; detections alone cannot satisfy this stage.

D. Evidence sufficiency: calibrated abstention and uncertainty tested, including occlusion and ambiguous examples.

E. Law mapping: law references are versioned and sourced from IFAB; perception output is not itself a legal interpretation.

F. Release: independent review, physical-device report, privacy/network test, reproducible artifact hashes, and explicit supported/unsupported incident matrix.

## Current state

No rights-cleared football dataset, adjudicated labels, or validated incident-specific model is admitted in this repository. The current generic COCO detector remains observation-only. No accuracy claim or referee verdict is permitted.
