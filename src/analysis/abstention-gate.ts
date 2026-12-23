/**
 * NOVA REF — deterministic evidence sufficiency gate.
 *
 * This module does not detect events, calculate offside, interpret law, or issue
 * referee decisions. It only blocks progression when upstream evidence checks
 * are absent or unresolved. A passing result means "eligible for expert review",
 * never "correct decision" or "official decision".
 */
export type IncidentEvidenceType = 'offside' | 'general';

export type EvidenceGateInput = {
  incidentType: IncidentEvidenceType;
  sourceVideoHashVerified: boolean;
  timestampsPreserved: boolean;
  eventMomentVerified: boolean;
  sufficientRelevantFrames: boolean;
  playerTrackingVerified: boolean;
  ballTrackingVerified: boolean;
  cameraViewAdequate: boolean;
  officialLawSourceVerified: boolean;
  conflictingEvidenceResolved: boolean;
  /** Required only for offside assessments. */
  fieldCalibrationVerified?: boolean;
  /** Required only when the relevant legal body parts can be assessed. */
  relevantBodyPartsVisible?: boolean;
};

export type EvidenceGateResult = {
  status: 'INSUFFICIENT_EVIDENCE' | 'ELIGIBLE_FOR_EXPERT_REVIEW';
  canIssueDecision: false;
  missingRequirements: string[];
  policyVersion: 'evidence-gate-v1';
};

const COMMON_REQUIREMENTS: Array<[keyof EvidenceGateInput, string]> = [
  ['sourceVideoHashVerified', 'SOURCE_INTEGRITY_NOT_VERIFIED'],
  ['timestampsPreserved', 'ORIGINAL_TIMESTAMPS_NOT_VERIFIED'],
  ['eventMomentVerified', 'INCIDENT_MOMENT_NOT_VERIFIED'],
  ['sufficientRelevantFrames', 'INSUFFICIENT_RELEVANT_FRAMES'],
  ['playerTrackingVerified', 'PLAYER_TRACKING_NOT_VERIFIED'],
  ['ballTrackingVerified', 'BALL_TRACKING_NOT_VERIFIED'],
  ['cameraViewAdequate', 'CAMERA_VIEW_INADEQUATE'],
  ['officialLawSourceVerified', 'OFFICIAL_LAW_SOURCE_NOT_VERIFIED'],
  ['conflictingEvidenceResolved', 'CONFLICTING_EVIDENCE_UNRESOLVED'],
];

export function evaluateEvidenceGate(input: EvidenceGateInput): EvidenceGateResult {
  const missingRequirements = COMMON_REQUIREMENTS
    .filter(([key]) => input[key] !== true)
    .map(([, reason]) => reason);

  if (input.incidentType !== 'offside' && input.incidentType !== 'general') {
    missingRequirements.push('INCIDENT_TYPE_UNSUPPORTED');
  }

  if (input.incidentType === 'offside') {
    if (input.fieldCalibrationVerified !== true) {
      missingRequirements.push('FIELD_CALIBRATION_NOT_VERIFIED');
    }
    if (input.relevantBodyPartsVisible !== true) {
      missingRequirements.push('LEGAL_BODY_PARTS_NOT_ASSESSABLE');
    }
  }

  return {
    status: missingRequirements.length === 0
      ? 'ELIGIBLE_FOR_EXPERT_REVIEW'
      : 'INSUFFICIENT_EVIDENCE',
    canIssueDecision: false,
    missingRequirements,
    policyVersion: 'evidence-gate-v1',
  };
}
