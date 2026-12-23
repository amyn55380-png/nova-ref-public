import fs from 'node:fs';
import assert from 'node:assert/strict';

const clientEvidenceScreens = [
  'app/(tabs)/case.tsx',
  'app/case/[id].tsx',
  'app/(tabs)/report.tsx',
  'app/(tabs)/truth-room.tsx',
];
const forbiddenClientPatterns = [
  /supabase\.storage/,
  /functions\.invoke\s*\(/,
  /createSignedUrl\s*\(/,
  /case-evidence/,
  /case_analyses/,
  /case_evidence/,
  /analysis_runs/,
  /fetch\s*\(\s*asset\.uri/,
  /generativelanguage\.googleapis\.com/,
  /gemini/i,
];

for (const path of clientEvidenceScreens) {
  const source = fs.readFileSync(path, 'utf8');
  for (const pattern of forbiddenClientPatterns) {
    assert.equal(pattern.test(source), false,
      `Local-only evidence screen ${path} contains a forbidden remote evidence path: ${pattern}`);
  }
}

const intake = fs.readFileSync('app/(tabs)/case.tsx', 'utf8');
assert.ok(intake.includes("privacyMode:'local_only'"),
  'New case drafts must be explicitly marked local-only.');
assert.ok(intake.includes('لم يصدر حكم') || intake.includes('no decision was issued'),
  'The intake screen must disclose that no decision is issued while the local engine is pending.');
assert.ok(intake.includes('AsyncStorage.setItem'),
  'Case metadata draft must be stored locally.');

const details = fs.readFileSync('app/case/[id].tsx', 'utf8');
assert.ok(details.includes('localMediaVault.listLedgerEvents') && details.includes('localMediaVault.verifyLedger'),
  'Case details must read only the authenticated local evidence ledger.');
const reports = fs.readFileSync('app/(tabs)/report.tsx', 'utf8');
assert.ok(reports.includes('لم تُحذف البيانات القديمة') || reports.includes('Legacy data has not been deleted'),
  'Legacy cloud data must be disclosed as retained but inaccessible from the app.');

const geometry = fs.readFileSync('src/vision/geometry-gate.ts', 'utf8');
assert.ok(geometry.includes('evaluateOffsideGeometryEvidence'),
  'The geometry evidence gate must be present.');
assert.ok(geometry.includes("outcome: eligible ? 'eligible_for_review' : 'insufficient_evidence'"),
  'The geometry gate must fail closed when evidence is incomplete.');
assert.ok(geometry.includes('أدلة غير كافية للحسم') && geometry.includes('Insufficient evidence to conclude'),
  'The abstention result must be explicit in Arabic and English.');
assert.ok(geometry.includes('maxAllowedReprojectionErrorPx') && geometry.includes('standardUncertainty'),
  'Geometric outputs must carry validated error bounds and uncertainty.');
assert.ok(geometry.includes('validatedProfileId'),
  'Geometric conclusions must require a validated model/device profile.');


const nativeVaultPath = 'modules/nova-ref-media/src/main/java/expo/modules/novarefmedia/NovaRefMediaModule.kt';
const nativeVault = fs.readFileSync(nativeVaultPath, 'utf8');
const moduleConfig = JSON.parse(fs.readFileSync('modules/nova-ref-media/expo-module.config.json', 'utf8'));
const modulePackage = JSON.parse(fs.readFileSync('modules/nova-ref-media/package.json', 'utf8'));
assert.ok(modulePackage.name === 'nova-ref-media', 'Local Expo module package must be named.');
assert.ok(moduleConfig.android.modules.includes('expo.modules.novarefmedia.NovaRefMediaModule'),
  'Android local module must be registered for Expo autolinking.');
for (const token of ['AndroidKeyStore', 'AES/GCM/NoPadding', 'setKeySize(256)',
  'CipherOutputStream', 'MessageDigest.getInstance("SHA-256")', 'context().filesDir',
  'writeManifestAtomically', 'MAX_ASSET_BYTES', 'deleteAsset']) {
  assert.ok(nativeVault.includes(token), 'Encrypted Android vault missing safeguard: ' + token);
}
assert.ok(!nativeVault.includes('Log.'), 'Evidence data must not be logged by the native vault.');
assert.ok(!nativeVault.includes('http://') && !nativeVault.includes('https://'),
  'Native evidence vault must not contain network endpoints.');

console.log('NOVA REF local-only privacy, geometry, and Android vault guardrails: PASS');
