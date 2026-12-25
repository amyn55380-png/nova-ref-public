// Deterministic short-horizon association for generic object detections.
// Track IDs are temporary visual tracklets, never player identities.
export function buildTemporalTracklets(frames, options = {}) {
  const maxGapSeconds = options.maxGapSeconds ?? 2.5;
  const maxCenterDistance = options.maxCenterDistance ?? 0.16;
  const minIoU = options.minIoU ?? 0.02;
  if (!Array.isArray(frames)) throw new TypeError('FRAMES_MUST_BE_ARRAY');
  if (!Number.isFinite(maxGapSeconds) || maxGapSeconds <= 0 ||
      !Number.isFinite(maxCenterDistance) || maxCenterDistance < 0 || maxCenterDistance > Math.SQRT2 ||
      !Number.isFinite(minIoU) || minIoU < 0 || minIoU > 1) {
    throw new Error('INVALID_TRACKING_OPTIONS');
  }
  const ordered = frames.map((frame, index) => ({ ...frame, _inputIndex: index }))
    .sort((a, b) => a.timestampSeconds - b.timestampSeconds || a._inputIndex - b._inputIndex);
  for (const frame of ordered) {
    if (!Number.isFinite(frame.timestampSeconds) || frame.timestampSeconds < 0 ||
        !Number.isInteger(frame.index) || frame.index < 0 ||
        !['actual', 'requested'].includes(frame.timestampBasis) ||
        !Array.isArray(frame.detections)) throw new Error('INVALID_TEMPORAL_FRAME');
    for (const d of frame.detections) {
      if (!['person', 'sports ball'].includes(d.label) ||
          ![d.x, d.y, d.width, d.height, d.score].every(Number.isFinite) ||
          d.width <= 0 || d.height <= 0 || d.score < 0 || d.score > 1 ||
          d.x < 0 || d.y < 0 || d.x + d.width > 1.000001 ||
          d.y + d.height > 1.000001) throw new Error('INVALID_GENERIC_DETECTION');
    }
  }
  const tracks = [];
  let nextId = 1;
  for (const frame of ordered) {
    const candidates = [];
    for (const track of tracks) {
      const last = track.observations[track.observations.length - 1];
      const gap = frame.timestampSeconds - last.timestampSeconds;
      if (gap < 0 || gap > maxGapSeconds) continue;
      for (let detectionIndex = 0; detectionIndex < frame.detections.length; detectionIndex += 1) {
        const detection = frame.detections[detectionIndex];
        if (detection.label !== track.label) continue;
        const a = center(last.detection), b = center(detection);
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        const overlap = iou(last.detection, detection);
        if (distance <= maxCenterDistance || overlap >= minIoU) {
          candidates.push({ track, detectionIndex, distance, overlap,
            cost: distance - overlap * 0.35 + gap * 0.01 });
        }
      }
    }
    candidates.sort((a, b) => a.cost - b.cost);
    const usedTracks = new Set(), usedDetections = new Set();
    for (const candidate of candidates) {
      if (usedTracks.has(candidate.track.id) || usedDetections.has(candidate.detectionIndex)) continue;
      candidate.track.observations.push(observation(frame, candidate.detectionIndex));
      usedTracks.add(candidate.track.id);
      usedDetections.add(candidate.detectionIndex);
    }
    frame.detections.forEach((_, detectionIndex) => {
      if (usedDetections.has(detectionIndex)) return;
      tracks.push({
        id: 'track-' + String(nextId++).padStart(4, '0'),
        label: frame.detections[detectionIndex].label,
        observations: [observation(frame, detectionIndex)],
      });
    });
  }
  const publicTracks = tracks.map(track => ({
    id: track.id,
    label: track.label,
    observationCount: track.observations.length,
    startSeconds: track.observations[0].timestampSeconds,
    endSeconds: track.observations[track.observations.length - 1].timestampSeconds,
    observations: track.observations,
  }));
  return {
    status: 'SAMPLED_FRAME_TRACKLETS_ONLY',
    method: 'GREEDY_IOU_AND_NORMALIZED_CENTER_DISTANCE',
    maxGapSeconds,
    tracks: publicTracks,
    limitations: [
      'Track IDs are temporary visual associations, not player or referee identities.',
      'Association is based only on the saved sparse frame sample; it is not continuous full-video tracking.',
      'Occlusion, camera motion, perspective changes, and crossing objects can break or swap tracklets.',
      'Generic COCO detections do not establish contact, intent, a foul, offside, or any referee decision.',
    ],
  };
}
function center(d) { return { x: d.x + d.width / 2, y: d.y + d.height / 2 }; }
function iou(a, b) {
  const left = Math.max(a.x, b.x), top = Math.max(a.y, b.y);
  const right = Math.min(a.x + a.width, b.x + b.width);
  const bottom = Math.min(a.y + a.height, b.y + b.height);
  const intersection = Math.max(0, right - left) * Math.max(0, bottom - top);
  const union = a.width * a.height + b.width * b.height - intersection;
  return union > 0 ? intersection / union : 0;
}
function observation(frame, detectionIndex) {
  return { frameIndex: frame.index, timestampSeconds: frame.timestampSeconds,
    timestampBasis: frame.timestampBasis, detectionIndex,
    detection: frame.detections[detectionIndex] };
}

 
// Runtime measurements describe the sampled local pipeline only, not detector accuracy.
export function summarizeFramePerformance(inferenceDurationsMs, pipelineElapsedMs) {
  if (!Array.isArray(inferenceDurationsMs) || inferenceDurationsMs.length === 0 ||
      !inferenceDurationsMs.every(value => Number.isFinite(value) && value >= 0) ||
      !Number.isFinite(pipelineElapsedMs) || pipelineElapsedMs < 0) {
    throw new Error('INVALID_PERFORMANCE_MEASUREMENTS');
  }
  const sorted = [...inferenceDurationsMs].sort((a, b) => a - b);
  const percentile = p => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)];
  const totalInferenceMs = sorted.reduce((sum, value) => sum + value, 0);
  return {
    measuredFrames: sorted.length,
    totalInferenceMs,
    meanInferenceMs: totalInferenceMs / sorted.length,
    p50InferenceMs: percentile(0.50),
    p95InferenceMs: percentile(0.95),
    pipelineElapsedMs,
    sampledInferenceFps: pipelineElapsedMs > 0 ? sorted.length / (pipelineElapsedMs / 1000) : null,
    scope: 'SAMPLED_LOCAL_ANDROID_INFERENCE_ONLY',
  };
}
