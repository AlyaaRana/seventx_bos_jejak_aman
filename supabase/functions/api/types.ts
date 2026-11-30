export type UserRole = "victim" | "responder" | "facility" | "admin";

export type PartnerStatus = "pending_partner" | "verified" | "rejected";

export type GrantStatus =
  | "pending_otp"
  | "active"
  | "expired"
  | "revoked"
  | "failed";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  public_key_jwk: Record<string, unknown> | null;
}

export interface AuditEntry {
  caseId?: string | null;
  actorId: string;
  actorRole: UserRole;
  action: string;
  targetTable: string;
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}