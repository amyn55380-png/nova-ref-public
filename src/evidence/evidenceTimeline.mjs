// Build a presentation-only timeline from already verified local frame results.
// This helper never derives incident times or decisions from generic detections.
export function buildEvidenceTimelineEntries(frames) {
  if (!Array.isArray(frames)) throw new TypeError('TIMELINE_FRAMES_MUST_BE_ARRAY');
  return frames.map((frame, index) => {
    if (!frame || typeof frame.imageFileName !== 'string' || frame.imageFileName.length === 0 ||
        !Number.isFinite(frame.timestampSeconds) || frame.timestampSeconds < 0 ||
        !['actual', 'requested'].includes(frame.timestampBasis) ||
        !Array.isArray(frame.detections)) {
      throw new Error('INVALID_EVIDENCE_TIMELINE_FRAME');
    }
    return Object.freeze({
      key: frame.imageFileName,
      index: index + 1,
      timestampSeconds: frame.timestampSeconds,
      timestampBasis: frame.timestampBasis,
      detectionCount: frame.detections.length,
    });
  });
}
