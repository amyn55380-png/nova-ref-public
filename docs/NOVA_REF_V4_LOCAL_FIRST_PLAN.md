# NOVA REF V4 — Local-first engineering plan

## Non-negotiable privacy boundary

The selected match video, extracted frames, crops, detections, tracks, measurements, annotations, and reports derived from that evidence remain on the device. Do not send them to Supabase, Gemini, analytics, crash-reporting attachments, remote logs, or any third-party service. Account identity/session data is a separate concern and must never be used as a route for evidence synchronization. The app must work for evidence review in airplane mode after installation.

## Current verified baseline

- Android encrypted media vault exists in `modules/nova-ref-media`: AES-256-GCM, Android Keystore-backed key handling, app-private files, SHA-256 verification, and chunked authenticated playback.
- The React Native bridge exposes import, list, delete, verify, and vault status operations.
- Static safeguards exist in `scripts/verify-local-vault.mjs`.
- The vault is Android-only. iOS support is not implemented.
- The native Android module now provides a multi-case append-only event ledger authenticated with HMAC-SHA256 using a non-exportable Android Keystore key. Events are hash-linked, writes are serialized and atomically replaced, reads verify the chain, and case/evidence metadata is recorded locally.
- The home workspace lists only cases returned by a verified local ledger; case detail verifies the ledger and each encrypted asset before display.
- The ledger detects edits, reordering, and deletion within the current file. It does not provide a hardware monotonic counter and cannot prove resistance to restoring an older whole-file backup. Ledger metadata is app-private but is not separately encrypted.
- The app still does not contain a working local detector/tracker, event-time estimator, camera calibration pipeline, or evidence-linked analysis report generator. The multi-case ledger is an authenticated JSON event log, not yet a SQLite database with schema migrations.

## Required staged architecture

1. **Ingestion:** validate actual file type, codec, duration, size, timestamps, available storage, and source hash before import. Reject unsupported/corrupt files without partial case creation.
2. **Encrypted vault:** retain app-private authenticated encryption. Never silently regenerate a missing key for existing ciphertext. Surface an explicit recovery failure; clean partial imports only when their ownership is known.
3. **Frame extraction:** decode locally, preserve presentation timestamps, record decoder/version metadata, and retain source-to-frame provenance.
4. **Local vision:** select and benchmark an on-device runtime (TFLite, MediaPipe, or ONNX Runtime Mobile) against supported Android devices before claiming capability. No remote inference fallback.
5. **Detection and tracking:** independently track players and ball, preserve per-frame uncertainty and identity switches, and do not infer unseen body parts.
6. **Event timing:** identify the actual ball-play event from visual evidence; unresolved timing blocks offside analysis.
7. **Geometry:** estimate camera/field mapping and error bounds. No line or distance is reportable without valid calibration and visible reference geometry.
8. **Law mapping:** use versioned official IFAB source metadata and permitted excerpts only. Record edition, law identifier, source URL, retrieval date, and provenance; do not fabricate citations or reproduce protected text without permission.
9. **Evidence fusion:** every observation and measurement must link to source video hash, frame hashes, original timestamps, model/runtime versions, transformation parameters, and parent evidence IDs.
10. **Abstention gate:** use explicit per-incident prerequisites. A passing gate permits expert review only; it never issues an official decision. Missing or conflicting evidence returns a reasoned insufficient-evidence state.
11. **Local ledger:** current Android stage uses an app-private JSON event log with multiple cases, append-only HMAC-authenticated events, Keystore key protection, hash chaining, atomic file replacement, serialized writes, and fail-closed verification. Next hardening stage: migrate to SQLite transactions and schema migrations, add authenticated backup/rollback strategy, and add Android device tests.
12. **Reports:** generate bilingual reports only from persisted, verified evidence. Clearly separate observations, user context, assumptions, technical limits, law references, and review eligibility.

## Abstention gate v1

`src/analysis/abstention-gate.ts` is a deterministic guard, not an AI model. It requires source integrity, preserved timestamps, a verified event moment, sufficient relevant frames, player and ball tracking, adequate camera view, verified official law source, and resolved conflicts. Offside additionally requires verified field calibration and visible legally relevant body parts. Any missing requirement returns `INSUFFICIENT_EVIDENCE`. Even when all checks pass, `canIssueDecision` remains `false`.

The gate's booleans must be populated only by real validated pipeline outputs. UI defaults, user assumptions, mocked detections, or a model's unsupported confidence score must never satisfy them.

## Release gates

- Static regression checks for the Android ledger, bridge, local case workflow, and remote-path exclusions.
- Native unit/instrumentation tests for HMAC chain append/verify, tamper detection, key loss, concurrent writes, and interrupted atomic commits.
- Unit and property tests for every gate condition and offside-specific prerequisite.
- Android device tests for import, encrypted playback, seeking, app restart, low-storage failure, tamper detection, key-loss handling, and multi-case isolation.
- Airplane-mode tests and network instrumentation proving no evidence or derived evidence leaves the device.
- Real-video benchmark with documented device/model/version, precision/recall, tracking identity switches, event-time error, calibration error, thermal behavior, and memory use.
- PDF/report provenance tests proving every displayed claim maps to persisted evidence.
- Separate iOS vault/security implementation and tests before claiming iOS support.
- No production certification or professional-grade accuracy claim until all relevant release gates pass.
