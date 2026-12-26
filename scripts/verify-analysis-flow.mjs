import fs from 'node:fs';
import assert from 'node:assert/strict';

const clientEvidenceScreens = [
  'app/(tabs)/case.tsx',
  'app/case/[id].tsx',
  'app/(tabs)/report.tsx',
  'app/(tabs)/truth-room.tsx',
];
const forbiddenClientPatterns = [
  /supabase\\.storage/,
  /functions\\.invoke\\s*\\(/,
  /createSignedUrl\\s*\\(/,
  /case-evidence/,
  /case_analyses/,
  /case_evidence/,
  /analysis_runs/,
  /fetch\\s*\\(\\s*asset\\.uri/,
  /generativelanguage\\.googleapis\\.com/,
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
assert.ok(intake.includes('لا يصدر أي حكم') || intake.includes('لم يصدر أي حكم'),
  'The intake screen must disclose that no decision is issued while the local engine is pending.');
assert.ok(intake.includes('AsyncStorage.setItem'),
  'Case metadata draft must be stored locally.');

const details = fs.readFileSync('app/case/[id].tsx', 'utf8');
assert.ok(details.includes('لم تُحذف البيانات القديمة من الخادم'),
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

console.log('NOVA REF local-only privacy and geometry guardrails: PASS');
