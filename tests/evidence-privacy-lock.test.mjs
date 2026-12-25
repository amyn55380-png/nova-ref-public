import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../app/(tabs)/case.tsx", import.meta.url), "utf8");
const caseDetails = readFileSync(new URL("../app/case/[id].tsx", import.meta.url), "utf8");
const cloudFunction = readFileSync(new URL("../supabase/functions/analyze-case/index.ts", import.meta.url), "utf8");
const privacyMigration = readFileSync(new URL("../supabase/migrations/20261224000100_nova_ref_local_only_privacy_lock.sql", import.meta.url), "utf8");
const appConfig = JSON.parse(readFileSync(new URL("../app.json", import.meta.url), "utf8"));

test("Android app data is excluded from Google Drive backup and restore", () => {
  assert.equal(appConfig.expo.android.allowBackup, false);
});

test("the evidence intake has no cloud upload or AI request path", () => {
  assert.doesNotMatch(source, /import\\s+.*supabase/i);
  assert.doesNotMatch(source, /functions\\.invoke|storage\\.from|fetch\\s*\\(/i);
  assert.match(source, /قفل خصوصية الأدلة \\/ Evidence Privacy Lock/);
  assert.match(source, /لا يوجد رفع إلى Supabase أو Google Gemini/);
  assert.match(source, /ولا إرسال لإطارات أو صور إلى خادم خارجي/);
});

test("the picker accepts one video only", () => {
  assert.match(source, /mediaTypes:\\s*\\['videos'\\]/);
  assert.match(source, /allowsMultipleSelection:\\s*false/);
  assert.match(source, /selectionLimit:\\s*1/);
});

test("the selected local video is previewed with the native Expo video player", () => {
  assert.match(source, /useVideoPlayer\\(null\\)/);
  assert.match(source, /player\\.replaceAsync\\(\\{\\s*uri:\\s*asset\\.uri/s);
  assert.match(source, /<VideoView[\\s\\S]*?player=\\{player\\}/);
  assert.match(source, /nativeControls/);
});

test("the device extracts a bounded local evidence sample", () => {
  assert.match(source, /generateThumbnailsAsync/);
  assert.match(source, /maxSampleFrames = 48/);
  assert.match(source, /batchSize = 6/);
  assert.match(source, /maxWidth: 640/);
  assert.match(source, /<Image[\\s\\S]*?source=\\{frame\\}/);
  assert.match(source, /ولا إرسال لإطارات أو صور إلى خادم خارجي/);
});

test("the UI does not claim referee analysis is already available", () => {
  assert.match(source, /استخراج الإطارات هو تجهيز للأدلة فقط/);
  assert.match(source, /لن نعرض نتيجة قبل بناء محرك التحليل واختباره على مقاطع حقيقية/);
  assert.doesNotMatch(source, /قرار تحكيمي نهائي|تحليل مكتمل|تقرير نهائي جاهز/);
});

test("legacy case details cannot download remote media or invoke cloud AI", () => {
  assert.doesNotMatch(caseDetails, /functions\\.invoke|createSignedUrl|consent_to_google_gemini|grantConsentAndAnalyze|retryAnalysis/);
  assert.match(caseDetails, /LOCAL-ONLY PRIVACY LOCK/);
});

test("legacy Edge Function fails closed before any network or database operation", () => {
  const handler = cloudFunction.slice(cloudFunction.indexOf("Deno.serve(async"));
  assert.match(handler, /LOCAL_ONLY_PRIVACY_LOCK/);
  assert.match(handler, /status: 410/);
  assert.doesNotMatch(cloudFunction, /generativelanguage\\.googleapis\\.com|createClient|storage\\.from|fetchGemini/);
});

test("the database worker schedule is removed by the privacy migration", () => {
  assert.match(privacyMigration, /cron\\.unschedule/);
  assert.match(privacyMigration, /local_only_privacy_lock/);
});
