/**
 * Validate the provenance contract for a locally persisted observation record.
 * This is structural/integrity validation, not a referee-decision validator.
 */
export function validateAnalysisProvenance(input) {
  if (!input || typeof input !== 'object') return failure('ANALYSIS_INPUT_INVALID');
  if (!/^case-[a-z0-9-]+$/.test(input.evidenceId ?? '')) return failure('INVALID_EVIDENCE_ID');
  if (!/^[a-f0-9]{64}$/i.test(input.sourceVideoSha256 ?? '')) return failure('INVALID_SOURCE_VIDEO_SHA256');
  if (!Array.isArray(input.frames) || input.frames.length < 1 || input.frames.length > 48) {
    return failure('INVALID_ANALYSIS_FRAME_COUNT');
  }

  for (let index = 0; index < input.frames.length; index += 1) {
    const frame = input.frames[index];
    if (!frame || typeof frame !== 'object') return failure('INVALID_ANALYSIS_FRAME');
    if (!/^frame-\d{2,}\.png$/.test(frame.imageFileName ?? '')) return failure('INVALID_FRAME_FILENAME');
    if (!Number.isFinite(frame.timestampSeconds) || frame.timestampSeconds < 0) return failure('INVALID_FRAME_TIMESTAMP');
    if (!['actual', 'requested'].includes(frame.timestampBasis)) return failure('INVALID_TIMESTAMP_BASIS');
    if (!/^[a-f0-9]{64}$/i.test(frame.sha256 ?? '')) return failure('INVALID_FRAME_SHA256');

    const result = frame.result;
    if (!result || result.status !== 'COMPLETED' ||
        result.modelScope !== 'GENERIC_COCO_OBJECT_DETECTION_ONLY' ||
        result.refereeDecisionModel !== false ||
        typeof result.modelId !== 'string' || result.modelId.length === 0) {
      return failure('INVALID_MODEL_PROVENANCE');
    }
    if (result.sourceFrameSha256?.toLowerCase() !== frame.sha256.toLowerCase()) {
      return failure('FRAME_HASH_PROVENANCE_MISMATCH');
    }
    if (result.timestampBasis !== frame.timestampBasis ||
        !Number.isFinite(result.timestampSeconds) ||
        Math.abs(result.timestampSeconds - frame.timestampSeconds) > 0.001) {
      return failure('FRAME_TIMESTAMP_PROVENANCE_MISMATCH');
    }
    if (!Number.isInteger(result.imageWidth) || result.imageWidth <= 0 ||
        !Number.isInteger(result.imageHeight) || result.imageHeight <= 0 ||
        !Number.isFinite(result.inferenceMs) || result.inferenceMs < 0 ||
        !Array.isArray(result.detections)) {
      return failure('INVALID_INFERENCE_METADATA');
    }
    for (const detection of result.detections) {
      if (!detection || !['person', 'sports ball'].includes(detection.label) ||
          ![detection.score, detection.x, detection.y, detection.width, detection.height].every(Number.isFinite) ||
          detection.score < 0 || detection.score > 1 ||
          detection.x < 0 || detection.y < 0 ||
          detection.width <= 0 || detection.height <= 0 ||
          detection.x + detection.width > 1.000001 ||
          detection.y + detection.height > 1.000001) {
        return failure('INVALID_GENERIC_DETECTION');
      }
    }
  }
  return Object.freeze({ valid: true, error: null });
}

function failure(error) {
  return Object.freeze({ valid: false, error });
}
