import fs from 'node:fs';
import assert from 'node:assert/strict';

const nativePath = 'modules/nova-ref-media/src/main/java/expo/modules/novarefmedia/NovaRefMediaModule.kt';
const source = fs.readFileSync(nativePath, 'utf8');
const nrv2Path = 'modules/nova-ref-media/src/main/java/expo/modules/novarefmedia/Nrv2ChunkedFile.kt';
const nrv2 = fs.readFileSync(nrv2Path, 'utf8');
const nrv2Tests = fs.readFileSync('modules/nova-ref-media/src/test/java/expo/modules/novarefmedia/Nrv2ChunkedFileTest.kt', 'utf8');
const media3Source = fs.readFileSync('modules/nova-ref-media/src/main/java/expo/modules/novarefmedia/Nrv2Media3DataSource.kt', 'utf8');
const nativePlayer = fs.readFileSync('modules/nova-ref-media/src/main/java/expo/modules/novarefmedia/NovaRefEncryptedVideoView.kt', 'utf8');
const playerComponent = fs.readFileSync('components/EvidenceVideoPlayer.tsx', 'utf8');
const config = JSON.parse(fs.readFileSync('modules/nova-ref-media/expo-module.config.json', 'utf8'));
const bridge = fs.readFileSync('src/native/local-media-vault.ts', 'utf8');
const caseScreen = fs.readFileSync('app/(tabs)/case.tsx', 'utf8');
assert.ok(caseScreen.includes("localMediaVault.listAssets(draft.caseId)"), 'Case screen must restore persisted local vault assets after restart.');
assert.ok(caseScreen.includes('localMediaVault.verifyAsset(asset.id)'), 'Restored local evidence must pass integrity verification.');

assert.deepEqual(config.platforms, ['android']);
assert.ok(config.android.modules.includes('expo.modules.novarefmedia.NovaRefMediaModule'));
for (const token of ['AndroidKeyStore', 'AES/GCM/NoPadding', 'setKeySize(256)',
  'CipherOutputStream', 'MessageDigest.getInstance("SHA-256")', 'context().filesDir',
  'writeManifestAtomically', 'MAX_ASSET_BYTES', 'deleteAsset', 'verifyAsset', 'GCMParameterSpec', 'cipher.update(buffer, 0, count)', 'cipher.doFinal(plain, 0, used)', 'Authenticates the GCM tag']) {
  assert.ok(source.includes(token), 'Native vault missing safeguard: ' + token);
}
for (const token of ['sourceUri', 'requireNativeModule', 'importVideo', 'listAssets', 'deleteAsset', 'verifyAsset']) {
  assert.ok(bridge.includes(token), 'Typed bridge missing: ' + token);
}
assert.ok(caseScreen.includes('localMediaVault.verifyAsset(saved.id)'), 'Case intake must verify imported evidence before saving.');
for (const token of ['AES/GCM/NoPadding', 'cipher.init(Cipher.ENCRYPT_MODE, key)', 'cipher.iv', 'cipher.doFinal(encrypted)', 'readHeader', 'decryptChunk', 'GCMParameterSpec', 'MessageDigest.isEqual']) {
  assert.ok(nrv2.includes(token), 'NRV v2 must provide authenticated chunk operation: ' + token);
}
for (const token of ['roundTripsMultipleChunksAndSupportsRandomAccess', 'tamperedChunkIsNeverReturnedAsPlaintext', 'rejectsTruncatedAndInvalidContainer', 'rejectsWrongAssetIdentity']) {
  assert.ok(nrv2Tests.includes(token), 'NRV v2 test missing: ' + token);
}
assert.ok(source.includes('formatVersion\", 1) == 2'), 'Vault must verify version 2 assets.');
assert.ok(source.includes('$assetId.nrv2'), 'Vault must safely handle version 2 filenames.');
assert.ok(nativePlayer.includes('Nrv2Media3DataSource'), 'Native player must use authenticated Media3 DataSource.');
assert.ok(source.includes('NovaRefEncryptedVideoView::class'), 'Native module must register encrypted playback view.');
for (const token of ['Nrv2ChunkedFile.decryptChunk', 'cachedChunk', 'cachedChunk?.fill(0)', 'RESULT_END_OF_INPUT']) {
  assert.ok(media3Source.includes(token), 'Media3 source must authenticate and bound its memory cache: ' + token);
}
for (const token of ['Nrv2KeyProvider.resolveAsset', 'Nrv2Media3DataSource', 'ProgressiveMediaSource.Factory', 'releasePlayer']) {
  assert.ok(nativePlayer.includes(token), 'Native player missing encrypted vault integration: ' + token);
}
assert.ok(playerComponent.includes('NovaRefEncryptedVideoView'), 'React component must use the native encrypted view.');
assert.ok(playerComponent.includes('useVideoPlayer(uri'), 'Picker preview must remain a separate pre-import preview.');
assert.ok(!source.includes('Log.'), 'Evidence data must not be logged.');
assert.ok(!source.includes('http://') && !source.includes('https://'), 'Vault must not contain network endpoints.');
console.log('NOVA REF Android local vault static safeguards: PASS');
