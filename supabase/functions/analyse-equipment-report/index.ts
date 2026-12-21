// Server-side advisory analysis worker. Trigger from a Supabase Database Webhook on INSERT.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const response = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return response({ error: "Method not allowed" }, 405);
  const expected = Deno.env.get("REPORT_WORKER_SECRET") ?? "";
  const supplied = req.headers.get("x-fieldkit-worker-secret") ?? "";
  if (!expected || supplied !== expected) return response({ error: "Unauthorized" }, 401);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return response({ error: "Invalid JSON" }, 400); }
  const record = (body.record && typeof body.record === "object") ? body.record as Record<string, unknown> : body;
  const reportId = typeof record.id === "string" ? record.id : "";
  if (!reportId) return response({ error: "Missing report id" }, 400);

  const url = Deno.env.get("SUPABASE_URL")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const apiKey = Deno.env.get("GEMINI_API_KEY") ?? "";
  const model = Deno.env.get("GEMINI_MODEL") ?? "";
  const admin = createClient(url, service, { auth: { persistSession: false } });

  const { data: report, error: readError } = await admin.from("equipment_reports")
    .select("id,payload,owner_id,processing_status")
    .eq("id", reportId).maybeSingle();
  if (readError || !report) return response({ error: "Report not found" }, 404);
  if (!apiKey || !model) return response({ error: "AI worker is not configured; set GEMINI_API_KEY and GEMINI_MODEL" }, 503);

  await admin.from("equipment_reports").update({ processing_status: "analysing" }).eq("id", reportId);
  const prompt = [
    "You are an HVACR and commercial kitchen equipment service-report reviewer.",
    "Analyse only the supplied technician report. Do not invent missing measurements, nameplate ratings, faults, causes, or repair outcomes.",
    "Treat OCR and technician-entered values as unverified. Identify contradictions and missing evidence.",
    "Do not instruct unqualified users to perform hazardous work. Never recommend bypassing safety controls, energised electrical work, venting refrigerant, or unsafe gas work.",
    "Return JSON only with keys: correctedReportDraft (object with clean structured equipment record, corrected formatting only, correctionsMade and unresolvedItems; never overwrite the original source), summary (string), likelyCauses (array of objects with cause, evidence, confidence low|medium|high), missingInformation (array of strings), recommendedChecks (array of objects with check, reason, safetyNote), correctiveActions (array of objects with action, priority low|medium|high|urgent, requiresQualifiedTechnician boolean), safetyFlags (array of strings), humanReviewRequired (boolean).",
    "All actions are recommendations only. humanReviewRequired must be true. Do not claim the equipment has been repaired or that any action has been executed.",
    "Technician report JSON (data minimised: site location, serial number, raw OCR transcript and attached images are excluded from this AI request):",
    JSON.stringify((() => { const p = structuredClone(report.payload ?? {}); delete p.rawOcr; if (p.unit && typeof p.unit === "object") { delete p.unit.site; delete p.unit.serial; } return p; })())
  ].join("\n\n");

  try {
    const aiResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(apiKey), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.1 }
      })
    });
    if (!aiResponse.ok) throw new Error("AI provider returned HTTP " + aiResponse.status);
    const aiJson = await aiResponse.json();
    const text = aiJson?.candidates?.[0]?.content?.parts?.map((p: {text?: string}) => p.text ?? "").join("") ?? "";
    const analysis = JSON.parse(text);
    analysis.humanReviewRequired = true;
    const { error: updateError } = await admin.from("equipment_reports")
      .update({ analysis, processing_status: "review_required" }).eq("id", reportId);
    if (updateError) throw updateError;
    const suggestions = Array.isArray(analysis.correctiveActions) ? analysis.correctiveActions : [];
    const rows = suggestions.filter((a: Record<string, unknown>) => typeof a.action === "string" && a.action.trim()).map((a: Record<string, unknown>, index: number) => ({
      source_key: reportId + ":" + index, report_id: reportId, owner_id: report.owner_id, action: String(a.action).slice(0, 2000),
      priority: ["low","medium","high","urgent"].includes(String(a.priority)) ? String(a.priority) : "medium",
      requires_qualified_technician: true, status: "pending_review"
    }));
    if (rows.length) {
      const { error: actionError } = await admin.from("equipment_report_actions").upsert(rows, { onConflict: "source_key", ignoreDuplicates: true });
      if (actionError) throw actionError;
    }
    // Optional, explicit email opt-in. Email contains only a brief summary and no site/serial/photo data.
    if (report.payload?.notifyByEmail === true && Deno.env.get("RESEND_API_KEY") && Deno.env.get("ALERT_FROM_EMAIL")) {
      try {
        const { data: authUser } = await admin.auth.admin.getUserById(report.owner_id);
        const recipient = authUser?.user?.email;
        if (recipient) {
          const brief = String(analysis.summary ?? "Your equipment report has been analysed.").slice(0, 1200);
          const safeBrief = brief.replace(/[&<>"]/g, (c) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]!));
          const safetyCount = Array.isArray(analysis.safetyFlags) ? analysis.safetyFlags.length : 0;
          const actionCount = rows.length;
          const notice = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { "Authorization": "Bearer " + Deno.env.get("RESEND_API_KEY"), "Content-Type": "application/json" },
            body: JSON.stringify({
              from: Deno.env.get("ALERT_FROM_EMAIL"),
              to: [recipient],
              subject: "FieldKit Pro report analysis ready for review",
              html: "<p>Your equipment report has been analysed.</p><p>" + safeBrief + "</p><p>Suggested corrective actions awaiting your review: " + actionCount + ". Safety flags: " + safetyCount + ".</p><p>AI recommendations are advisory. A qualified technician must review them before work.</p>"
            })
          });
          if (notice.ok) await admin.from("equipment_reports").update({ email_notified_at: new Date().toISOString() }).eq("id", reportId);
        }
      } catch (mailError) { console.error("FieldKit email notification failed", mailError); }
    }
    return response({ ok: true, reportId, status: "review_required" });
  } catch (e) {
    await admin.from("equipment_reports").update({ processing_status: "failed" }).eq("id", reportId);
    return response({ error: e instanceof Error ? e.message : "Analysis failed" }, 500);
  }
});
