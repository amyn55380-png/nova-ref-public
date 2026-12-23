import fs from 'node:fs';
import assert from 'node:assert/strict';

const intake = fs.readFileSync('app/(tabs)/case.tsx', 'utf8');
const analysis = fs.readFileSync('supabase/functions/analyze-case/index.ts', 'utf8');
const report = fs.readFileSync('app/(tabs)/report.tsx', 'utf8');
const detail = fs.readFileSync('app/case/[id].tsx', 'utf8');

const caseInsert = intake.indexOf(".from('referee_cases').insert");
assert.ok(caseInsert >= 0, 'Case metadata must remain persisted.');
assert.ok(intake.includes('saveLocalEvidence(caseRow.id,assets)'), 'Selected evidence must be copied into persistent on-device storage.');
assert.ok(!intake.includes(".storage.from('case-evidence').upload"), 'The mobile intake flow must never upload evidence bytes to Supabase Storage.');
assert.ok(!intake.includes("functions.invoke('analyze-case'"), 'The mobile intake flow must never send evidence for remote analysis.');
assert.ok(!intake.includes('consentToAI') && !intake.includes('google-gemini-evidence'), 'The mobile intake flow must not offer consent that enables remote media transfer.');
const localEvidence = fs.readFileSync('src/lib/localEvidence.ts', 'utf8');
assert.ok(localEvidence.includes('FileSystem.documentDirectory') && localEvidence.includes('FileSystem.copyAsync'), 'Evidence must be copied to persistent app-private device storage.');
assert.ok(localEvidence.includes('AsyncStorage.setItem(MANIFEST_KEY'), 'Local evidence references must survive app restarts.');
assert.ok(!/fetch\\s*\\(|storage\\.from|functions\\.invoke|generativelanguage\\.googleapis\\.com/.test(localEvidence), 'The local evidence module must not contain network or cloud-storage calls.');
assert.ok(detail.includes('listLocalEvidence') && !detail.includes("storage.from('case-evidence')"), 'Case details must read evidence only from the local manifest.');
assert.ok(report.includes('listLocalEvidence') && !report.includes("from('case_evidence')"), 'Reports must use the local evidence manifest rather than remote media metadata.');
const account = fs.readFileSync('app/(tabs)/account.tsx', 'utf8');
assert.ok(account.includes('handleAgeConfirmationChange') && account.includes('age_confirmed_18_plus:false') && account.includes('professional_use_confirmed:false'),
  'Turning off the adult/professional attestation must persist its revocation to the authenticated account.');

assert.ok(analysis.includes('REMOTE_MEDIA_ANALYSIS_DISABLED'), 'The deployed analysis endpoint must reject remote media analysis.');
assert.ok(!analysis.includes('generativelanguage.googleapis.com') && !analysis.includes('.storage.from(') && !analysis.includes('claim_nova_ref_analysis_job'), 'The disabled analysis endpoint must not contact Gemini, download evidence, or claim queue jobs.');
assert.ok(!analysis.includes('service_role') && !analysis.includes('consume_ai_quota'), 'The disabled analysis endpoint must not initialize privileged service clients or mutate usage quotas.');
console.log('NOVA REF analysis-flow guardrails: PASS');
