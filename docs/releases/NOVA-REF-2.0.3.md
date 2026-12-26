# NOVA REF 2.0.3 — Release candidate

This release candidate is merged into `main`. Distribution is gated on the protected Android production workflow.

## Included
- Local-only video intake and on-device evidence archive.
- SHA-256 integrity verification for the source video and saved frames.
- Android generic COCO person/sports-ball detection and sampled evidence timeline.
- Incident-specific evidence-readiness gates and Arabic explanations.
- Local analysis snapshots and report/history support.
- Analysis Room evidence-integrity indicator: PENDING, CHECKING, VERIFIED, FAILED, driven by the actual local integrity check.
- Model admission, dataset-rights, privacy, validation, and abstention guardrails.

## Privacy and limitations
- Match videos, frames, and derived evidence remain on-device. No remote AI processing or evidence upload is introduced.
- The included detector is generic COCO object detection only, not a validated referee-decision model. It must not issue offside, foul, handball, penalty, or goal verdicts.
- Sampled-frame review can miss brief incidents. Professional accuracy and full-video temporal analysis are not claimed.

## Android release gates
- Application ID remains `com.novaref.app`.
- App version is `2.0.3`; the protected workflow allocates a monotonic Android versionCode.
- Distribution requires successful Release APK/AAB builds, signature verification with the original signing identity, and in-place upgrade testing without uninstalling the prior release.
- CI uses synthetic test media only; no user match footage or evidence is uploaded.
