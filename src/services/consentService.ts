import { apiRequest } from './supabaseClient';

export interface OtpRequestResult {
  challengeId: string;
  maskedVictimEmail: string;
  expiresAtIso: string;
  demoOtpPreview?: string;
}

export interface OtpVerifyResult {
  granted: boolean;
  grantId: string;
  expiresAtIso: string;
}

export interface ConsentGrantRecord {
  id: string;
  case_id: string;
  status: 'pending_otp' | 'active' | 'expired' | 'revoked' | 'failed';
  duration_hours: number;
  granted_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
  users: {
    id: string;
    full_name: string;
    email: string;
  } | null;
}

export interface ConsentActivityLog {
  id: number;
  action: string;
  actor_role: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface VerifiedResponderOption {
  id: string;
  user_id: string;
  full_name_extracted: string;
  partner_institutions: {
    name: string;
    institution_type: string;
  } | null;
}

const DEFAULT_CASE_ID = '11111111-1111-1111-1111-111111111111';

async function resolveResponderUserId(responderIdOrEmail: string): Promise<string> {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(responderIdOrEmail)) {
    return responderIdOrEmail;
  }
  const verified = await fetchVerifiedResponders();
  if (verified.length > 0) {
    return verified[0].user_id;
  }
  const res = await apiRequest<{ responder: { id: string } }>('/responders/dashboard', {
    method: 'GET',
    role: 'responder',
  });
  return res.responder.id;
}

export async function fetchVerifiedResponders(): Promise<VerifiedResponderOption[]> {
  const res = await apiRequest<{ responders: VerifiedResponderOption[] }>('/responders/verified', {
    method: 'GET',
    role: 'victim',
  });
  return res.responders;
}

export async function fetchConsentHistory(): Promise<{
  grants: ConsentGrantRecord[];
  activities: ConsentActivityLog[];
}> {
  return await apiRequest<{
    grants: ConsentGrantRecord[];
    activities: ConsentActivityLog[];
  }>('/consents/history', {
    method: 'GET',
    role: 'victim',
  });
}

export async function requestConsentOtp(params: {
  responderId: string;
  duration: '24h' | '7d' | 'custom';
  customHours?: number;
}): Promise<OtpRequestResult> {
  const granteeId = await resolveResponderUserId(params.responderId);
  const durationHours =
    params.duration === '24h'
      ? 24
      : params.duration === '7d'
      ? 168
      : params.customHours && params.customHours > 0
      ? params.customHours
      : 48;

  const res = await apiRequest<{
    grantId: string;
    otpExpiresAt: string;
    demoOtpPreview?: string;
  }>('/consents/otp/request', {
    method: 'POST',
    role: 'victim',
    body: JSON.stringify({
      caseId: DEFAULT_CASE_ID,
      granteeId,
      durationHours,
    }),
  });

  return {
    challengeId: res.grantId,
    maskedVictimEmail: 'm***a@demo.id',
    expiresAtIso: res.otpExpiresAt,
    demoOtpPreview: res.demoOtpPreview,
  };
}

export async function verifyConsentOtp(params: {
  challengeId: string;
  otpCode: string;
  responderId: string;
  duration: '24h' | '7d' | 'custom';
}): Promise<OtpVerifyResult> {
  const res = await apiRequest<{
    data: { id: string; expires_at: string };
  }>('/consents/otp/verify', {
    method: 'POST',
    role: 'victim',
    body: JSON.stringify({
      grantId: params.challengeId,
      otpCode: params.otpCode,
      responderId: params.responderId,
      duration: params.duration,
    }),
  });

  return {
    granted: true,
    grantId: res.data.id,
    expiresAtIso: res.data.expires_at,
  };
}

export async function revokeConsentGrant(grantId: string): Promise<void> {
  await apiRequest('/consents/revoke', {
    method: 'POST',
    role: 'victim',
    body: JSON.stringify({ grantId }),
  });
}