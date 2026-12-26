import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../app/(tabs)/case.tsx", import.meta.url), "utf8");

test("the evidence intake has no cloud upload or AI request path", () => {
  assert.doesNotMatch(source, /import\s+.*supabase/i);
  assert.doesNotMatch(source, /functions\.invoke|storage\.from|fetch\s*\(/i);
  assert.match(source, /قفل خصوصية الأدلة \/ Evidence Privacy Lock/);
  assert.match(source, /لا يوجد رفع إلى Supabase أو Google Gemini/);
  assert.match(source, /ولا إرسال لإطارات أو صور إلى خادم خارجي/);
});

test("the picker accepts one video only", () => {
  assert.match(source, /mediaTypes:\s*\['videos'\]/);
  assert.match(source, /allowsMultipleSelection:\s*false/);
  assert.match(source, /selectionLimit:\s*1/);
});

test("the selected local video is previewed with the native Expo video player", () => {
  assert.match(source, /useVideoPlayer\(null\)/);
  assert.match(source, /player\.replaceAsync\(\{\s*uri:\s*asset\.uri/s);
  assert.match(source, /<VideoView[\s\S]*?player=\{player\}/);
  assert.match(source, /nativeControls/);
});

test("the device extracts a bounded local evidence sample", () => {
  assert.match(source, /generateThumbnailsAsync/);
  assert.match(source, /Math\.min\(6/);
  assert.match(source, /maxWidth: 640/);
  assert.match(source, /<Image[\s\S]*?source=\{frame\}/);
  assert.match(source, /ولا إرسال لإطارات أو صور إلى خادم خارجي/);
});

test("the UI does not claim referee analysis is already available", () => {
  assert.match(source, /استخراج الإطارات هو تجهيز للأدلة فقط/);
  assert.match(source, /لن نعرض نتيجة قبل بناء محرك التحليل واختباره على مقاطع حقيقية/);
  assert.doesNotMatch(source, /قرار تحكيمي نهائي|تحليل مكتمل|تقرير نهائي جاهز/);
});
