import fs from 'node:fs';
import assert from 'node:assert/strict';

const nativePath='modules/nova-ref-media/src/main/java/expo/modules/novarefmedia/NovaRefMediaModule.kt';
const native=fs.readFileSync(nativePath,'utf8');
const bridge=fs.readFileSync('src/native/local-media-vault.ts','utf8');
const intake=fs.readFileSync('app/(tabs)/case.tsx','utf8');
const home=fs.readFileSync('app/(tabs)/index.tsx','utf8');
const details=fs.readFileSync('app/case/[id].tsx','utf8');

for(const token of [
  'LEDGER_KEY_ALIAS','AndroidKeyStore','HmacSHA256','setDigests(KeyProperties.DIGEST_SHA256)',
  'verifyLedgerInternal','MessageDigest.isEqual','writeLedgerAtomically','renameTo(ledgerFile())',
  'previousHash','eventHash','signingField','toByteArray(Charsets.UTF_8).size','getOrCreateLedgerKey','Ledger key is unavailable',
  'Evidence ledger integrity check failed','@Synchronized','MAX_ASSET_BYTES',
  'Ledger event payload is too large','safe event limit','safe storage limit',
  'CASE_CREATED','CASE_METADATA_SAVED','EVIDENCE_IMPORTED','listCases','listLedgerEvents'
]) assert.ok(native.includes(token),'Native authenticated ledger safeguard missing: '+token);

for(const token of ['createCase','appendLedgerEvent','listCases','listLedgerEvents','verifyLedger'])
  assert.ok(bridge.includes(token),'Typed local ledger bridge missing: '+token);

for(const token of ['localMediaVault.createCase','CASE_METADATA_SAVED','EVIDENCE_IMPORTED',
  'localMediaVault.appendLedgerEvent','localMediaVault.verifyLedger','privacyMode:\'local_only\''])
  assert.ok(intake.includes(token),'Case intake does not persist required ledger data: '+token);

for(const token of ['useFocusEffect','localMediaVault.listCases','localMediaVault.verifyLedger',
  "pathname:'/case/[id]'"])
  assert.ok(home.includes(token),'Home workspace does not load verified multi-case ledger: '+token);

for(const token of ['localMediaVault.listLedgerEvents','localMediaVault.verifyLedger',
  'localMediaVault.verifyAsset','EvidenceVideoPlayer','NO REFEREEING DECISION'])
  assert.ok(details.includes(token),'Local case detail missing evidence audit requirement: '+token);

const forbidden=['supabase.storage','functions.invoke(','createSignedUrl(','fetch(','generativelanguage.googleapis.com','gemini'];

for(const [path,source] of [['case intake',intake],['home',home],['case details',details]])
  for(const pattern of forbidden) assert.equal(source.toLowerCase().includes(pattern.toLowerCase()),false,
    'Local case workflow contains a remote/network evidence path: '+path+' '+pattern);

console.log('NOVA REF authenticated local multi-case ledger static safeguards: PASS');
