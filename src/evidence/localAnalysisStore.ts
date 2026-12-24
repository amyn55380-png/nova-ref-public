import { Directory, File, Paths } from 'expo-file-system';
import type { LocalFrameDetectionResult } from '../vision/localObjectDetection';

const ROOT_NAME = 'nova-ref-analysis';
const SCHEMA_VERSION = 1 as const;

export type LocalAnalysisFrame = {
  index: number;
  imageFileName: string;
  timestampSeconds: number;
  timestampBasis: 'actual' | 'requested';
  sha256: string;
  imageWidth: number;
  imageHeight: number;
  inferenceMs: number;
  detections: LocalFrameDetectionResult['detections'];
};

export type LocalAnalysisRecord = {
  schemaVersion: 1;
  id: string;
  evidenceId: string;
  createdAt: string;
  status: 'OBJECT_DETECTION_COMPLETED' | 'INSUFFICIENT_EVIDENCE' | 'FAILED';
  decisionStatus: 'REFEREE_MODEL_NOT_VALIDATED';
  modelId: string | null;
  modelScope: 'GENERIC_COCO_OBJECT_DETECTION_ONLY';
  refereeDecisionIssued: false;
  sourceVideoSha256: string;
  frameCount: number;
  detectionCount: number;
  frames: LocalAnalysisFrame[];
  failureCode: string | null;
  limitations: string[];
  decisionReview?: {
    incidentType: string;
    result: {
      status: string;
      verdictPermitted: false;
      humanReviewRequired: true;
      reasons: readonly string[];
      missingEvidence: readonly string[];
      decision: 'NO_AUTOMATED_REFEREE_VERDICT';
    };
    reviewedAt: string;
    userConfirmedMoment: boolean;
    userConfirmedClearView: boolean;
  };
};

function rootDirectory() {
  return new Directory(Paths.document, ROOT_NAME);
}

function validateEvidenceId(id: string) {
  if (!/^case-[a-z0-9-]+$/.test(id)) throw new Error('INVALID_EVIDENCE_ID');
}

function recordFile(id: string) {
  if (!/^analysis-[a-z0-9-]+\.json$/.test(id)) throw new Error('INVALID_ANALYSIS_ID');
  return new File(rootDirectory(), id);
}

export async function saveLocalAnalysis(input: {
  evidenceId: string;
  sourceVideoSha256: string;
  frames: Array<{
    imageFileName: string;
    timestampSeconds: number;
    timestampBasis: 'actual' | 'requested';
    sha256: string;
    result: LocalFrameDetectionResult;
  }>;
}): Promise<LocalAnalysisRecord> {
  validateEvidenceId(input.evidenceId);
  if (!input.sourceVideoSha256 || input.frames.length === 0) {
    throw new Error('ANALYSIS_RECORD_MISSING_PROVENANCE');
  }
  const root = rootDirectory();
  root.create({ idempotent: true, intermediates: true });
  const id = `analysis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
  const frames: LocalAnalysisFrame[] = input.frames.map((item, index) => ({
    index: index + 1,
    imageFileName: item.imageFileName,
    timestampSeconds: item.timestampSeconds,
    timestampBasis: item.timestampBasis,
    sha256: item.sha256,
    imageWidth: item.result.imageWidth,
    imageHeight: item.result.imageHeight,
    inferenceMs: item.result.inferenceMs,
    detections: item.result.detections,
  }));
  const record: LocalAnalysisRecord = {
    schemaVersion: SCHEMA_VERSION,
    id,
    evidenceId: input.evidenceId,
    createdAt: new Date().toISOString(),
    status: 'OBJECT_DETECTION_COMPLETED',
    decisionStatus: 'REFEREE_MODEL_NOT_VALIDATED',
    modelId: input.frames[0]?.result.modelId ?? null,
    modelScope: 'GENERIC_COCO_OBJECT_DETECTION_ONLY',
    refereeDecisionIssued: false,
    sourceVideoSha256: input.sourceVideoSha256,
    frameCount: frames.length,
    detectionCount: frames.reduce((sum, frame) => sum + frame.detections.length, 0),
    frames,
    failureCode: null,
    limitations: [
      'Only the locally saved sample frames were processed; this is not exhaustive full-video analysis.',
      'The model is a generic COCO object detector, not a football-specific tracking or referee-decision model.',
      'No foul, handball, penalty, goal, DOGSO, ball-out, or offside verdict is produced.',
      'Offside geometry is not calibrated or verified in this build.',
      'Results are observations only and require human review.',
    ],
  };
  const file = recordFile(id);
  file.create();
  await file.write(JSON.stringify(record, null, 2));
  if (!file.exists || (await file.text()).length === 0) throw new Error('LOCAL_ANALYSIS_SAVE_FAILED');
  return record;
}

export async function listLocalAnalyses(): Promise<LocalAnalysisRecord[]> {
  const root = rootDirectory();
  if (!root.exists) return [];
  const records: LocalAnalysisRecord[] = [];
  for (const entry of root.list()) {
    if (!(entry instanceof File) || !/^analysis-[a-z0-9-]+\.json$/.test(entry.name)) continue;
    try {
      const parsed = JSON.parse(await entry.text()) as LocalAnalysisRecord;
      if (
        parsed.schemaVersion !== SCHEMA_VERSION ||
        parsed.id !== entry.name ||
        !/^case-[a-z0-9-]+$/.test(parsed.evidenceId) ||
        parsed.refereeDecisionIssued !== false ||
        parsed.modelScope !== 'GENERIC_COCO_OBJECT_DETECTION_ONLY' ||
        !Array.isArray(parsed.frames)
      ) continue;
      records.push(parsed);
    } catch {
      // Invalid local records are excluded rather than displayed as trusted results.
    }
  }
  return records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateLocalAnalysisDecisionReview(
  id: string,
  review: NonNullable<LocalAnalysisRecord['decisionReview']>,
): Promise<void> {
  const file = recordFile(id);
  if (!file.exists) throw new Error('LOCAL_ANALYSIS_RECORD_NOT_FOUND');
  const parsed = JSON.parse(await file.text()) as LocalAnalysisRecord;
  if (parsed.refereeDecisionIssued !== false) throw new Error('REFEREE_VERDICT_RECORD_REJECTED');
  const updated: LocalAnalysisRecord = { ...parsed, decisionReview: review };
  await file.write(JSON.stringify(updated, null, 2));
  const verified = JSON.parse(await file.text()) as LocalAnalysisRecord;
  if (verified.id !== id || verified.decisionReview?.reviewedAt !== review.reviewedAt || verified.decisionReview.result.verdictPermitted !== false) {
    throw new Error('LOCAL_DECISION_REVIEW_SAVE_FAILED');
  }
}

export async function deleteLocalAnalysis(id: string): Promise<void> {
  const file = recordFile(id);
  if (file.exists) file.delete();
}
