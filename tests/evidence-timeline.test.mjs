import test from "node:test";
import assert from "node:assert/strict";
import {buildEvidenceTimelineEntries} from "../src/evidence/evidenceTimeline.mjs";

test("timeline preserves sampled frame order, timestamp provenance, and generic detection counts", () => {
  const result = buildEvidenceTimelineEntries([
    {imageFileName:"frame-01.png",timestampSeconds:0,timestampBasis:"actual",detections:[{label:"person"}]},
    {imageFileName:"frame-02.png",timestampSeconds:2.5,timestampBasis:"requested",detections:[]},
  ]);
  assert.deepEqual(result, [
    {key:"frame-01.png",index:1,timestampSeconds:0,timestampBasis:"actual",detectionCount:1},
    {key:"frame-02.png",index:2,timestampSeconds:2.5,timestampBasis:"requested",detectionCount:0},
  ]);
});

test("timeline does not silently accept missing or invalid timestamp provenance", () => {
  assert.throws(() => buildEvidenceTimelineEntries([{imageFileName:"frame.png",timestampSeconds:-1,timestampBasis:"actual",detections:[]}]), /INVALID_EVIDENCE_TIMELINE_FRAME/);
  assert.throws(() => buildEvidenceTimelineEntries([{imageFileName:"frame.png",timestampSeconds:1,timestampBasis:"guessed",detections:[]}]), /INVALID_EVIDENCE_TIMELINE_FRAME/);
  assert.throws(() => buildEvidenceTimelineEntries(null), /TIMELINE_FRAMES_MUST_BE_ARRAY/);
});

test("timeline entries are immutable presentation records", () => {
  const [entry] = buildEvidenceTimelineEntries([{imageFileName:"frame-01.png",timestampSeconds:1,timestampBasis:"requested",detections:[]}]);
  assert.equal(Object.isFrozen(entry), true);
});
