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

assert.ok(analysis.includes('auth.getUser()'), 'The function must authenticate the user JWT.');
assert.ok(analysis.includes('verify_nova_ref_analysis_worker_token') && analysis.includes('claim_nova_ref_analysis_job'),
  'Queue workers must authenticate with the private Vault token and claim durable queue messages.');
assert.ok(analysis.includes('enqueue_nova_ref_analysis_job') && analysis.includes('complete_nova_ref_analysis_job'),
  'User requests must enqueue jobs and workers must acknowledge only completed jobs.');
assert.ok(analysis.includes('archive_nova_ref_analysis_job') && analysis.includes('workerReadCt < 3'),
  'Failed queue jobs must have bounded retries and an archive path.');
assert.ok(analysis.includes('queue:"supabase-pgmq"') && !analysis.includes('EdgeRuntime.waitUntil'),
  'Video analysis must use the durable pgmq queue, not an in-memory background task.');
assert.ok(analysis.includes('const MODEL_DEFAULT = "gemini-3.8-flash"') && analysis.includes('const model = MODEL_DEFAULT;') && !analysis.includes('Deno.env.get("GEMINI_MODEL")'),
  'The analysis engine must stay on the free-tier model and must not accept a paid-model override.');


assert.ok(analysis.includes('consent_to_google_gemini !== true'), 'The function must require explicit provider consent.');
assert.ok(analysis.includes('official_sources.is_active'), 'Only active source records may be considered.');
assert.ok(analysis.includes('source.edition === requestedEdition') && analysis.includes('["ar","en"].includes(String(p.language))'),
  'Legal passages must be restricted to the case-selected IFAB edition and Arabic/English language records.');
assert.ok(analysis.includes('const sourceSnapshot = requestedEdition ? passages') && analysis.includes(': [];'),
  'Cases without a resolvable law edition must not receive cross-edition legal passages.');
assert.ok(analysis.includes('treat the English text as authoritative'),
  'The legal analysis prompt must preserve IFAB English-authoritative wording rules.');
assert.ok(analysis.includes('content_rights_status') && analysis.includes('ingestion_status === "ready"'),
  'Unlicensed or non-ready legal sources must be excluded.');
assert.ok(analysis.includes('verifiedPassages.get(citation.passage_id)'),
  'Model-generated citation IDs must be checked against the exact verified passage snapshot.');
assert.ok(analysis.includes('result.confidence="low"') && analysis.includes('result.citations=[]'),
  'No-source legal analysis must be downgraded and have no verified citations.');
assert.ok(analysis.includes('official_reference_links=officialReferenceLinks'),
  'Date-matched IFAB edition links must be exposed separately from licensed passage citations.');
assert.ok(intake.includes('match_date:matchDate||null') && analysis.includes('caseRow.match_date'),
  'The actual match date must be persisted and used to select the historical IFAB edition.');
assert.ok(analysis.includes('source_edition_selection_basis=editionSelectionBasis'),
  'Reports must disclose whether the IFAB edition was selected by exact match date or provisional season fallback.');
assert.ok(analysis.includes('ifab-circular-28-2024-en') && analysis.includes('competition_specific_implementation_must_be_verified'),
  'Pre-July 2024 cases must surface IFAB Circular 28 without assuming early competition adoption.');
assert.ok(analysis.includes('matchDate >= "2024-03-21" && matchDate < "2024-07-01"'),
  'Circular 28 must not be shown for matches before its official issue date.');
assert.ok(analysis.includes('prompt_version:"nova-ref-evidence-fusion-v6",analysis_mode:analysisMode'),
  'Audit log prompt version must match the saved analysis and report version.');



assert.ok(analysis.includes('if (result.confidence === "high") result.confidence = "medium"'),
  'AI-only confidence must be capped until qualified human review.');
assert.ok(analysis.includes('inconclusive_insufficient_geometry') && analysis.includes('offside_line_verified: false') && analysis.includes('result.measurements = []'),
  'Offside cases must not emit a conclusive verdict or uncalibrated geometry measurements.');
assert.ok(report.includes('geometry_integrity') && detail.includes('geometry_integrity?.note_ar'),
  'Geometry integrity warnings must be visible in the report and case detail screens.');



assert.ok(report.includes('Evidence Timeline') && report.includes('Legal References') && report.includes('Evidence Index') && report.includes('official_reference_links'),
  'PDF report must retain evidence timeline, legal references and evidence index.');
assert.ok(analysis.includes('video_sampling_fps') && analysis.includes('sampled_estimated'),
  'The saved analysis must disclose the configured video sampling rate and non-frame-accurate timestamp precision.');
assert.ok(report.includes('video_sampling_note_ar') && report.includes('video_timestamp_precision'),
  'The PDF report must disclose video sampling and timestamp limitations.');
assert.ok(report.includes("arr(r.video_filenames).join(', ')||r.video_filename"),
  'The PDF must display the video filename array actually persisted by the backend.');
assert.ok(detail.includes('video_sampling_note_ar') && detail.includes('video_sampling_fps'),
  'The case detail screen must disclose video sampling and timestamp limitations.');
assert.ok(detail.includes('evidence_integrity') && detail.includes('missing_evidence'),
  'Case detail must expose evidence integrity and missing-evidence limitations.');

console.log('NOVA REF analysis-flow guardrails: PASS');
