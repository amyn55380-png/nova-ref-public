import fs from 'node:fs';
import assert from 'node:assert/strict';

const intake = fs.readFileSync('app/(tabs)/case.tsx', 'utf8');
const evidenceStore = fs.readFileSync('src/evidence/localEvidenceStore.ts', 'utf8');
const localRoom = fs.readFileSync('app/(tabs)/analysis.tsx', 'utf8');
const caseDetails = fs.readFileSync('app/case/[id].tsx', 'utf8');
const cloudFunction = fs.readFileSync('supabase/functions/analyze-case/index.ts', 'utf8');
const privacyMigration = fs.readFileSync('supabase/migrations/20261224000100_nova_ref_local_only_privacy_lock.sql', 'utf8');
const report = fs.readFileSync('app/(tabs)/report.tsx', 'utf8');

// Intake must keep all selected media on-device.
assert.doesNotMatch(intake, /import\\s+.*supabase/i);
assert.doesNotMatch(intake, /functions\\.invoke|storage\\.from|fetch\\s*\\(/i);
assert.match(intake, /mediaTypes:\\s*\\['videos'\\]/);
assert.match(intake, /allowsMultipleSelection:\\s*false/);
assert.match(intake, /useVideoPlayer\\(null\\)/);
assert.match(intake, /generateThumbnailsAsync/);
assert.match(intake, /saveLocalEvidence/);
assert.match(intake, /verifyLocalEvidence/);

// The evidence archive must not contain network or remote-AI code.
assert.doesNotMatch(evidenceStore, /fetch\\s*\\(|\\.upload\\s*\\(|supabase|gemini/i);
assert.match(evidenceStore, /new Directory\\(Paths\\.document, ROOT_NAME\\)/);
assert.match(evidenceStore, /storedVideo\\.digest\\('SHA-256'\\)/);
assert.match(evidenceStore, /destination\\.digest\\('SHA-256'\\)/);
assert.match(evidenceStore, /verifyLocalEvidence/);

// Analysis Room is a local evidence integrity preflight, not a fabricated detector.
assert.doesNotMatch(localRoom, /supabase|gemini|functions\\.invoke|storage\\.from|fetch\\s*\\(/i);
assert.match(localRoom, /listLocalEvidence/);
assert.match(localRoom, /verifyLocalEvidence/);
assert.match(localRoom, /INSUFFICIENT_EVIDENCE/);
assert.match(localRoom, /MODEL_NOT_VALIDATED/);
assert.match(localRoom, /state="blocked"/);

// Legacy case details may show metadata and historical results, but may not fetch media or start cloud AI.
assert.doesNotMatch(caseDetails, /functions\\.invoke|createSignedUrl|consent_to_google_gemini|grantConsentAndAnalyze|retryAnalysis/);
assert.match(caseDetails, /LOCAL-ONLY PRIVACY LOCK/);
assert.match(caseDetails, /Legacy remote-storage record/);

// The deployed Edge Function source must fail closed before auth, DB access, queue claims or Gemini calls.
const handler = cloudFunction.slice(cloudFunction.indexOf('Deno.serve(async'));
const privacyLock = handler.indexOf('return respond({error:"Cloud evidence analysis is disabled');
assert.ok(privacyLock >= 0, 'The legacy cloud analysis endpoint must expose an explicit local-only lock.');
for (const forbidden of ['const authHeader', 'const supabaseUrl', 'claim_nova_ref_analysis_job', 'https://generativelanguage.googleapis.com']) {
  const position = handler.indexOf(forbidden);
  assert.ok(position < 0 || privacyLock < position, `Privacy lock must execute before ${forbidden}.`);
}

// Stop scheduled cloud workers and visibly fail any old queued work.
assert.match(privacyMigration, /cron\\.unschedule/);
assert.match(privacyMigration, /status = 'failed'/);
assert.match(privacyMigration, /local_only_privacy_lock/);

// Keep evidence/report integrity and offside uncertainty guardrails.
assert.ok(cloudFunction.includes('inconclusive_insufficient_geometry'));
assert.ok(cloudFunction.includes('offside_line_verified: false'));
assert.ok(cloudFunction.includes('result.measurements = []'));
assert.ok(report.includes('geometry_integrity'));
assert.ok(report.includes('Evidence Timeline'));
assert.ok(report.includes('Legal References'));
assert.ok(report.includes('Evidence Index'));

const tabs = fs.readFileSync('app/(tabs)/_layout.tsx', 'utf8');
assert.match(tabs, /name="analysis"/);
console.log('NOVA REF local-only analysis and privacy guardrails: PASS');
