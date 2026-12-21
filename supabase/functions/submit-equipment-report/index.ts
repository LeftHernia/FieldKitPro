// FieldKit Pro secure report intake. Deploy as a Supabase Edge Function.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("FIELDKIT_ALLOWED_ORIGIN") ?? "",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

function decodeImage(dataUrl: unknown): { bytes: Uint8Array; ext: string; mime: string } | null {
  if (typeof dataUrl !== "string" || !dataUrl) return null;
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) throw new Error("Unsupported nameplate image format.");
  const mime = match[1], raw = atob(match[2]);
  if (raw.length > 8 * 1024 * 1024) throw new Error("Nameplate image exceeds the 8 MB limit.");
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return { bytes, ext: mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg", mime };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const origin = req.headers.get("origin") ?? "";
  const allowed = Deno.env.get("FIELDKIT_ALLOWED_ORIGIN") ?? "";
  if (!allowed || origin !== allowed) return json({ error: "Origin not allowed" }, 403);

  const authHeader = req.headers.get("authorization") ?? "";
  const jwt = authHeader.replace(/^Bearer\s+/i, "");
  if (!jwt || jwt === authHeader) return json({ error: "Authentication required" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authClient = createClient(url, anon, { auth: { persistSession: false } });
  const { data: userData, error: authError } = await authClient.auth.getUser(jwt);
  if (authError || !userData.user) return json({ error: "Invalid session" }, 401);

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > 12 * 1024 * 1024) return json({ error: "Report exceeds the 12 MB request limit" }, 413);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  if (typeof body.id !== "string" || !/^rep_[A-Za-z0-9_-]{8,80}$/.test(body.id) ||
      body.reportType !== "complete_equipment_interface" || !body.unit || typeof body.unit !== "object") {
    return json({ error: "Invalid report structure" }, 400);
  }

  let photoPath: string | null = null;
  try {
    const image = decodeImage(body.nameplateImageDataUrl);
    const admin = createClient(url, service, { auth: { persistSession: false } });
    const { data: prior, error: priorError } = await admin.from("equipment_reports").select("owner_id").eq("id", body.id).maybeSingle();
    if (priorError) throw priorError;
    if (prior && prior.owner_id !== userData.user.id) return json({ error: "Report identifier conflict" }, 409);
    if (image) {
      photoPath = userData.user.id + "/" + body.id + "." + image.ext;
      const { error: uploadError } = await admin.storage.from("fieldkit-private-nameplates")
        .upload(photoPath, image.bytes, { contentType: image.mime, upsert: true });
      if (uploadError) throw uploadError;
    }
    const payload = { ...body };
    delete payload.nameplateImageDataUrl;
    delete payload.thumbnailDataUrl;
    const { error: insertError } = await admin.from("equipment_reports").upsert({
      id: body.id,
      owner_id: userData.user.id,
      app_version: String(body.appVersion ?? "unknown").slice(0, 32),
      report_type: "complete_equipment_interface",
      payload,
      nameplate_photo_path: photoPath,
      processing_status: "received",
    }, { onConflict: "id" });
    if (insertError) throw insertError;
    return json({ ok: true, reportId: body.id, status: "received", photoStored: !!photoPath });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Report could not be stored" }, 500);
  }
});
