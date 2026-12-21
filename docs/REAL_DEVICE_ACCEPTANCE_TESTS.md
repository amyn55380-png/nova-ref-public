# NOVA REF — Real-device acceptance test matrix

This document distinguishes automated source checks from tests that require a real authenticated account, a non-sensitive user-owned video, and a physical device. Never use synthetic analysis output as a substitute for a real provider response.

## Automated checks (GitHub Actions)
- [ ] Expo dependency compatibility check.
- [ ] Expo Doctor.
- [ ] TypeScript type check.
- [ ] Analysis-flow guardrail test: case/evidence persistence precedes provider invocation; no preflight probe can discard the case; provider consent remains required; citations are whitelisted against the verified source snapshot; unlicensed sources are excluded; AI-only confidence is capped.
- [ ] Deno type check for the Edge Function.

## Authenticated backend tests
Use a non-sensitive, user-owned clip and an account that satisfies the app's explicit age, professional-use and external-AI consent requirements.

| Test | Input | Required evidence of pass |
|---|---|---|
| Short clip | 8–15 seconds, MP4, within the 50 MB combined limit | Case row, private Storage object, evidence row, SHA-256, analysis run, provider response, saved case_analyses and case_reports row |
| Medium clip | 30–60 seconds, MP4 | Same as above; no fabricated timestamps; status reaches succeeded or a specific failure is saved |
| Longer clip | 60–90 seconds, MP4 | No false success; worker/runtime limits reported precisely; resumable retry from the saved case |
| Static image | JPEG/PNG/WebP | Image-only result clearly marked; never described as video analysis |
| Unsupported file | Unsupported container or MIME mismatch | Rejected before analysis with a useful error; no phantom evidence row |
| Provider unavailable/quota exhausted | Provider's actual quota/error response | Case and uploaded evidence remain saved; run is marked failed or retryable; user sees provider status and request ID; no fabricated report |
| Source unavailable/unlicensed | No permitted verified passage | editorial_preliminary, low confidence, no verified legal citations; metadata-only IFAB links shown separately |
| Cross-user isolation | Two independent accounts | Account B cannot list, read, sign, update, or delete Account A's case/evidence/report |

## Report verification
- [ ] Report screen loads the latest persisted analysis for the selected case.
- [ ] PDF opens on-device and contains Arabic and English, report ID, evidence index, actual observations, missing evidence, uncertainty, source edition, and confidence calibration.
- [ ] IFAB links open the official IFAB catalogue/document; metadata-only links are explicitly not presented as licensed passage citations.
- [ ] PDF contains no invented timestamps, coordinates, offside lines, measurements, or official VAR communications.
- [ ] Exported PDF can be shared and opened by another PDF viewer.

## Android physical-device test
- [ ] Install the actual signed APK on the target Android phone (an AAB is not directly installable).
- [ ] Confirm first launch, login, media permission, file selection, upload progress, app background/foreground, analysis polling, case history, report preview, and PDF sharing.
- [ ] Test a network interruption and retry without duplicate evidence or duplicate active analysis.
- [ ] Confirm app remains usable when Gemini is unavailable and that the saved case can be retried later.
- [ ] Record device model, Android version, APK SHA-256, build commit, and test outcome.

## iOS physical-device test
iOS is a separate release and test target. Android success does not establish iOS readiness.
- [ ] Build an iOS development/preview artifact using an eligible Apple signing setup.
- [ ] Install on a physical iPhone through an allowed Apple distribution path.
- [ ] Repeat media permission, video selection, upload, background/foreground, analysis, report, PDF share, and failure/retry tests.
- [ ] Record iPhone model, iOS version, build commit, and test outcome.

## Release gate
A release is not marked READY until the latest automated checks pass, backend integration tests pass, an installable signed Android APK is verified on a real phone, PDF export is opened successfully, and iOS is separately tested or explicitly marked NOT TESTED. No test may be marked passed without recorded evidence.