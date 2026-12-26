import test from "node:test";
import assert from "node:assert/strict";
import {reconcileEvidenceSelection} from "../src/evidence/newEvidenceSelection.mjs";

test("first load selects the newest case and establishes a baseline without calling it new", () => {
  const result = reconcileEvidenceSelection(["case-new", "case-old"], null, null);
  assert.equal(result.selectedId, "case-new");
  assert.deepEqual(result.addedIds, []);
  assert.deepEqual(result.knownIds, ["case-new", "case-old"]);
});

test("a newly saved case takes focus on refresh", () => {
  const result = reconcileEvidenceSelection(
    ["case-new", "case-middle", "case-old"],
    ["case-middle", "case-old"],
    "case-old",
  );
  assert.equal(result.selectedId, "case-new");
  assert.deepEqual(result.addedIds, ["case-new"]);
});

test("manual selection is preserved when no case was added", () => {
  const result = reconcileEvidenceSelection(
    ["case-new", "case-old"],
    ["case-new", "case-old"],
    "case-old",
  );
  assert.equal(result.selectedId, "case-old");
  assert.deepEqual(result.addedIds, []);
});

test("removed selection falls back to newest remaining case", () => {
  const result = reconcileEvidenceSelection(
    ["case-new"],
    ["case-new", "case-deleted"],
    "case-deleted",
  );
  assert.equal(result.selectedId, "case-new");
});

test("empty evidence list safely clears selection", () => {
  const result = reconcileEvidenceSelection([], ["case-old"], "case-old");
  assert.equal(result.selectedId, null);
  assert.deepEqual(result.addedIds, []);
});
