import type { AuditEntry } from "../types.ts";
import { supabaseAdmin } from "./supabase.ts";

export async function recordAudit(entry: AuditEntry): Promise<void> {
  await supabaseAdmin.from("audit_logs").insert({
    case_id: entry.caseId ?? null,
    actor_id: entry.actorId,
    actor_role: entry.actorRole,
    action: entry.action,
    target_table: entry.targetTable,
    target_id: entry.targetId ?? null,
    metadata: entry.metadata ?? {},
  });
}