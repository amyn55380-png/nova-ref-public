import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type, x-request-id",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
  "Content-Type": "application/json",
};

Deno.serve(async (req: Request) => {
  const requestId = crypto.randomUUID();

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  return new Response(JSON.stringify({
    error: "Cloud evidence analysis is disabled by the NOVA REF local-only privacy policy.",
    code: "LOCAL_ONLY_PRIVACY_LOCK",
    request_id: requestId,
  }), {
    status: 410,
    headers: { ...corsHeaders, "X-Request-Id": requestId },
  });
});
