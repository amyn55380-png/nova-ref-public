import assert from 'node:assert/strict';
import { evaluateEvidenceGate } from '../src/analysis/abstention-gate.ts';

const common = {
  sourceVideoHashVerified: true,
  timestampsPreserved: true,
  eventMomentVerified: true,
  sufficientRelevantFrames: true,
  playerTrackingVerified: true,
  ballTrackingVerified: true,
  cameraViewAdequate: true,
  officialLawSourceVerified: true,
  conflictingEvidenceResolved: true,
};

const general = evaluateEvidenceGate({ incidentType: 'general', ...common });
assert.equal(general.status, 'ELIGIBLE_FOR_EXPERT_REVIEW');
assert.equal(general.canIssueDecision, false);
assert.deepEqual(general.missingRequirements, []);

const missingBall = evaluateEvidenceGate({
  incidentType: 'general', ...common, ballTrackingVerified: false,
});
assert.equal(missingBall.status, 'INSUFFICIENT_EVIDENCE');
assert.ok(missingBall.missingRequirements.includes('BALL_TRACKING_NOT_VERIFIED'));
assert.equal(missingBall.canIssueDecision, false);

const offsideMissingGeometry = evaluateEvidenceGate({ incidentType: 'offside', ...common });
assert.equal(offsideMissingGeometry.status, 'INSUFFICIENT_EVIDENCE');
assert.ok(offsideMissingGeometry.missingRequirements.includes('FIELD_CALIBRATION_NOT_VERIFIED'));
assert.ok(offsideMissingGeometry.missingRequirements.includes('LEGAL_BODY_PARTS_NOT_ASSESSABLE'));

const offsideReadyForReview = evaluateEvidenceGate({
  incidentType: 'offside',
  ...common,
  fieldCalibrationVerified: true,
  relevantBodyPartsVisible: true,
});
assert.equal(offsideReadyForReview.status, 'ELIGIBLE_FOR_EXPERT_REVIEW');
assert.equal(offsideReadyForReview.canIssueDecision, false);

const unsupportedType = evaluateEvidenceGate({ incidentType: 'penalty', ...common });
assert.equal(unsupportedType.status, 'INSUFFICIENT_EVIDENCE');
assert.ok(unsupportedType.missingRequirements.includes('INCIDENT_TYPE_UNSUPPORTED'));
assert.equal(unsupportedType.canIssueDecision, false);

console.log('NOVA REF evidence abstention gate: PASS');
