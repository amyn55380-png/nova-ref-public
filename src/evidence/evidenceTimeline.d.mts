export type EvidenceTimelineFrameInput = {
  imageFileName: string;
  timestampSeconds: number;
  timestampBasis: 'actual' | 'requested';
  detections: unknown[];
};
export type EvidenceTimelineEntry = {
  key: string;
  index: number;
  timestampSeconds: number;
  timestampBasis: 'actual' | 'requested';
  detectionCount: number;
};
export function buildEvidenceTimelineEntries(
  frames: EvidenceTimelineFrameInput[],
): readonly EvidenceTimelineEntry[];
