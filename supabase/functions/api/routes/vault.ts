import { Hono } from "jsr:@hono/hono";
import { recordAudit } from "../lib/audit.ts";
import { type AuthEnv, requireRole } from "../lib/auth.ts";
import { computeChainHash, decodeBase64, sha256Hex } from "../lib/crypto.ts";
import { supabaseAdmin } from "../lib/supabase.ts";

export const vaultRoutes = new Hono<AuthEnv>();

vaultRoutes.post("/evidence", requireRole("victim"), async (c) => {
  const user = c.get("user");
  const body = await c.req.json();
  const {
    caseId,
    clientLocalId,
    mediaType,
    cipherTextBase64,
    ivBase64,
    plaintextSha256,
  } = body;

  if (!mediaType || !cipherTextBase64 || !plaintextSha256) {
    return c.json({ error: "Missing required evidence fields" }, 400);
  }

  let targetCaseId: string | undefined = caseId;
  if (!targetCaseId) {
    const { data: defaultCase } = await supabaseAdmin
      .from("cases")
      .select("id")
      .eq("victim_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    targetCaseId = defaultCase?.id;
  }

  if (!targetCaseId) {
    return c.json({ error: "No active case found" }, 404);
  }

  if (clientLocalId) {
    const { data: existing } = await supabaseAdmin
      .from("evidence_items")
      .select("*")
      .eq("victim_id", user.id)
      .eq("client_local_id", clientLocalId)
      .maybeSingle();

    if (existing) {
      return c.json({ data: existing, deduplicated: true }, 200);
    }
  }

  const cipherBytes = decodeBase64(cipherTextBase64);
  const ciphertextSha256 = await sha256Hex(cipherBytes);

  const { data: lastEvidence } = await supabaseAdmin
    .from("evidence_items")
    .select("current_hash")
    .eq("case_id", targetCaseId)
    .order("server_ts", { ascending: false })
    .limit(1)
    .maybeSingle();

  const prevHash = lastEvidence?.current_hash ?? "0".repeat(64);
  const evidenceId = crypto.randomUUID();
  const serverTs = new Date().toISOString();
  const storagePath = `${user.id}/${targetCaseId}/${evidenceId}.bin`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from("evidence-vault")
    .upload(storagePath, cipherBytes, {
      contentType: "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return c.json({ error: uploadError.message }, 500);
  }

  const currentHash = await computeChainHash(
    prevHash,
    plaintextSha256,
    serverTs,
    evidenceId
  );

  const { data: inserted, error: insertError } = await supabaseAdmin
    .from("evidence_items")
    .insert({
      id: evidenceId,
      case_id: targetCaseId,
      victim_id: user.id,
      uploaded_by: user.id,
      client_local_id: clientLocalId ?? null,
      source_type: "victim_upload",
      media_type: mediaType,
      storage_bucket: "evidence-vault",
      storage_path: storagePath,
      iv_base64: ivBase64 ?? null,
      plaintext_sha256: plaintextSha256,
      ciphertext_sha256: ciphertextSha256,
      prev_hash: prevHash,
      current_hash: currentHash,
      sync_status: "synced",
      server_ts: serverTs,
    })
    .select()
    .single();

  if (insertError) {
    return c.json({ error: insertError.message }, 500);
  }

  await recordAudit({
    caseId: targetCaseId,
    actorId: user.id,
    actorRole: "victim",
    action: "EVIDENCE_COMMITTED",
    targetTable: "evidence_items",
    targetId: evidenceId,
    metadata: { current_hash: currentHash, prev_hash: prevHash },
  });

  return c.json({ data: inserted }, 201);
});

vaultRoutes.get("/evidence", requireRole("victim"), async (c) => {
  const user = c.get("user");
  const { data, error } = await supabaseAdmin
    .from("evidence_items")
    .select("*")
    .eq("victim_id", user.id)
    .order("server_ts", { ascending: false });

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  return c.json({ data: data ?? [] });
});

vaultRoutes.get(
  "/evidence/:id/integrity",
  requireRole("victim", "responder"),
  async (c) => {
    const targetId = c.req.param("id");
    const { data: target } = await supabaseAdmin
      .from("evidence_items")
      .select("case_id")
      .eq("id", targetId)
      .maybeSingle();

    if (!target) {
      return c.json({ error: "Evidence not found" }, 404);
    }

    const { data: chain } = await supabaseAdmin
      .from("evidence_items")
      .select("id, plaintext_sha256, prev_hash, current_hash, server_ts")
      .eq("case_id", target.case_id)
      .order("server_ts", { ascending: true });

    let expectedPrev = "0".repeat(64);
    let allValid = true;
    const links = [];

    for (const item of chain ?? []) {
      const recomputed = await computeChainHash(
        expectedPrev,
        item.plaintext_sha256,
        new Date(item.server_ts).toISOString(),
        item.id
      );
      const valid =
        item.prev_hash === expectedPrev && item.current_hash === recomputed;

      if (!valid) {
        allValid = false;
      }

      links.push({
        id: item.id,
        valid,
        stored_hash: item.current_hash,
        recomputed_hash: recomputed,
        server_ts: item.server_ts,
      });

      expectedPrev = item.current_hash;
      if (item.id === targetId) break;
    }

    return c.json({
      valid: allValid,
      checked_count: links.length,
      chain: links,
    });
  }
);

vaultRoutes.get("/sync-queue", requireRole("victim"), async (c) => {
  const user = c.get("user");
  const { data, error } = await supabaseAdmin
    .from("evidence_items")
    .select("id, client_local_id, media_type, sync_status, server_ts")
    .eq("victim_id", user.id)
    .order("server_ts", { ascending: false })
    .limit(50);

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  return c.json({ items: data ?? [] });
});

vaultRoutes.post("/sync-queue/retry", requireRole("victim"), async (c) => {
  const user = c.get("user");
  const { clientLocalIds = [] } = await c.req.json();

  if (!Array.isArray(clientLocalIds) || clientLocalIds.length === 0) {
    return c.json({ synced: [] });
  }

  const { data, error } = await supabaseAdmin
    .from("evidence_items")
    .select("id, client_local_id, sync_status")
    .eq("victim_id", user.id)
    .in("client_local_id", clientLocalIds);

  if (error) {
    return c.json({ error: error.message }, 500);
  }

  return c.json({ synced: data ?? [] });
});

vaultRoutes.get(
  "/evidence/:id/download",
  requireRole("victim", "responder"),
  async (c) => {
    const user = c.get("user");
    const evidenceId = c.req.param("id");

    const { data: item } = await supabaseAdmin
      .from("evidence_items")
      .select("id, case_id, victim_id, storage_bucket, storage_path, iv_base64")
      .eq("id", evidenceId)
      .maybeSingle();

    if (!item) {
      return c.json({ error: "Evidence not found" }, 404);
    }

    if (user.role === "victim" && item.victim_id !== user.id) {
      return c.json({ error: "Forbidden" }, 403);
    }

    if (user.role === "responder") {
      const { data: grant } = await supabaseAdmin
        .from("access_grants")
        .select("id")
        .eq("case_id", item.case_id)
        .eq("grantee_id", user.id)
        .eq("status", "active")
        .gt("expires_at", new Date().toISOString())
        .maybeSingle();

      if (!grant) {
        return c.json({ error: "No active grant for this evidence" }, 403);
      }
    }

    const { data: signed, error } = await supabaseAdmin.storage
      .from(item.storage_bucket)
      .createSignedUrl(item.storage_path, 60);

    if (error || !signed) {
      return c.json({ error: error?.message || "Failed to generate URL" }, 500);
    }

    await recordAudit({
      caseId: item.case_id,
      actorId: user.id,
      actorRole: user.role,
      action: "EVIDENCE_DOWNLOAD_URL_ISSUED",
      targetTable: "evidence_items",
      targetId: evidenceId,
    });

    return c.json({
      signedUrl: signed.signedUrl,
      ivBase64: item.iv_base64,
    });
  }
);