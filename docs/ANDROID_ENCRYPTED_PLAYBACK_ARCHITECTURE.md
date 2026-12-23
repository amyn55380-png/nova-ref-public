# NOVA REF encrypted playback architecture (Android)

Status: implementation exists on `feature/android-local-evidence-vault`; it is not yet release-verified. The presence of Kotlin source and unit tests is not proof that the native module compiles in the Expo app or that playback works on a physical phone.

## Implemented on this branch

- Expo native module: `modules/nova-ref-media`, registered as `NovaRefMedia`.
- Android app-private vault under `filesDir/nova-ref-evidence-v1`.
- NRV v2 chunked container: a fixed header followed by independently authenticated records. Each record contains a 12-byte AES-GCM nonce, ciphertext, and 16-byte authentication tag.
- 1 MiB default chunk size, configurable within the parser's bounded 64 KiB–4 MiB range; asset import is capped at 2 GiB.
- A distinct AES-256 key alias in Android Keystore for v2.
- SHA-256 and plaintext byte count stored in the app-private manifest and checked by full-asset verification.
- Media3 `DataSource` reads the required chunk, calls GCM `doFinal()`, and copies bytes to Media3 only after that chunk authenticates. It holds at most one decrypted chunk in its own cache and wipes that cache on replacement/close.
- Expo native video view connects Media3 playback to the React Native evidence player.
- Existing v1 verification code and its separate key alias remain in the module; no automatic v1 deletion or migration is implemented.
- Case intake on this branch imports selected Android videos into the native vault and verifies the imported asset before saving its local case draft.

## NRV v2 format and integrity boundary

The current header contains magic, format version, chunk size, plaintext byte count, and chunk count. The parser validates supported bounds and requires the physical file length to match the declared layout before reads.

Each chunk's GCM additional authenticated data binds the format version, asset UUID, chunk index, plaintext length, and chunk size. The Keystore-generated nonce is stored with that chunk. A chunk is not returned to Media3 until its authentication tag verifies.

The manifest also records SHA-256 and plaintext size. `verifyAsset` decrypts and verifies every chunk and compares the reconstructed digest and size with the manifest. Playback authenticates each requested chunk, but it does not perform a full-file SHA-256 pass before every playback session. The manifest is app-private metadata, not a separately signed object. Do not describe the manifest/header as cryptographically signed.

No plaintext temporary media file is intended or used by the vault/player path. Decrypted bytes necessarily exist transiently in process memory and decoder/GPU memory during playback; application-level zeroization cannot guarantee erasure of every runtime copy.

## Current test coverage in source

The checked-in JVM unit tests cover a multi-chunk round trip, individual chunk decryption, full-file verification, a tampered GCM record, truncated header rejection, and wrong asset identity. Static guardrails check that the native view, DataSource and player are wired together.

These tests do not yet establish all of the following:
- Media3 random-seek behavior across chunk boundaries on an actual device.
- Pause/resume, audio/video synchronization, duration reporting, lifecycle recovery, or decoder compatibility across supported Android versions.
- v1-to-v2 migration (not implemented).
- Instrumentation coverage of the native module and player.
- Runtime proof that no plaintext cache/file is produced by any library path.
- Runtime network capture proving no media bytes or derived frames leave the device.

## Remaining engineering work before release

1. Compile the Expo app with the native module through the actual Android workflow and inspect the complete Gradle logs.
2. Add direct `Nrv2Media3DataSource` tests for arbitrary offsets, boundary-spanning reads, backward/forward seeks, EOF, close/reopen, and corrupted chunks. Assert that failed authentication leaves the caller's output buffer unchanged.
3. Add instrumentation tests for import, process restart, list, verify, playback, seek, pause/resume, audio, and lifecycle teardown.
4. Test on a physical Android phone. Inspect app-private storage for plaintext artifacts and capture network traffic while importing, listing, verifying, and playing evidence.
5. Add explicit size, free-space, interrupted-import, and manifest-corruption recovery tests. Keep existing files intact on every failed import.
6. Benchmark peak memory, seek latency, heat, battery use, and large-file playback.
7. Design and test a non-destructive v1-to-v2 migration separately before exposing it to users. Never delete v1 data automatically.
8. Keep iOS explicitly unsupported until an equivalent local encrypted vault and playback implementation is built and tested.

## Security and product limitations

Android Keystore protects key material at rest but does not make the app immune to a compromised/rooted device, runtime instrumentation, screen recording, or capture of rendered frames. Decrypted frames necessarily exist in decoder/GPU memory during playback.

NOVA REF is an evidence-analysis aid, not an official VAR system or a substitute for certified match-official procedures. The vault and playback implementation do not themselves constitute an AI vision engine or a referee decision.
