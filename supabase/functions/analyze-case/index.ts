const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Deliberate privacy kill-switch: no request body is read, no evidence is
  // downloaded from Storage, no queue item is claimed, and no external AI
  // provider is contacted. NOVA REF evidence processing is local-only.
  return new Response(JSON.stringify({
    error: "REMOTE_MEDIA_ANALYSIS_DISABLED",
    message_ar: "تم إيقاف التحليل السحابي نهائياً لهذا المسار. تبقى ملفات الفيديو والصور على الجهاز فقط.",
    message_en: "Remote media analysis is disabled. Video and image evidence must remain on the user's device.",
  }), {
    status: 410,
    headers: corsHeaders,
  });
});
