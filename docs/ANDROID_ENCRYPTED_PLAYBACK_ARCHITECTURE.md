# NOVA REF encrypted playback architecture (Android)

Status: design baseline only. This document does not claim that encrypted playback is implemented.

## Current state (NRV v1)

The Android vault currently stores each imported video as one AES-256-GCM ciphertext file with a 12-byte nonce prefix and a single authentication tag at end-of-stream. `verifyAsset` authenticates the complete ciphertext and compares the decrypted SHA-256 and byte count with the manifest. This format is suitable for whole-file integrity verification, but it is not a safe random-access playback format.

The current `EvidenceVideoPlayer` uses `expo-video` with the picker URI before import. It does not play the encrypted vault asset. Do not describe this preview as encrypted-vault playback.

## Required NRV v2 container

NRV v2 must be versioned and self-describing. The parser must reject unknown versions, malformed lengths, duplicate chunk indexes, truncated headers, and out-of-range offsets before allocating large buffers.

- Preserve NRV v1 files and the existing v1 key. Never overwrite or delete a v1 asset during migration.
- Use a new, separately named Android Keystore AES-256 key alias for v2.
- Divide source bytes into fixed-size chunks (initial design target: 1 MiB; benchmark and tune before release).
- Encrypt each chunk independently with AES-256-GCM and a unique 96-bit nonce. Nonce uniqueness under a key is mandatory; do not derive a nonce by truncating an unconstrained counter or reuse a nonce after retries.
- Authenticate container version, asset UUID, chunk index, plaintext length, and total asset metadata as AAD. The parser must not trust manifest values until authenticated.
- Store a bounded index/table that maps plaintext byte ranges to ciphertext offsets and authenticated record lengths. Validate every offset and length against the physical file size.
- Authenticate each chunk fully with `doFinal()` before returning any plaintext bytes to the player. Never stream unauthenticated GCM update output to Media3.
- Zero temporary plaintext and key-material buffers as soon as practical. Document JVM/runtime copies that cannot be reliably zeroized.

## Playback adapter

Implement an Android Media3 custom `DataSource` behind the Expo native module. It must support open/read/close, length reporting, arbitrary byte-range seeks, cancellation, and deterministic error propagation. Each read must locate the required encrypted chunk, authenticate it in memory, and only then copy the requested plaintext range to Media3.

Do not use a plaintext temporary file, a plaintext cache, a network URL, a pipe that streams unauthenticated plaintext, or an Expo-video URI pointing at the original picker file. No fallback may bypass the vault.

Prefer Media3's native player integration via an Expo native view/module. Verify exact Media3 and Expo APIs against the versions pinned in the repository before implementation; do not invent method signatures or use floating dependency versions.

## Migration

Migration is explicit, local, and non-destructive:
1. Verify the complete NRV v1 GCM tag and source SHA-256.
2. Decrypt v1 only into bounded in-memory buffers and re-encrypt as NRV v2.
3. Verify all NRV v2 chunks and the reconstructed SHA-256.
4. Atomically add the v2 manifest entry and mark the v1 asset as retained/legacy.
5. Only offer v1 deletion as a separate user-authorized action after successful v2 verification. No automatic deletion.

If the process is interrupted, the v1 source remains intact and any incomplete v2 staging file is ignored or safely cleaned on next startup.

## Required automated tests

- v1 compatibility: valid, truncated, wrong-key, modified ciphertext, modified manifest.
- v2 round-trip across empty/short/exact-chunk/multi-chunk/large files.
- Per-chunk tampering, reordering, duplication, truncation, forged offsets/lengths, wrong asset ID, wrong AAD, wrong key.
- Random reads spanning chunk boundaries, backwards/forwards seeks, repeated seeks, end-of-file, cancellation.
- Verify that a corrupted chunk never returns plaintext bytes to the DataSource caller.
- Interrupted import/migration recovery and atomic manifest update.
- Android instrumentation tests on supported API levels and at least one physical Android device.

## Release gates

Do not mark encrypted playback complete until:
- CI compiles the native module and runs unit/instrumentation tests.
- Media3 playback, pause/resume, seek, duration, and audio/video sync work on a physical Android device.
- A tampered chunk produces a hard playback error and no unauthenticated plaintext is exposed.
- Storage inspection confirms no plaintext media file/cache is created.
- Network inspection confirms media bytes and derived frames are not transmitted.
- Existing NRV v1 assets remain readable and verifiable.
- Device memory, thermal, battery, and seek-latency measurements meet documented limits.

## Security and product limitations

Android Keystore protects key material at rest but does not make the app immune to a compromised/rooted device, runtime instrumentation, screen recording, or capture of rendered frames. Decrypted frames necessarily exist in decoder/GPU memory during playback. State these limits accurately. NOVA REF is an evidence-analysis aid, not an official VAR system or a substitute for certified match-official procedures.
