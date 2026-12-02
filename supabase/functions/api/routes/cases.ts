import { Hono } from "jsr:@hono/hono";
import { recordAudit } from "../lib/audit.ts";
import { type AuthEnv, requireRole } from "../lib/auth.ts";
import { supabaseAdmin } from "../lib/supabase.ts";

export const caseRoutes = new Hono<AuthEnv>();

caseRoutes.get("/:caseId/evidence", requireRole("responder"), async (c) => {
  const user = c.get("user");
  const caseId = c.req.param("caseId");

  const { data: verification } = await supabaseAdmin
    .from("responder_verifications")
    .select("status")
    .eq("user_id", user.id)
    .eq("status", "verified")
    .limit(1)
    .maybeSingle();

  if (!verification) {
    return c.json({ error: "Responder identity is not verified" }, 403);
  }

  const { data: grant } = await supabaseAdmin
    .from("access_grants")
    .select("*")
    .eq("case_id", caseId)
    .eq("grantee_id", user.id)
    .eq("status", "active")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!grant) {
    return c.json({ error: "No active consent grant or grant expired" }, 403);
  }

  const { data: items, error } = await supabaseAdmin
    .from("evidence_items")
    .select("*")
    .eq("case_id", caseId)
    .order("server_ts", { ascending: true });

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  await recordAudit({
    caseId,
    actorId: user.id,
    actorRole: "responder",
    action: "RESPONDER_VIEWED_EVIDENCE_LIST",
    targetTable: "evidence_items",
    metadata: { grant_id: grant.id, count: items?.length ?? 0 },
  });

  return c.json({
    grant: {
      id: grant.id,
      expires_at: grant.expires_at,
      wrapped_key: grant.wrapped_key,
    },
    evidence: items ?? [],
  });
});

caseRoutes.post(
  "/:caseId/evidence-requests",
  requireRole("responder"),
  async (c) => {
    const user = c.get("user");
    const caseId = c.req.param("caseId");
    const { requestType, noteEncrypted } = await c.req.json();

    if (!requestType) {
      return c.json({ error: "requestType is required" }, 400);
    }

    const { data: targetCase } = await supabaseAdmin
      .from("cases")
      .select("victim_id")
      .eq("id", caseId)
      .maybeSingle();

    if (!targetCase) {
      return c.json({ error: "Case not found" }, 404);
    }

    const { data: created, error } = await supabaseAdmin
      .from("evidence_requests")
      .insert({
        case_id: caseId,
        responder_id: user.id,
        victim_id: targetCase.victim_id,
        request_type: requestType,
        note_encrypted: noteEncrypted ?? null,
      })
      .select()
      .single();

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    await recordAudit({
      caseId,
      actorId: user.id,
      actorRole: "responder",
      action: "EVIDENCE_REQUEST_CREATED",
      targetTable: "evidence_requests",
      targetId: created.id,
    });

    return c.json({ data: created }, 201);
  }
);