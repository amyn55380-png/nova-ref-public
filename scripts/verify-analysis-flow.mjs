import fs from 'node:fs';
import assert from 'node:assert/strict';

const intake = fs.readFileSync('app/(tabs)/case.tsx', 'utf8');
const evidenceStore = fs.readFileSync('src/evidence/localEvidenceStore.ts', 'utf8');
const analysis = fs.readFileSync('supabase/functions/analyze-case/index.ts', 'utf8');
const report = fs.readFileSync('app/(tabs)/report.tsx', 'utf8');
const detail = fs.readFileSync('app/case/[id].tsx', 'utf8');

// V5 evidence intake is intentionally local-only. Do not reintroduce the former cloud upload flow.
assert.doesNotMatch(intake, /import\s+.*supabase/i,
  'The V5 evidence intake must not import Supabase.');
assert.doesNotMatch(intake, /functions\.invoke|storage\.from|fetch\s*\(/i,
  'The V5 evidence intake must not upload evidence or call a remote AI provider.');
assert.match(intake, /mediaTypes:\s*\['videos'\]/);
assert.match(intake, /allowsMultipleSelection:\s*false/);
assert.match(intake, /selectionLimit:\s*1/);
assert.match(intake, /useVideoPlayer\(null\)/);
assert.match(intake, /generateThumbnailsAsync/);
assert.match(intake, /saveLocalEvidence/);
assert.match(intake, /verifyLocalEvidence/);
assert.match(intake, /deleteLocalEvidence/);
assert.doesNotMatch(evidenceStore, /fetch\s*\(|\.upload\s*\(|supabase|gemini/i,
  'The local evidence store must not contain network or remote AI paths.');
assert.match(evidenceStore, /new Directory\(Paths\.document, ROOT_NAME\)/);
assert.match(evidenceStore, /storedVideo\.digest\('SHA-256'\)/);
assert.match(evidenceStore, /destination\.digest\('SHA-256'\)/);
assert.match(evidenceStore, /SaveFormat\.PNG/);
assert.match(evidenceStore, /verifyLocalEvidence/);
assert.match(evidenceStore, /deleteLocalEvidence/);

const evidencePreflight = analysis.indexOf('const {data:preflightEvidence,error:preflightEvidenceError}');
const enqueueRun = analysis.indexOf('.insert({case_id:caseId,user_id:userId,status:"queued"');
assert.ok(evidencePreflight >= 0 && enqueueRun > evidencePreflight,
  'The backend must verify evidence exists and is valid before creating a durable analysis job.');
assert.ok(analysis.includes('No uploaded image or video evidence is attached to this case'),
  'The backend must reject empty-evidence analysis requests before queueing.');
assert.ok(detail.includes("if(!evidence.length){setRetryMessage("),
  'Case-detail retry must be blocked when the case has no attached evidence.');
assert.ok(detail.includes('grantConsentAndAnalyze') && detail.includes('I consent and start analysis'),
  'A case saved without external-AI consent must offer a clear, separate consent action before analysis.');
assert.ok(detail.includes('disabled={retryBusy||consentBusy}'),
  'Consent submission and retry must not be started concurrently from the case detail screen.');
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


const localRoom = fs.readFileSync('app/(tabs)/analysis.tsx', 'utf8');
assert.doesNotMatch(localRoom, /supabase|gemini|functions\\.invoke|storage\\.from|fetch\\s*\\(/i,
  'The local Analysis Room must not call cloud AI, Supabase, or network upload paths.');
assert.match(localRoom, /listLocalEvidence/);
assert.match(localRoom, /verifyLocalEvidence/);
assert.match(localRoom, /INSUFFICIENT_EVIDENCE/);
assert.match(localRoom, /MODEL_NOT_VALIDATED/);
assert.match(localRoom, /state="blocked"/);
assert.match(localRoom, /does not.*decision|لا يوجد بعد نموذج رؤية كروية/s,
  'The Analysis Room must clearly disclose that no validated football vision model is installed.');
const tabs = fs.readFileSync('app/(tabs)/_layout.tsx', 'utf8');
assert.match(tabs, /name="analysis"/, 'Analysis Room must be reachable from the main tab navigation.');

console.log('NOVA REF analysis-flow guardrails: PASS');
