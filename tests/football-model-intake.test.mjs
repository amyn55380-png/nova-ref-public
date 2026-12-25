import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../assets/models/football-vision-candidate.json", import.meta.url), "utf8"));
const nativeModule = readFileSync(new URL("../modules/nova-ref-vision/android/src/main/java/com/novaref/vision/NovaRefVisionModule.kt", import.meta.url), "utf8");

test("football model candidate stays blocked until deployment evidence is complete", () => {
  assert.equal(manifest.productionApproval, "NOT_APPROVED");
  assert.equal(manifest.candidate.status, "RESEARCH_CANDIDATE_ONLY");
  assert.equal(manifest.candidate.artifactSha256, null);
  assert.equal(manifest.candidate.androidRuntime, null);
  assert.equal(manifest.candidate.heldOutBenchmark, "NOT_RUN");
  assert.ok(manifest.candidate.blockers.length >= 5);
});

test("candidate intake does not silently replace the current generic detector", () => {
  assert.equal(manifest.currentProductionModel.refereeDecisionModel, false);
  assert.match(nativeModule, /mediapipe-efficientdet-lite0-int8-coco-v1/);
  assert.match(nativeModule, /GENERIC_COCO_OBJECT_DETECTION_ONLY/);
  assert.match(nativeModule, /refereeDecisionModel\" to false/);
});

test("candidate intake preserves local-only media policy and forbids runtime downloads", () => {
  assert.equal(manifest.privacy.mediaProcessing, "ON_DEVICE_ONLY");
  assert.equal(manifest.privacy.runtimeDownloads, false);
  assert.equal(manifest.privacy.remoteInference, false);
  assert.equal(manifest.privacy.remoteTelemetry, false);
});
