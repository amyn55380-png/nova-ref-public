import fs from 'node:fs';
import assert from 'node:assert/strict';

const intake = fs.readFileSync('app/(tabs)/case.tsx', 'utf8');
const analysis = fs.readFileSync('supabase/functions/analyze-case/index.ts', 'utf8');
const report = fs.readFileSync('app/(tabs)/report.tsx', 'utf8');
const detail = fs.readFileSync('app/case/[id].tsx', 'utf8');

const caseInsert = intake.indexOf(".from('referee_cases').insert");
const evidenceUpload = intake.indexOf(".storage.from('case-evidence').upload");
const analysisInvoke = intake.indexOf("functions.invoke('analyze-case'");
assert.ok(caseInsert >= 0 && evidenceUpload > caseInsert && analysisInvoke > evidenceUpload,
  'A case and its evidence must be persisted before the analysis provider is invoked.');
assert.equal((intake.match(/probe_only/g) ?? []).length, 0,
  'The mobile intake flow must not run a Gemini probe that can discard the case before persistence.');
assert.ok(intake.includes("if(consentToAI&&!uploadProblems.length)"),
  'External AI processing must remain gated by explicit consent and complete evidence upload.');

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
assert.ok(analysis.includes('content_rights_status') && analysis.includes('ingestion_status === "ready"'),
  'Unlicensed or non-ready legal sources must be excluded.');
assert.ok(analysis.includes('if (sourceSnapshot.length && result.citations.length === 0)') && analysis.includes('no_valid_passage_citations'),
  'A model response without an exact accepted passage citation must not retain free-form legal conclusions.');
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
assert.ok(analysis.includes('const requestedEdition = dateEdition;') && !analysis.includes('const requestedEdition = dateEdition ?? seasonEdition;'),
  'Legal passages must require an exact match date; season-only fallback must never ground a legal conclusion.');
assert.ok(analysis.includes('source?.edition === requestedEdition') && analysis.includes('source?.publisher === "The International Football Association Board (IFAB)"'),
  'Only passages from the exact requested IFAB edition and publisher may enter the legal snapshot.');
assert.ok(analysis.includes('circular28AdoptionAmbiguous') && analysis.includes('competition_adoption_unverified_no_legal_grounding'),
  'Circular 28 transition-window cases must remain ungrounded until competition adoption is verified.');
assert.ok(analysis.includes('let sourceSnapshot: Record<string,unknown>[] = [];'),
  'No legal passage snapshot may exist before match-date edition resolution.');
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
assert.ok(detail.includes('evidence_integrity') && detail.includes('missing_evidence'),
  'Case detail must expose evidence integrity and missing-evidence limitations.');


const legalGuide = fs.readFileSync('docs/NOVA_REF_ARABIC_REFEREEING_GUIDE_2026_27.md', 'utf8');
assert.ok(legalGuide.includes('ليست مخالفة لمجرد وقوف اللاعب في موقف تسلل') &&
  legalGuide.includes('لا يُعاقب اللاعب لمجرد الاستلام المباشر'),
  'Arabic Law 11 guide must separate offside position from active involvement and direct-restart exceptions.');
assert.ok(legalGuide.includes('إهمال (Careless)') && legalGuide.includes('تهور (Reckless)') &&
  legalGuide.includes('قوة مفرطة (Excessive force)'),
  'Arabic Law 12 guide must distinguish the three disciplinary levels.');
assert.ok(legalGuide.includes('clear and obvious error') && legalGuide.includes('ليست قرار VAR'),
  'VAR guidance must preserve the clear-and-obvious-error threshold and disclaim official VAR status.');
assert.ok(legalGuide.includes('ليست ترجمة رسمية') && legalGuide.includes('written permission') &&
  legalGuide.includes('not endorsed or certified'),
  'Arabic legal guide must disclose its independent status and prohibit unlicensed reproduction.');
assert.ok(legalGuide.includes('1 July 2026') && legalGuide.includes('DOGSO') &&
  legalGuide.includes('deliberate_play_assessment'),
  'Arabic guide must identify the 2026/27 effective date and core legal-analysis guardrails.');

console.log('NOVA REF analysis-flow guardrails: PASS');

const supabaseClient = fs.readFileSync('src/lib/supabase.ts', 'utf8');
assert.ok(supabaseClient.includes("AppState.addEventListener('change'") && supabaseClient.includes('startAutoRefresh()') && supabaseClient.includes('stopAutoRefresh()'),
  'Native Supabase token refresh must follow foreground/background app lifecycle.');
