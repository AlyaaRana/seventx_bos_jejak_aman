import { Hono } from "jsr:@hono/hono";
import { recordAudit } from "../lib/audit.ts";
import { type AuthEnv, requireRole } from "../lib/auth.ts";
import { sha256Hex } from "../lib/crypto.ts";
import { supabaseAdmin } from "../lib/supabase.ts";

export const consentRoutes = new Hono<AuthEnv>();

consentRoutes.post("/otp/request", requireRole("victim"), async (c) => {
  const user = c.get("user");
  const { caseId, granteeId, durationHours = 168 } = await c.req.json();

  if (!caseId || !granteeId) {
    return c.json({ error: "caseId and granteeId are required" }, 400);
  }

  const { data: responderVerif } = await supabaseAdmin
    .from("responder_verifications")
    .select("id, user_id, status")
    .or(`user_id.eq.${granteeId},id.eq.${granteeId}`)
    .eq("status", "verified")
    .limit(1)
    .maybeSingle();

  if (!responderVerif) {
    return c.json({ error: "Responder is not verified" }, 403);
  }

  const resolvedGranteeUserId = responderVerif.user_id;
  const resendApiKey = Deno.env.get("RESEND_API_KEY");
  const isDemoAccount = user.email === "maya@demo.id";

  // 1. Cek dulu apakah sudah ada OTP aktif yang belum expired
  const { data: existingPending } = await supabaseAdmin
    .from("access_grants")
    .select("id, otp_expires_at")
    .eq("case_id", caseId)
    .eq("victim_id", user.id)
    .eq("grantee_id", resolvedGranteeUserId)
    .eq("status", "pending_otp")
    .gt("otp_expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingPending) {
    let existingPreview: string | undefined = undefined;
    if (!resendApiKey || isDemoAccount) {
      const { data: auditRow } = await supabaseAdmin
        .from("audit_logs")
        .select("metadata")
        .eq("target_table", "access_grants")
        .eq("target_id", existingPending.id)
        .eq("action", "CONSENT_OTP_REQUESTED")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      existingPreview = (auditRow?.metadata as Record<string, string> | null)?.demo_otp;
    }

    return c.json({
      grantId: existingPending.id,
      otpExpiresAt: existingPending.otp_expires_at,
      demoOtpPreview: existingPreview,
    });
  }

  // 2. Kalau belum ada, baru buat OTP baru
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
  const otpHash = await sha256Hex(otpCode);
  const otpExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  const { data: grant, error } = await supabaseAdmin
    .from("access_grants")
    .insert({
      case_id: caseId,
      victim_id: user.id,
      grantee_id: resolvedGranteeUserId,
      status: "pending_otp",
      otp_hash: otpHash,
      otp_expires_at: otpExpiresAt,
      duration_hours: durationHours,
    })
    .select()
    .single();

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  if (resendApiKey && !isDemoAccount) {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Jejak Aman <noreply@nikkita-bos.id>",
        to: [user.email],
        subject: "Kode Verifikasi Sistem",
        html: `<p>Kode verifikasi 6 digit Anda: <strong>${otpCode}</strong>. Berlaku 15 menit.</p>`,
      }),
    });
  }

  await recordAudit({
    caseId,
    actorId: user.id,
    actorRole: "victim",
    action: "CONSENT_OTP_REQUESTED",
    targetTable: "access_grants",
    targetId: grant.id,
    metadata: !resendApiKey || isDemoAccount ? { demo_otp: otpCode } : {},
  });

  return c.json({
    grantId: grant.id,
    otpExpiresAt,
    demoOtpPreview: !resendApiKey || isDemoAccount ? otpCode : undefined,
  });
});

consentRoutes.post("/otp/verify", requireRole("victim"), async (c) => {
  const user = c.get("user");
  const { grantId, otpCode, wrappedKey } = await c.req.json();

  if (!grantId || !otpCode) {
    return c.json({ error: "grantId and otpCode are required" }, 400);
  }

  const { data: grant } = await supabaseAdmin
    .from("access_grants")
    .select("*")
    .eq("id", grantId)
    .eq("victim_id", user.id)
    .maybeSingle();

  if (!grant) {
    return c.json({ error: "Invalid consent request state" }, 400);
  }

  if (grant.status === "active") {
    return c.json({ data: grant });
  }

  if (grant.status !== "pending_otp") {
    return c.json({ error: "Invalid consent request state" }, 400);
  }

  if (new Date() > new Date(grant.otp_expires_at)) {
    await supabaseAdmin
      .from("access_grants")
      .update({ status: "expired" })
      .eq("id", grantId);
    return c.json({ error: "OTP has expired" }, 400);
  }

  const inputHash = await sha256Hex(otpCode);
  if (inputHash !== grant.otp_hash) {
    const attempts = grant.otp_attempts + 1;
    const nextStatus = attempts >= 3 ? "failed" : "pending_otp";
    await supabaseAdmin
      .from("access_grants")
      .update({ otp_attempts: attempts, status: nextStatus })
      .eq("id", grantId);

    return c.json(
      { error: "Incorrect OTP code", locked: nextStatus === "failed" },
      400
    );
  }

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + grant.duration_hours * 3600 * 1000
  ).toISOString();

  const { data: updated, error } = await supabaseAdmin
    .from("access_grants")
    .update({
      status: "active",
      otp_hash: null,
      wrapped_key: wrappedKey ?? null,
      granted_at: now.toISOString(),
      expires_at: expiresAt,
    })
    .eq("id", grantId)
    .select()
    .single();

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  await recordAudit({
    caseId: grant.case_id,
    actorId: user.id,
    actorRole: "victim",
    action: "CONSENT_GRANTED",
    targetTable: "access_grants",
    targetId: grantId,
    metadata: { grantee_id: grant.grantee_id, expires_at: expiresAt },
  });

  return c.json({ data: updated });
});

consentRoutes.post("/revoke", requireRole("victim"), async (c) => {
  const user = c.get("user");
  const { grantId } = await c.req.json();

  if (!grantId) {
    return c.json({ error: "grantId is required" }, 400);
  }

  const { data: updated, error } = await supabaseAdmin
    .from("access_grants")
    .update({ status: "revoked", revoked_at: new Date().toISOString() })
    .eq("id", grantId)
    .eq("victim_id", user.id)
    .select()
    .single();

  if (error || !updated) {
    return c.json({ error: "Active grant not found" }, 404);
  }

  await recordAudit({
    caseId: updated.case_id,
    actorId: user.id,
    actorRole: "victim",
    action: "CONSENT_REVOKED",
    targetTable: "access_grants",
    targetId: grantId,
  });

  return c.json({ data: updated });
});

consentRoutes.get("/history", requireRole("victim"), async (c) => {
  const user = c.get("user");

  const { data: grants, error: grantsError } = await supabaseAdmin
    .from("access_grants")
    .select(
      "id, case_id, status, duration_hours, granted_at, expires_at, revoked_at, created_at, users!access_grants_grantee_id_fkey(id, full_name, email)"
    )
    .eq("victim_id", user.id)
    .order("created_at", { ascending: false });

  if (grantsError) {
    return c.json({ error: grantsError.message }, 500);
  }

  const { data: logs, error: logsError } = await supabaseAdmin
    .from("audit_logs")
    .select("id, action, actor_role, metadata, created_at")
    .eq("actor_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  if (logsError) {
    return c.json({ error: logsError.message }, 500);
  }

  return c.json({
    grants: grants ?? [],
    activities: logs ?? [],
  });
});

