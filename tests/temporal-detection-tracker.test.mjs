import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTemporalTracklets } from '../src/vision/temporalDetectionTracker.mjs';
const det=(label,x,y=0)=>({label,score:.9,x,y,width:.1,height:.2});
const frame=(index,time,detections)=>({index,timestampSeconds:time,timestampBasis:'requested',detections});
test('associates nearby same-class detections across adjacent sampled frames',()=>{
 const r=buildTemporalTracklets([frame(1,1,[det('person',.1)]),frame(2,2,[det('person',.12)])]);
 assert.equal(r.tracks.length,1); assert.equal(r.tracks[0].observationCount,2);
 assert.equal(r.status,'SAMPLED_FRAME_TRACKLETS_ONLY');
});
test('does not associate different classes or long temporal gaps',()=>{
 const r=buildTemporalTracklets([frame(1,1,[det('person',.1)]),frame(2,9,[det('person',.11),det('sports ball',.1)])]);
 assert.equal(r.tracks.length,3);
});
test('keeps multiple objects in one frame as separate tracklets',()=>{
 const r=buildTemporalTracklets([frame(1,1,[det('person',.1),det('person',.7)])]);
 assert.equal(r.tracks.length,2);
});
test('rejects invalid timestamps and unsupported detection labels',()=>{
 assert.throws(()=>buildTemporalTracklets([frame(1,-1,[])]),/INVALID_TEMPORAL_FRAME/);
 assert.throws(()=>buildTemporalTracklets([frame(1,1,[det('goalkeeper',.1)])]),/INVALID_GENERIC_DETECTION/);
});
test('does not claim identity or a referee verdict',()=>{
 const r=buildTemporalTracklets([frame(1,1,[det('person',.1)])]);
 assert.match(r.limitations.join(' '),/not player or referee identities/);
 assert.match(r.limitations.join(' '),/do not establish contact/);
});

test('rejects boxes outside normalized image coordinates and invalid confidence',()=>{
 assert.throws(()=>buildTemporalTracklets([frame(1,1,[{...det('person',.95),width:.1}])]),/INVALID_GENERIC_DETECTION/);
 assert.throws(()=>buildTemporalTracklets([frame(1,1,[{...det('person',.1),score:1.1}])]),/INVALID_GENERIC_DETECTION/);
});
test('rejects invalid tracker thresholds and missing frame provenance',()=>{
 assert.throws(()=>buildTemporalTracklets([], {maxGapSeconds:0}),/INVALID_TRACKING_OPTIONS/);
 assert.throws(()=>buildTemporalTracklets([{index:0,timestampSeconds:1,detections:[]}]),/INVALID_TEMPORAL_FRAME/);
});
