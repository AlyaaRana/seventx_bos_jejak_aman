import { Hono } from "jsr:@hono/hono";
import { recordAudit } from "../lib/audit.ts";
import { type AuthEnv, requireRole } from "../lib/auth.ts";
import { computeChainHash, decodeBase64, sha256Hex } from "../lib/crypto.ts";
import { supabaseAdmin } from "../lib/supabase.ts";

export const visumRoutes = new Hono<AuthEnv>();

visumRoutes.post("/bind", requireRole("facility"), async (c) => {
  const user = c.get("user");
  const { caseCode, fileBase64, plaintextSha256 } = await c.req.json();

  if (!caseCode || !fileBase64 || !plaintextSha256) {
    return c.json({ error: "Missing required visum fields" }, 400);
  }

  const { data: targetCase } = await supabaseAdmin
    .from("cases")
    .select("id, victim_id")
    .eq("case_code", caseCode)
    .maybeSingle();

  if (!targetCase) {
    return c.json({ error: "Case code not found" }, 404);
  }

  const fileBytes = decodeBase64(fileBase64);
  const ciphertextSha256 = await sha256Hex(fileBytes);

  const { data: lastEvidence } = await supabaseAdmin
    .from("evidence_items")
    .select("current_hash")
    .eq("case_id", targetCase.id)
    .order("server_ts", { ascending: false })
    .limit(1)
    .maybeSingle();

  const prevHash = lastEvidence?.current_hash ?? "0".repeat(64);
  const evidenceId = crypto.randomUUID();
  const serverTs = new Date().toISOString();
  const storagePath = `${targetCase.victim_id}/${targetCase.id}/visum-${evidenceId}.pdf`;

  const { error: uploadError } = await supabaseAdmin.storage
    .from("visum-documents")
    .upload(storagePath, fileBytes, {
      contentType: "application/pdf",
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
      case_id: targetCase.id,
      victim_id: targetCase.victim_id,
      uploaded_by: user.id,
      source_type: "faskes_visum",
      media_type: "visum_pdf",
      storage_bucket: "visum-documents",
      storage_path: storagePath,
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
    caseId: targetCase.id,
    actorId: user.id,
    actorRole: "facility",
    action: "VISUM_BOUND_TO_CHAIN",
    targetTable: "evidence_items",
    targetId: evidenceId,
    metadata: { current_hash: currentHash },
  });

  return c.json({ data: inserted }, 201);
});