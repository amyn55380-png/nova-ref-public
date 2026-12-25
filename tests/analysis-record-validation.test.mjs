import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAnalysisProvenance } from '../src/evidence/analysisRecordValidation.mjs';

const hash = 'a'.repeat(64);
const validInput = () => ({
  evidenceId: 'case-123-abc',
  sourceVideoSha256: hash,
  frames: [{
    imageFileName: 'frame-01.png',
    timestampSeconds: 2.5,
    timestampBasis: 'requested',
    sha256: hash,
    result: {
      status: 'COMPLETED',
      modelId: 'efficientdet-lite0-int8-coco-v1',
      modelScope: 'GENERIC_COCO_OBJECT_DETECTION_ONLY',
      refereeDecisionModel: false,
      timestampSeconds: 2.5,
      timestampBasis: 'requested',
      sourceFrameSha256: hash,
      imageWidth: 640,
      imageHeight: 360,
      inferenceMs: 12.4,
      detections: [{ label: 'person', score: 0.9, x: 0.1, y: 0.2, width: 0.2, height: 0.5 }],
    },
  }],
});

test('accepts a complete local observation provenance packet', () => {
  assert.deepEqual(validateAnalysisProvenance(validInput()), { valid: true, error: null });
});

test('rejects invalid source and frame hashes', () => {
  const input = validInput();
  input.sourceVideoSha256 = 'not-a-hash';
  assert.equal(validateAnalysisProvenance(input).error, 'INVALID_SOURCE_VIDEO_SHA256');
  const next = validInput();
  next.frames[0].sha256 = 'bad';
  assert.equal(validateAnalysisProvenance(next).error, 'INVALID_FRAME_SHA256');
});

test('rejects frame hash or timestamp provenance mismatches', () => {
  const hashMismatch = validInput();
  hashMismatch.frames[0].result.sourceFrameSha256 = 'b'.repeat(64);
  assert.equal(validateAnalysisProvenance(hashMismatch).error, 'FRAME_HASH_PROVENANCE_MISMATCH');
  const timeMismatch = validInput();
  timeMismatch.frames[0].result.timestampSeconds = 3;
  assert.equal(validateAnalysisProvenance(timeMismatch).error, 'FRAME_TIMESTAMP_PROVENANCE_MISMATCH');
});

test('rejects requested/actual timestamp basis confusion and malformed detections', () => {
  const basisMismatch = validInput();
  basisMismatch.frames[0].result.timestampBasis = 'actual';
  assert.equal(validateAnalysisProvenance(basisMismatch).error, 'FRAME_TIMESTAMP_PROVENANCE_MISMATCH');
  const detection = validInput();
  detection.frames[0].result.detections[0].x = 0.9;
  assert.equal(validateAnalysisProvenance(detection).error, 'INVALID_GENERIC_DETECTION');
});

test('rejects empty and over-limit frame collections', () => {
  const empty = validInput();
  empty.frames = [];
  assert.equal(validateAnalysisProvenance(empty).error, 'INVALID_ANALYSIS_FRAME_COUNT');
  const tooMany = validInput();
  tooMany.frames = Array.from({ length: 49 }, (_, index) => ({
    ...validInput().frames[0],
    imageFileName: 'frame-' + String(index + 1).padStart(2, '0') + '.png',
  }));
  assert.equal(validateAnalysisProvenance(tooMany).error, 'INVALID_ANALYSIS_FRAME_COUNT');
});
