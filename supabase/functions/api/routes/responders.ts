import { Hono } from "jsr:@hono/hono";
import { recordAudit } from "../lib/audit.ts";
import { type AuthEnv, requireRole } from "../lib/auth.ts";
import { sha256Hex } from "../lib/crypto.ts";
import { supabaseAdmin } from "../lib/supabase.ts";

export const responderRoutes = new Hono<AuthEnv>();

responderRoutes.post("/identity/ocr", requireRole("responder"), async (c) => {
  const user = c.get("user");
  const {
    scanId,
    institutionId = "22222222-2222-2222-2222-222222222222",
    verificationMethod = "ocr",
    nikRaw,
    fullNameExtracted,
  } = await c.req.json();

  if (!scanId) {
    return c.json({ error: "scanId is required" }, 400);
  }

  const nikHash = await sha256Hex(nikRaw ?? scanId);

  const { data, error } = await supabaseAdmin
    .from("responder_verifications")
    .insert({
      user_id: user.id,
      institution_id: institutionId,
      verification_method: verificationMethod,
      scan_id: scanId,
      nik_hash: nikHash,
      full_name_extracted: fullNameExtracted ?? user.full_name,
      status: "pending_partner",
    })
    .select()
    .single();

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  await recordAudit({
    actorId: user.id,
    actorRole: "responder",
    action: "RESPONDER_ID_SUBMITTED",
    targetTable: "responder_verifications",
    targetId: data.id,
    metadata: { method: verificationMethod },
  });

  return c.json({ data }, 201);
});

responderRoutes.get("/dashboard", requireRole("responder"), async (c) => {
  const user = c.get("user");

const { data: verification } = await supabaseAdmin
    .from("responder_verifications")
    .select("*, partner_institutions(name, institution_type)")
    .eq("user_id", user.id)
    .eq("status", "verified")
    .limit(1)
    .maybeSingle();

  const { data: grants } = await supabaseAdmin
    .from("access_grants")
    .select(
      "*, cases(id, case_code, title, status), users!access_grants_victim_id_fkey(full_name)"
    )
    .eq("grantee_id", user.id)
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString());

  return c.json({
    responder: user,
    verification,
    activeGrants: grants ?? [],
  });
});

responderRoutes.get("/verified", requireRole("victim"), async (c) => {
  const { data, error } = await supabaseAdmin
    .from("responder_verifications")
    .select(
      "id, user_id, full_name_extracted, status, partner_institutions(name, institution_type)"
    )
    .eq("status", "verified");

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  return c.json({ responders: data ?? [] });
});