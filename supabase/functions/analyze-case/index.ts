import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.4";

const CONSENT_VERSION = "nova-ref-google-gemini-evidence-v3";
const MAX_BYTES = 50 * 1024 * 1024;
const MODEL_DEFAULT = "gemini-3.8-flash";

async function fetchGeminiWithRetry(url: string, init: RequestInit, maxAttempts = 4): Promise<Response> {
  let lastResponse: Response | null = null;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const response = await fetch(url, init);
    if (response.ok || ![429, 500, 502, 503, 504].includes(response.status)) return response;
    lastResponse = response;
    const retryAfter = response.headers.get("retry-after");
    // A quota 429 without Retry-After is usually a hard quota gate; do not burn more requests.
    if (response.status === 429 && !retryAfter) return response;
    if (attempt < maxAttempts - 1) {
      const seconds = Number(retryAfter);
      const delayMs = Number.isFinite(seconds) && seconds > 0
        ? Math.min(seconds * 1000, 10000)
        : Math.min(1000 * (2 ** attempt), 8000);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
  return lastResponse!;
}

Deno.serve(async (req: Request) => {
  const requestId = crypto.randomUUID();
  const origin = req.headers.get("Origin");
  const allowedOrigins = (Deno.env.get("ALLOWED_ORIGIN") ?? "*").split(",").map(v => v.trim()).filter(Boolean);
  const cors: Record<string,string> = {
    "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type, x-request-id",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    "Access-Control-Expose-Headers": "X-Request-Id",
    "Vary": "Origin"
  };
  if (origin && allowedOrigins.includes("*")) cors["Access-Control-Allow-Origin"] = "*";
  else if (origin && allowedOrigins.includes(origin)) cors["Access-Control-Allow-Origin"] = origin;

  const respond = (body: Record<string,unknown>, status = 200) =>
    new Response(JSON.stringify({...body, request_id: requestId}), {
      status, headers: {...cors, "Content-Type":"application/json", "Cache-Control":"no-store", "X-Request-Id":requestId}
    });

  if (req.method === "OPTIONS") return new Response(null,{status:204,headers:cors});
  if (req.method !== "POST") return respond({error:"Method not allowed"},405);

  // NOVA REF local-only privacy lock: no video, frame, or derived evidence may be sent to cloud AI.
  // Keep this server-side fail-closed guard until a separately reviewed local-only worker replaces this legacy endpoint.
  return respond({error:"Cloud evidence analysis is disabled by the NOVA REF local-only privacy policy.",code:"LOCAL_ONLY_PRIVACY_LOCK"},410);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return respond({error:"Unauthorized"},401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  // Free-first hard lock: do not accept a paid-model override from environment variables.
  const model = MODEL_DEFAULT;
  if (!supabaseUrl || !anonKey || !serviceKey || !geminiKey) {
    return respond({error:"Server configuration incomplete. Set SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY and GEMINI_API_KEY as Edge Function secrets."},503);
  }

  const admin = createClient(supabaseUrl, serviceKey, {auth:{persistSession:false,autoRefreshToken:false}});
  let userId = "";
  let caseId = "";
  let caseRow: any = null;
  let runId: string | null = null;
  let workerMessageId: number | null = null;
  let workerReadCt = 0;
  let isWorker = false;
  let temporaryGeminiFiles: string[] = [];

  try {
    const body = await req.json().catch(()=>null);
    if (!body || typeof body !== "object") return respond({error:"Invalid request body."},400);
    const bearerToken = authHeader.slice("Bearer ".length);

    if (body.worker === true) {
      isWorker = true;
      const {data:workerAuthorized,error:workerAuthError} = await admin.rpc("verify_nova_ref_analysis_worker_token",{p_token:bearerToken});
      if (workerAuthError || workerAuthorized !== true) return respond({error:"Unauthorized worker request."},401);
      const {data:jobs,error:claimError} = await admin.rpc("claim_nova_ref_analysis_job");
      if (claimError) throw new Error("Could not claim an analysis queue job.");
      const job = Array.isArray(jobs) ? jobs[0] : null;
      if (!job) return respond({ok:true,processed:0},200);
      const message = job.message ?? {};
      caseId = String(message.case_id ?? "");
      userId = String(message.user_id ?? "");
      runId = String(message.analysis_run_id ?? "");
      workerMessageId = Number(job.msg_id);
      workerReadCt = Number(job.read_ct ?? 0);
      if (![caseId,userId,runId].every(v=>/^[0-9a-f-]{36}$/i.test(v)) || !Number.isSafeInteger(workerMessageId)) {
        if (Number.isSafeInteger(workerMessageId)) await admin.rpc("archive_nova_ref_analysis_job",{p_msg_id:workerMessageId});
        throw new Error("Queue message failed schema validation and was archived.");
      }
      if (workerReadCt > 3) {
        await admin.from("analysis_runs").update({status:"failed",error_code:"queue_retry_limit_exceeded",finished_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",runId).eq("case_id",caseId).eq("user_id",userId);
        await admin.rpc("archive_nova_ref_analysis_job",{p_msg_id:workerMessageId});
        return respond({ok:false,processed:0,error:"Analysis job exceeded the retry limit."},200);
      }
      const {data:ownerData,error:ownerError} = await admin.auth.admin.getUserById(userId);
      if (ownerError || !ownerData.user) throw new Error("Analysis owner account could not be verified.");
      const ownerMetadata = ownerData.user.user_metadata ?? {};
      if (ownerMetadata.age_confirmed_18_plus !== true || ownerMetadata.professional_use_confirmed !== true) {
        throw new Error("The account no longer satisfies the required age and professional-use confirmations.");
      }
      const {data:ownedCase,error:ownedCaseError} = await admin.from("referee_cases")
        .select("id,created_by,title,competition,season,match_date,minute,incident_type,incident_description,match_context,status,ai_processing_consent_at,ai_processing_consent_version")
        .eq("id",caseId).eq("created_by",userId).single();
      if (ownedCaseError || !ownedCase) throw new Error("Queued case no longer exists or is not owned by the requesting user.");
      if (!ownedCase.ai_processing_consent_at || ownedCase.ai_processing_consent_version !== CONSENT_VERSION) {
        throw new Error("The case does not have the required current external-AI processing consent.");
      }
      caseRow = ownedCase;
      const {data:existingRun,error:existingRunError} = await admin.from("analysis_runs")
        .select("status").eq("id",runId).eq("case_id",caseId).eq("user_id",userId).maybeSingle();
      if (existingRunError) throw new Error("Could not verify the queued analysis run state.");
      if (!existingRun || existingRun.status === "failed") {
        await admin.rpc("archive_nova_ref_analysis_job",{p_msg_id:workerMessageId});
        return respond({ok:true,processed:0,run_id:runId,skipped:"run_missing_or_failed"},200);
      }
      if (existingRun.status === "succeeded") {
        const {error:alreadyDoneAckError} = await admin.rpc("complete_nova_ref_analysis_job",{p_msg_id:workerMessageId});
        if (alreadyDoneAckError) throw new Error("Could not acknowledge an already completed analysis job.");
        return respond({ok:true,processed:0,run_id:runId,skipped:"already_succeeded"},200);
      }
      const {error:runStartError} = await admin.from("analysis_runs").update({
        status:"processing",started_at:new Date().toISOString(),updated_at:new Date().toISOString()
      }).eq("id",runId).eq("case_id",caseId).eq("user_id",userId).in("status",["queued","processing"]);
      if (runStartError) throw new Error("Could not mark the queued analysis run as processing.");
    } else {
      const userClient = createClient(supabaseUrl, anonKey, {
        global:{headers:{Authorization:authHeader}},
        auth:{persistSession:false,autoRefreshToken:false}
      });
      const {data:userData,error:userError} = await userClient.auth.getUser();
      if (userError || !userData.user) return respond({error:"Unauthorized"},401);
      const userMetadata = userData.user.user_metadata ?? {};
      if (userMetadata.age_confirmed_18_plus !== true || userMetadata.professional_use_confirmed !== true) {
        return respond({error:"Your account must record 18+ age confirmation and professional/business refereeing use before Gemini API access."},403);
      }
      userId = userData.user.id;
      if (body.consent_to_google_gemini !== true) return respond({error:"Explicit Gemini processing consent is required."},403);
      if (body.age_confirmed_18_plus !== true || body.professional_use_confirmed !== true) return respond({error:"Gemini API access requires an 18+ user and professional or business refereeing use."},403);
      if (body.probe_only === true) {
        const probeResponse = await fetchGeminiWithRetry("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent", {
          method:"POST",
          headers:{"Content-Type":"application/json","x-goog-api-key":geminiKey},
          body:JSON.stringify({contents:[{role:"user",parts:[{text:"Reply with READY only."}]}],generationConfig:{maxOutputTokens:8}})
        });
        if (!probeResponse.ok) {
          const providerBody = await probeResponse.json().catch(()=>({}));
          const providerMessage = String(providerBody?.error?.message ?? "Gemini provider rejected the readiness request.").slice(0,300);
          return respond({ok:false,model_accessible:false,model,provider_status:probeResponse.status,provider_message:providerMessage},502);
        }
        return respond({ok:true,model_accessible:true,model},200);
      }
      caseId = String(body.case_id ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(caseId)) return respond({error:"Invalid case_id"},400);
      const {data:ownedCase,error:caseError} = await admin.from("referee_cases")
        .select("id,created_by,title,competition,season,match_date,minute,incident_type,incident_description,match_context,status")
        .eq("id",caseId).eq("created_by",userId).single();
      if (caseError || !ownedCase) return respond({error:"Case not found"},404);
      caseRow = ownedCase;
      // Reject empty or invalid evidence before creating a durable queue job.
      // This server-side check also protects retries initiated from case details.
      const {data:preflightEvidence,error:preflightEvidenceError} = await admin.from("case_evidence")
        .select("id,mime_type,size_bytes")
        .eq("case_id",caseId).eq("created_by",userId);
      if (preflightEvidenceError) return respond({error:"Could not verify uploaded evidence before queueing analysis."},500);
      if (!preflightEvidence?.length) return respond({error:"No uploaded image or video evidence is attached to this case. Upload evidence before starting analysis."},422);
      if (preflightEvidence.length > 4) return respond({error:"A maximum of four evidence files can be analyzed per case."},422);
      const supportedEvidenceMimeTypes = ["video/mp4","video/quicktime","video/webm","image/jpeg","image/png","image/webp"];
      if (preflightEvidence.some((item:any)=>!supportedEvidenceMimeTypes.includes(String(item.mime_type)))) {
        return respond({error:"One or more evidence files have an unsupported media type."},415);
      }
      const preflightTotalBytes = preflightEvidence.reduce((sum:number,item:any)=>sum+Number(item.size_bytes??0),0);
      if (!Number.isSafeInteger(preflightTotalBytes) || preflightTotalBytes < 1 || preflightTotalBytes > MAX_BYTES) {
        return respond({error:"Combined evidence size is invalid or exceeds the 50 MB analysis limit."},413);
      }
      const consentAt = new Date().toISOString();
      const {error:consentError} = await admin.from("referee_cases")
        .update({ai_processing_consent_at:consentAt,ai_processing_consent_version:CONSENT_VERSION})
        .eq("id",caseId).eq("created_by",userId);
      if (consentError) return respond({error:"Could not persist AI processing consent"},500);
      const staleBefore = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const {error:staleRunError} = await admin.from("analysis_runs")
        .update({status:"failed",error_code:"stale_run_recovered_after_worker_timeout",finished_at:consentAt,updated_at:consentAt})
        .eq("case_id",caseId).eq("user_id",userId).eq("status","processing")
        .lt("started_at",staleBefore);
      if (staleRunError) return respond({error:"Could not recover a stale analysis run safely."},500);
      const {error:staleQueuedError} = await admin.from("analysis_runs")
        .update({status:"failed",error_code:"stale_queued_run_recovered",finished_at:consentAt,updated_at:consentAt})
        .eq("case_id",caseId).eq("user_id",userId).eq("status","queued")
        .lt("created_at",staleBefore);
      if (staleQueuedError) return respond({error:"Could not recover a stale queued analysis run safely."},500);
      const {data:run,error:runError} = await admin.from("analysis_runs")
        .insert({case_id:caseId,user_id:userId,status:"queued",model,prompt_version:"nova-ref-evidence-fusion-v6"})
        .select("id").single();
      if (runError || !run) return respond({error:runError?.code==="23505"?"An analysis is already queued or running for this case.":"Could not register analysis run.",provider_code:runError?.code??null},runError?.code==="23505"?409:500);
      runId = run.id;
      const {error:enqueueError} = await admin.rpc("enqueue_nova_ref_analysis_job",{
        p_case_id:caseId,p_user_id:userId,p_analysis_run_id:runId,p_request_id:requestId
      });
      if (enqueueError) {
        await admin.from("analysis_runs").update({status:"failed",error_code:"queue_enqueue_failed",finished_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",runId);
        throw new Error("Could not add the analysis to the durable queue. No video was sent to Gemini.");
      }
      return respond({ok:true,queued:true,run_id:runId,model,queue:"supabase-pgmq"},202);
    }

      const {data:evidence,error:evidenceError} = await admin.from("case_evidence")
        .select("id,storage_path,original_filename,mime_type,size_bytes")
        .eq("case_id",caseId).eq("created_by",userId).order("created_at",{ascending:true});
      if (evidenceError) throw new Error("Could not load private evidence metadata.");
      if (!evidence?.length) throw new Error("No uploaded evidence is attached to this case.");
      if (evidence.length > 4) throw new Error("A maximum of four evidence files can be analyzed per case.");
      const totalBytes = evidence.reduce((sum,e)=>sum+Number(e.size_bytes??0),0);
      if (totalBytes > MAX_BYTES) throw new Error("Combined evidence exceeds the 50 MB analysis limit. Compress the videos and retry.");
  
      const passagesResult = await admin.from("official_source_passages")
        .select("id,source_id,law_number,section_ref,page_number,language,passage_text,official_sources!inner(publisher,title,canonical_url,edition,is_active,content_rights_status,ingestion_status)")
        .eq("is_verified",true).eq("official_sources.is_active",true);
      if (passagesResult.error) throw new Error("Could not load verified official law passages.");
      // An active source is not sufficient: legal text is usable only when rights and ingestion status are explicitly cleared.
      const passages = (passagesResult.data ?? []).filter((p:any)=>{
        const source = Array.isArray(p.official_sources) ? p.official_sources[0] : p.official_sources;
        return !!source &&
          ["licensed","public_domain","authorized_api"].includes(String(source.content_rights_status ?? "")) &&
          source.ingestion_status === "ready";
      });
      // Expose official edition metadata as outbound references only. These records are
      // intentionally not treated as licensed passage text and cannot ground legal conclusions.
      const seasonText = String(caseRow.season ?? "");
      const seasonMatch = seasonText.match(/^(\d{4})\/(\d{2}|\d{4})$/);
      const seasonEdition = seasonMatch ? seasonMatch[1] + "/" + seasonMatch[2].slice(-2) : null;
      const matchDate = String(caseRow.match_date ?? "").slice(0,10);
      const matchDateMs = matchDate ? Date.parse(matchDate + "T00:00:00Z") : Number.NaN;
      const effectiveEditions = [
        {edition:"2026/27",effective:"2026-07-01"},
        {edition:"2025/26",effective:"2025-07-01"},
        {edition:"2024/25",effective:"2024-07-01"},
        {edition:"2023/24",effective:"2023-07-01"}
      ];
      const dateEdition = Number.isFinite(matchDateMs)
        ? effectiveEditions.find(item=>matchDateMs>=Date.parse(item.effective+"T00:00:00Z"))?.edition ?? null
        : null;
      const requestedEdition = dateEdition ?? seasonEdition;
      const editionSelectionBasis = dateEdition ? "match_date_default_competition_adoption_unverified" : seasonEdition ? "season_fallback_provisional" : "unresolved";
      // Only passages from the case's selected IFAB edition and supported report languages
      // may ground this analysis. Never mix historical editions or unrelated source years.
      const sourceSnapshot = requestedEdition ? passages
        .filter((p:any)=>{
          const source = Array.isArray(p.official_sources) ? p.official_sources[0] : p.official_sources;
          return !!source && source.edition === requestedEdition && ["ar","en"].includes(String(p.language));
        })
        .map((p:any)=>{
          const source = Array.isArray(p.official_sources) ? p.official_sources[0] : p.official_sources;
          return {
            passage_id:p.id,source_id:p.source_id,law_number:p.law_number,section_ref:p.section_ref,
            page_number:p.page_number,language:p.language,passage_text:p.passage_text,source
          };
        }) : [];
      let officialReferenceLinks: Record<string,unknown>[] = [];
      if (requestedEdition) {
        const {data:sourceRows,error:sourceRowsError} = await admin.from("official_sources")
          .select("slug,publisher,title,canonical_url,edition,content_rights_status,ingestion_status")
          .eq("edition",requestedEdition)
          .eq("publisher","The International Football Association Board (IFAB)");
        if (sourceRowsError) throw new Error("Could not load official IFAB edition references.");
        officialReferenceLinks = (sourceRows ?? []).map((source:any)=>({
          slug:source.slug,
          publisher:source.publisher,
          title:source.title,
          canonical_url:source.canonical_url,
          edition:source.edition,
          rights_status:source.content_rights_status,
          ingestion_status:source.ingestion_status,
          reference_type:"metadata_only_external_link",
          selection_basis:editionSelectionBasis,
          legal_text_reproduced:false
        }));
      }
      // IFAB Circular 28 permits some competitions to implement the 2024/25
      // changes before 1 July 2024. Link the circular for that transition window,
      // but never assume the competition actually adopted the changes.
      if (matchDate >= "2024-03-21" && matchDate < "2024-07-01") {
        const {data:circular,error:circularError} = await admin.from("official_sources")
          .select("slug,publisher,title,canonical_url,edition,content_rights_status,ingestion_status")
          .eq("slug","ifab-circular-28-2024-en").maybeSingle();
        if (circularError) throw new Error("Could not load IFAB Circular 28 adoption notice.");
        if (circular) officialReferenceLinks.push({
          slug:circular.slug,
          publisher:circular.publisher,
          title:circular.title,
          canonical_url:circular.canonical_url,
          edition:circular.edition,
          rights_status:circular.content_rights_status,
          ingestion_status:circular.ingestion_status,
          reference_type:"competition_adoption_notice",
          selection_basis:"competition_specific_implementation_must_be_verified",
          legal_text_reproduced:false
        });
      }
      const evidenceParts: Record<string,unknown>[] = [];
      const evidenceDetails: Record<string,unknown>[] = [];
      let downloadedBytes = 0;
  
      for (const item of evidence) {
        if (!["video/mp4","video/quicktime","video/webm","image/jpeg","image/png","image/webp"].includes(item.mime_type)) continue;
        const {data:blob,error:downloadError} = await admin.storage.from("case-evidence").download(item.storage_path);
        if (downloadError || !blob) throw new Error("Could not retrieve evidence from private storage.");
        const bytes = new Uint8Array(await blob.arrayBuffer());
        downloadedBytes += bytes.byteLength;
        if (downloadedBytes > MAX_BYTES) throw new Error("Downloaded evidence exceeds the 50 MB analysis limit.");
        const hashBuffer = await crypto.subtle.digest("SHA-256",bytes);
        const sha256 = Array.from(new Uint8Array(hashBuffer)).map(v=>v.toString(16).padStart(2,"0")).join("");
        await admin.from("case_evidence").update({sha256_hash:sha256,hashed_at:new Date().toISOString()}).eq("id",item.id).eq("created_by",userId);
  
        const init = await fetch("https://generativelanguage.googleapis.com/upload/v1beta/files",{
          method:"POST",
          headers:{
            "x-goog-api-key":geminiKey,
            "X-Goog-Upload-Protocol":"resumable",
            "X-Goog-Upload-Command":"start",
            "X-Goog-Upload-Header-Content-Length":String(bytes.byteLength),
            "X-Goog-Upload-Header-Content-Type":item.mime_type,
            "Content-Type":"application/json"
          },
          body:JSON.stringify({file:{display_name:"nova-ref-"+caseId+"-"+item.id}})
        });
        if (!init.ok) throw new Error("Gemini evidence upload initialization failed (HTTP "+init.status+").");
        const uploadUrl = init.headers.get("x-goog-upload-url");
        if (!uploadUrl) throw new Error("Gemini did not return a resumable upload URL.");
        const uploaded = await fetch(uploadUrl,{
          method:"POST",
          headers:{"Content-Length":String(bytes.byteLength),"X-Goog-Upload-Offset":"0","X-Goog-Upload-Command":"upload, finalize"},
          body:bytes
        });
        if (!uploaded.ok) throw new Error("Gemini evidence upload failed (HTTP "+uploaded.status+").");
        const uploadJson = await uploaded.json();
        const file = uploadJson.file ?? uploadJson;
        const fileName = String(file.name ?? "");
        if (!fileName || !file.uri) throw new Error("Gemini returned incomplete file metadata.");
        temporaryGeminiFiles.push(fileName);
        let state = String(file.state ?? "");
        for (let attempt=0; state!=="ACTIVE" && state!=="FAILED" && attempt<10; attempt++) {
          await new Promise(resolve=>setTimeout(resolve,3000));
          const status = await fetch("https://generativelanguage.googleapis.com/v1beta/"+fileName,{headers:{"x-goog-api-key":geminiKey}});
          if (!status.ok) throw new Error("Could not verify Gemini file processing status.");
          const meta = await status.json();
          state = String(meta.state ?? "");
          if (state==="FAILED") throw new Error("Gemini could not process one of the evidence files.");
          if (state==="ACTIVE") {file.uri=meta.uri;file.mimeType=meta.mimeType ?? item.mime_type;}
        }
        if (state!=="ACTIVE") throw new Error("Gemini file processing timed out. Try a shorter clip.");
        const part:Record<string,unknown> = {fileData:{mimeType:file.mimeType ?? item.mime_type,fileUri:file.uri}};
        if (item.mime_type.startsWith("video/")) part.videoMetadata = {fps:2.0};
        evidenceParts.push(part);
        evidenceDetails.push({
          evidence_id:item.id,file_name:item.original_filename,mime_type:item.mime_type,size_bytes:bytes.byteLength,
          sha256,integrity_note:"SHA-256 fingerprint of bytes read from NOVA REF private storage; this does not independently prove original capture authenticity."
        });
      }
      if (!evidenceParts.length) throw new Error("No supported evidence files were available for analysis.");
  
      const analysisMode = sourceSnapshot.length ? "official_grounded" : "editorial_preliminary";
      const prompt = [
        "You are NOVA REF, an evidence-led football refereeing video analysis assistant.",
        "Analyze the attached match video(s) and/or images. Treat different videos as separate camera views unless synchronization is clearly proven. Never invent timestamps, player identity, ball contact, offside lines, laws, sources, or referee communications.",
        "Separate directly visible evidence, user-reported context, assumptions, missing evidence, technical reasoning, and official-law reasoning.",
        "Official-law statements may only cite the supplied verified official passages. If none are supplied, state that the applicable official law text was unavailable and give only a preliminary editorial assessment.",
        "Use only passages supplied for the selected case edition. If Arabic and English official wording differs, treat the English text as authoritative and disclose the discrepancy; do not silently merge conflicting wording.",
        "Do not claim VAR-grade frame accuracy or geometric offside measurement from ordinary footage. Explain camera angle, frame sampling, occlusion, and resolution limitations. Do not issue an official referee decision.",
        "Return valid JSON with keys summary_ar, summary_en, technical_analysis_ar, technical_analysis_en, geometry_analysis_ar, geometry_analysis_en, offside_analysis_ar, offside_analysis_en, legal_analysis_ar, legal_analysis_en, correct_restart_ar, correct_restart_en, key_moment_timestamp, camera_limitations_ar, camera_limitations_en, uncertainty_ar, uncertainty_en, applicable_law_ar, applicable_law_en, video_observations (array of file_name,timestamp,observation,visibility), image_observations (array), facts_assumed (array), missing_evidence (array), reasoning_ar (array), reasoning_en (array), outcome_ar, outcome_en, confidence (low|medium|high), citations (array of passage_id,law_number,section_ref,page_number), disclaimer_ar, disclaimer_en.",
        "For geometry and offside, state only what the actual footage supports. If the camera angle, frame rate, calibration, or visibility cannot support a defensible measurement, explicitly say measurement is unavailable; never invent coordinates, lines, distances, or frame-accurate timestamps.",
        "For each video observation, use a timestamp only when it can be read from the video timeline; otherwise set timestamp to 'غير محدد / unavailable'.",
        "For legal citations, return the exact passage_id from the supplied verified passage list. Never construct a law number, section, page, title, or URL from memory.",
        analysisMode==="editorial_preliminary" ? "No verified official law passages are supplied. Confidence must be low; citations must be empty; outcome must be marked preliminary." : "Cite only the exact supplied verified official passages.",
        "CASE CONTEXT: "+JSON.stringify({title:caseRow.title,competition:caseRow.competition,minute:caseRow.minute,match_context:caseRow.match_context,incident_description:caseRow.incident_description}),
        "VERIFIED OFFICIAL PASSAGES: "+JSON.stringify(sourceSnapshot),
        "OFFICIAL EDITION REFERENCE METADATA (links only; not licensed passage text): "+JSON.stringify(officialReferenceLinks),
        "EVIDENCE METADATA: "+JSON.stringify(evidenceDetails)
      ].join("\n\n");
  
      const generation = await fetchGeminiWithRetry("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{
        method:"POST",
        headers:{"Content-Type":"application/json","x-goog-api-key":geminiKey},
        body:JSON.stringify({contents:[{role:"user",parts:[...evidenceParts,{text:prompt}]}],generationConfig:{responseMimeType:"application/json",temperature:0.1}})
      });
      if (!generation.ok) {
        const detail = (await generation.text()).slice(0,500);
        throw new Error("Gemini analysis request failed (HTTP "+generation.status+"): "+detail);
      }
      const generated = await generation.json();
      const raw = generated?.candidates?.[0]?.content?.parts?.map((p:any)=>p.text??"").join("");
      if (!raw) throw new Error("Gemini returned no analysis text.");
      let result:Record<string,any>;
      try {result=JSON.parse(raw);} catch { throw new Error("Gemini response was not valid JSON.");}
      for (const key of ["summary_ar","summary_en","outcome_ar","outcome_en"]) {
        if (typeof result[key] !== "string") throw new Error("Gemini response schema validation failed.");
      }
      if (!Array.isArray(result.video_observations)) result.video_observations=[];
      if (!Array.isArray(result.image_observations)) result.image_observations=[];
      if (!Array.isArray(result.missing_evidence)) result.missing_evidence=[];
      if (!Array.isArray(result.reasoning_ar)) result.reasoning_ar=[];
      if (!Array.isArray(result.reasoning_en)) result.reasoning_en=[];
      if (!Array.isArray(result.facts_assumed)) result.facts_assumed=[];
      if (!Array.isArray(result.citations)) result.citations=[];
      if (!["low","medium","high"].includes(result.confidence)) result.confidence="low";
      // Model self-reported confidence is not statistically calibrated. Reserve "high"
      // for a qualified human review; AI-only output is capped at medium.
      if (result.confidence === "high") result.confidence = "medium";
      result.confidence_calibration = "AI self-reported confidence is uncalibrated; high confidence requires qualified human review.";
    const incidentKey = [caseRow.incident_type,caseRow.title,caseRow.incident_description].filter(Boolean).join(" ").toLowerCase();
    const isOffsideCase = incidentKey.includes("offside") || incidentKey.includes("تسلل");
    result.geometry_integrity = {
      status: isOffsideCase ? "not_calibrated" : "not_applicable",
      offside_line_verified: false,
      metric_measurements_available: false,
      calibration_method: "none",
      note_ar: isOffsideCase
        ? "بوابة النزاهة الهندسية: لا يوجد في النسخة الحالية مسار معايرة وتتبع مكاني موثوق متعدد الإطارات؛ لذلك لا نعتمد خط تسلل أو إحداثيات أو مسافات، ولا نصدر حكم تسلل قاطع."
        : "لا توجد قياسات هندسية معتمدة ضمن هذه الحالة.",
      note_en: isOffsideCase
        ? "Geometry integrity gate: this build has no validated multi-frame camera calibration and tracking pipeline. No offside line, coordinates, or metric distances are verified; a conclusive offside verdict is withheld."
        : "No verified geometric measurements are provided for this incident."
    };

      if (!sourceSnapshot.length) {
        result.confidence="low";
        result.citations=[];
        result.analysis_mode="editorial_preliminary";
        result.official_law_status="no_verified_official_passages";
        result.outcome_ar="نتيجة أولية غير رسمية؛ لم يتوفر نص قانون رسمي موثّق لهذه الواقعة.";
        result.outcome_en="Preliminary, non-official assessment; no verified official law passage was available.";
      } else {
        result.analysis_mode="official_grounded";
        result.official_law_status="verified_passages_supplied";
      }
      result.summary=result.summary_ar;
      result.applicable_law=result.applicable_law_ar ?? "لم يتوفر نص قانون رسمي موثّق.";
      result.technical_analysis=result.technical_analysis_ar ?? "لم تتوفر أدلة كافية لإجراء تحليل فني تفصيلي.";
      result.geometry_analysis=result.geometry_analysis_ar ?? "لا يمكن إجراء قياس هندسي موثوق من الأدلة المتاحة.";
      result.offside_analysis=result.offside_analysis_ar ?? "لم تتوفر أدلة هندسية كافية لإثبات أو نفي التسلل.";
      result.legal_analysis=result.legal_analysis_ar ?? "لم يتوفر نص قانون رسمي موثّق.";
      result.correct_restart=result.correct_restart_ar ?? "غير محدد من الأدلة المتاحة.";
      result.key_moment=result.key_moment_timestamp ?? "غير محدد";
      result.camera_limitations=result.camera_limitations_ar ?? "لم يتم تحديد قيود الكاميرا.";
      result.uncertainty=result.uncertainty_ar ?? "لا يمكن تحديد مستوى عدم اليقين بدقة من البيانات المتاحة.";
      result.reasoning=result.reasoning_ar;
      result.outcome=result.outcome_ar;
      result.disclaimer=result.disclaimer_ar;
      // Expose media processing status from files actually sent to the model.
      const processedVideos = evidenceDetails.filter((item:any)=>String(item.mime_type).startsWith("video/"));
      result.video_analysis_status = processedVideos.length ? "video_processed" : "no_video";
      result.video_sampling_fps = processedVideos.length ? 2.0 : null;
      result.video_timestamp_precision = processedVideos.length ? "sampled_estimated" : "not_applicable";
      result.video_sampling_note_ar = processedVideos.length
        ? "معدل أخذ العينات المهيأ في طلب التحليل هو 2 إطار/ثانية. هذه مراجعة عينات وليست مراجعة إطارًا بإطار؛ قد تفوت التلامسات السريعة واللحظات العابرة، ولا تصلح وحدها لإثبات توقيت لحظة لعب الكرة أو خطأ تحكيمي دقيق."
        : "لا يوجد فيديو ضمن الأدلة التي أُرسلت للتحليل.";
      result.video_sampling_note_en = processedVideos.length
        ? "The configured video sampling rate is 2 frames per second. This is sampled review, not frame-by-frame analysis; brief contacts and transient events may be missed, so it cannot independently establish the exact ball-played moment or a precise refereeing infringement."
        : "No video was included in the evidence submitted for analysis.";
      result.video_filenames = processedVideos.map((item:any)=>item.file_name);
      result.image_analysis_status = evidenceDetails.some((item:any)=>String(item.mime_type).startsWith("image/")) ? "images_processed" : "no_images";
      result.image_filenames = evidenceDetails.filter((item:any)=>String(item.mime_type).startsWith("image/")).map((item:any)=>item.file_name);
      // Model-generated citations are untrusted: accept only exact passage IDs from the verified source snapshot.
      const verifiedPassages = new Map(sourceSnapshot.map((p:any)=>[String(p.passage_id),p]));
      result.citations = (Array.isArray(result.citations) ? result.citations : []).flatMap((citation:any)=>{
        if (!citation || typeof citation.passage_id !== "string") return [];
        const passage:any = verifiedPassages.get(citation.passage_id);
        if (!passage) return [];
        return [{
          passage_id: passage.passage_id,
          law_number: passage.law_number,
          section_ref: passage.section_ref,
          page_number: passage.page_number,
          source_title: passage.source?.title ?? "IFAB official source",
          source_url: passage.source?.canonical_url ?? "",
          pinpoint: [passage.law_number ? "Law "+passage.law_number : "", passage.section_ref ?? "", passage.page_number ? "p. "+passage.page_number : ""].filter(Boolean).join(" · ")
        }];
      });
      if (!sourceSnapshot.length) {
        result.legal_analysis_ar = "لا يتوفر نص قانون رسمي موثّق ومسموح باستخدامه لهذه الواقعة.";
        result.legal_analysis_en = "No verified and permitted official law text is available for this incident.";
        result.legal_analysis = result.legal_analysis_ar;
        result.applicable_law = result.legal_analysis_ar;
      }
      if (isOffsideCase) {
        result.geometry_analysis_ar = result.geometry_integrity.note_ar;
        result.geometry_analysis_en = result.geometry_integrity.note_en;
        result.geometry_analysis = result.geometry_integrity.note_ar;
        result.offside_analysis_ar = "النتيجة غير حاسمة هندسيًا. يمكن عرض الملاحظات المرئية فقط، لكن تحديد لحظة لعب الكرة وموضع المهاجم وآخر ثاني مدافع وخط التسلل يحتاج إلى معايرة وتتبع موثوق غير متصلين حاليًا.";
        result.offside_analysis_en = "Geometrically inconclusive. Only qualitative visual observations may be shown; establishing the ball-played frame, attacker position, second-last opponent, and offside line requires a validated calibration/tracking pipeline that is not connected in this build.";
        result.offside_analysis = result.offside_analysis_ar;
        result.measurements = [];
        result.offside_line = "غير متاح — لا توجد معايرة هندسية موثوقة / Unavailable — no validated calibration";
        result.second_last_opponent = "غير قابل للتحقق من الأدلة الحالية / Not verifiable";
        result.key_moment_timestamp = "غير محدد — لا توجد دقة إطار موثقة / Unverified";
        result.key_moment = result.key_moment_timestamp;
        result.outcome_ar = "غير حاسم — لا تتوفر أدلة هندسية كافية لتأكيد أو نفي التسلل.";
        result.outcome_en = "Inconclusive — insufficient calibrated geometric evidence to confirm or rule out offside.";
        result.outcome = result.outcome_ar;
        result.decision_status = "inconclusive_insufficient_geometry";
        result.confidence = "low";
        result.confidence_calibration = "Offside geometry is not calibrated or independently verified; AI-only confidence is low.";
      }
      result.source_edition=requestedEdition;
      result.source_edition_selection_basis=editionSelectionBasis;
      result.competition_adoption_verified=false;
      result.match_date=matchDate||null;
      result.official_reference_links=officialReferenceLinks;
      result.evidence_integrity=evidenceDetails;
      result.model=model;
      result.prompt_version="nova-ref-evidence-fusion-v6";
      result.disclaimer_ar="تحليل مساعد وليس قرارًا تحكيميًا رسميًا. يجب مراجعة الأدلة بصريًا بواسطة مختص.";
      result.disclaimer_en="Advisory analysis, not an official referee decision. A qualified reviewer should inspect the evidence.";
  
      const {error:analysisSaveError} = await admin.from("case_analyses").insert({
        case_id:caseId,created_by:userId,model,prompt_version:"nova-ref-evidence-fusion-v6",
        result,source_snapshot:sourceSnapshot
      });
      if (analysisSaveError) throw new Error("Analysis generated but could not be saved.");
      const {data:lastReport,error:lastReportError} = await admin.from("case_reports")
        .select("report_version").eq("case_id",caseId).order("report_version",{ascending:false}).limit(1).maybeSingle();
      if (lastReportError) throw new Error("Could not determine report version.");
      const version = (lastReport?.report_version ?? 0)+1;
      const {error:reportError} = await admin.from("case_reports").insert({
        case_id:caseId,user_id:userId,report_version:version,report_json:result,
        model_name:model,knowledge_chunk_ids:sourceSnapshot.map((p:any)=>p.passage_id)
      });
      if (reportError) throw new Error("Analysis saved, but report persistence failed.");
      await admin.from("referee_cases").update({status:"analyzed"}).eq("id",caseId).eq("created_by",userId);
      await admin.from("case_audit_log").insert({
        case_id:caseId,actor_id:userId,action:"analysis_generated",
        details:{model,prompt_version:"nova-ref-evidence-fusion-v6",analysis_mode:analysisMode,evidence_count:evidenceDetails.length,consent_version:CONSENT_VERSION}
      });
      await admin.from("analysis_runs").update({status:"succeeded",finished_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",runId);
    const {error:completeError} = await admin.rpc("complete_nova_ref_analysis_job",{p_msg_id:workerMessageId});
    if (completeError) throw new Error("Analysis completed but queue acknowledgement failed; it will be safely retried.");
    return respond({ok:true,processed:1,run_id:runId,analysis_mode:analysisMode,evidence_processed_count:evidenceDetails.length,verified_passage_count:sourceSnapshot.length},200);
  
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected analysis failure.";
    if (runId) {
      const retryable = /HTTP (429|500|502|503|504)|timed out|timeout|temporarily unavailable|queue acknowledgement failed/i.test(message);
      if (isWorker && workerMessageId !== null && retryable && workerReadCt < 3) {
        await admin.from("analysis_runs").update({status:"queued",error_code:message.slice(0,180),updated_at:new Date().toISOString()}).eq("id",runId).eq("case_id",caseId).eq("user_id",userId);
      } else {
        await admin.from("analysis_runs").update({status:"failed",error_code:message.slice(0,180),finished_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq("id",runId).eq("case_id",caseId).eq("user_id",userId);
        if (isWorker && workerMessageId !== null) await admin.rpc("archive_nova_ref_analysis_job",{p_msg_id:workerMessageId});
      }
    }
    console.error("NOVA REF analysis request failed",{requestId,runId,error:message.slice(0,300)});
    return respond({error:message},500);
  } finally {
    for (const fileName of temporaryGeminiFiles) {
      try { await fetch("https://generativelanguage.googleapis.com/v1beta/"+fileName,{method:"DELETE",headers:{"x-goog-api-key":geminiKey}}); } catch {}
    }
  }
});