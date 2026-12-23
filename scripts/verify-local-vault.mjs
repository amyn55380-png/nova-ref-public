import fs from 'node:fs';
import assert from 'node:assert/strict';

const nativePath = 'modules/nova-ref-media/src/main/java/expo/modules/novarefmedia/NovaRefMediaModule.kt';
const source = fs.readFileSync(nativePath, 'utf8');
const config = JSON.parse(fs.readFileSync('modules/nova-ref-media/expo-module.config.json', 'utf8'));
const bridge = fs.readFileSync('src/native/local-media-vault.ts', 'utf8');
const caseScreen = fs.readFileSync('app/(tabs)/case.tsx', 'utf8');
assert.ok(caseScreen.includes("localMediaVault.listAssets(draft.caseId)"), 'Case screen must restore persisted local vault assets after restart.');
assert.ok(caseScreen.includes('localMediaVault.verifyAsset(asset.id)'), 'Restored local evidence must pass integrity verification.');

assert.deepEqual(config.platforms, ['android']);
assert.ok(config.android.modules.includes('expo.modules.novarefmedia.NovaRefMediaModule'));
for (const token of ['AndroidKeyStore', 'AES/GCM/NoPadding', 'setKeySize(256)',
  'CipherOutputStream', 'MessageDigest.getInstance("SHA-256")', 'context().filesDir',
  'writeManifestAtomically', 'MAX_ASSET_BYTES', 'deleteAsset', 'verifyAsset', 'GCMParameterSpec', 'cipher.update(buffer, 0, count)', 'cipher.doFinal()', 'Authenticates the GCM tag']) {
  assert.ok(source.includes(token), 'Native vault missing safeguard: ' + token);
}
for (const token of ['sourceUri', 'requireNativeModule', 'importVideo', 'listAssets', 'deleteAsset', 'verifyAsset']) {
  assert.ok(bridge.includes(token), 'Typed bridge missing: ' + token);
}
assert.ok(caseScreen.includes('localMediaVault.verifyAsset(saved.id)'), 'Case intake must verify imported evidence before saving.');
assert.ok(!source.includes('Log.'), 'Evidence data must not be logged.');
assert.ok(!source.includes('http://') && !source.includes('https://'), 'Vault must not contain network endpoints.');
console.log('NOVA REF Android local vault static safeguards: PASS');
