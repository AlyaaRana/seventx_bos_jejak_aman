import { Hono } from "jsr:@hono/hono";
import { recordAudit } from "../lib/audit.ts";
import { type AuthEnv, requireRole } from "../lib/auth.ts";
import { supabaseAdmin } from "../lib/supabase.ts";

export const adminRoutes = new Hono<AuthEnv>();

adminRoutes.post("/verify-partner", requireRole("admin"), async (c) => {
  const user = c.get("user");
  const { verificationId, status } = await c.req.json();

  if (!verificationId || !["verified", "rejected"].includes(status)) {
    return c.json({ error: "Invalid verification payload" }, 400);
  }

  const { data: updated, error } = await supabaseAdmin
    .from("responder_verifications")
    .update({
      status,
      reviewed_by: user.id,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", verificationId)
    .select()
    .single();

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  await recordAudit({
    actorId: user.id,
    actorRole: "admin",
    action: "ADMIN_VERIFIED_RESPONDER",
    targetTable: "responder_verifications",
    targetId: verificationId,
    metadata: { status },
  });

  return c.json({ data: updated });
});

adminRoutes.get("/audit-summary", requireRole("admin"), async (c) => {
  const { data, error } = await supabaseAdmin
    .from("audit_logs")
    .select("id, case_id, actor_role, action, target_table, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  return c.json({ logs: data ?? [] });
});

adminRoutes.get("/verifications", requireRole("admin"), async (c) => {
  const { data, error } = await supabaseAdmin
    .from("responder_verifications")
    .select(
      "id, user_id, verification_method, scan_id, full_name_extracted, status, created_at, partner_institutions(id, name, institution_type, sk_number)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  return c.json({ verifications: data ?? [] });
});