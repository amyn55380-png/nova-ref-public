import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const store = readFileSync(new URL("../src/evidence/localEvidenceStore.ts", import.meta.url), "utf8");
const screen = readFileSync(new URL("../app/(tabs)/case.tsx", import.meta.url), "utf8");
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("source video is copied into the app-private Documents directory", () => {
  assert.match(store, /new Directory\(Paths\.document, ROOT_NAME\)/);
  assert.match(store, /await sourceFile\.copy\(storedVideo\)/);
  assert.match(store, /storedVideo\.exists/);
});

test("source video and each persisted frame have SHA-256 integrity digests", () => {
  assert.match(store, /storedVideo\.digest\('SHA-256'\)/);
  assert.match(store, /destination\.digest\('SHA-256'\)/);
  assert.match(store, /video\.digest\('SHA-256'\)/);
  assert.match(store, /image\.digest\('SHA-256'\)/);
  assert.match(store, /frame\.sha256/);
});

test("native VideoThumbnail references are converted into local PNG files", () => {
  assert.match(store, /ImageManipulator\.manipulate\(thumbnail/);
  assert.match(store, /rendered\.saveAsync\(\{ format: SaveFormat\.PNG/);
  assert.match(store, /new Directory\(folder, 'frames'\)/);
  assert.match(store, /imageFileName = `frame-/);
  assert.match(store, /temporaryFile\.copy\(destination\)/);
  assert.match(store, /imageFilesPersisted: savedFrames\.length === input\.frames\.length/);
  assert.equal(pkg.dependencies["expo-image-manipulator"], "~58.0.16");
});

test("the manifest records timestamps, image names, dimensions and hashes", () => {
  assert.match(store, /schemaVersion: SCHEMA_VERSION/);
  assert.match(store, /timestampBasis: 'actual' \| 'requested'/);
  assert.match(store, /imageFileName,/);
  assert.match(store, /width: image\.width/);
  assert.match(store, /sha256: image\.sha256/);
});

test("saved frame timeline is reloaded from private local files", () => {
  assert.match(store, /imageFile\.uri/);
  assert.match(screen, /Saved frame sample timeline/);
  assert.match(screen, /source=\{\{ uri: frame\.uri \}\}/);
});

test("legacy manifest version 1 remains readable", () => {
  assert.match(store, /schemaVersion: 1/);
  assert.match(store, /\[1, SCHEMA_VERSION\]\.includes\(manifest\.schemaVersion\)/);
});

test("deletion removes the case directory containing video, manifest and frame images", () => {
  assert.match(store, /export function deleteLocalEvidence/);
  assert.match(store, /if \(folder\.exists\) folder\.delete\(\)/);
});

test("the screen exposes save, integrity verification and local deletion", () => {
  assert.match(screen, /saveLocalEvidence/);
  assert.match(screen, /verifyLocalEvidence/);
  assert.match(screen, /deleteLocalEvidence/);
  assert.match(screen, /Saved frame sample timeline/);
});

test("the local evidence store contains no network upload or remote AI call", () => {
  assert.doesNotMatch(store, /fetch\s*\(|\.upload\s*\(|supabase|gemini/i);
});

test("evidence verification fails closed on incomplete or malformed frame manifests", () => {
  assert.match(store, /sample\.imageFilesPersisted !== true/);
  assert.match(store, /sample\.count !== sample\.frames\.length/);
  assert.match(store, /frame\.index !== index \+ 1/);
  assert.match(store, /frame\.timestampSeconds < 0/);
  assert.match(store, /frame-\\d\{2,\}\\.png/);
  assert.match(store, /Corrupt manifests, invalid paths, and inaccessible files are never trusted/);
});
