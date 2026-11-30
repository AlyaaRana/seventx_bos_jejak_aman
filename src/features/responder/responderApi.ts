import { requestConsentOtp, verifyConsentOtp } from '../../services/consentService';
import { apiRequest } from '../../services/supabaseClient';
import { ACCESS_GRANT, RESPONDER } from './responderData';
import type {
  AccessGrant,
  EvidenceIntegrityResult,
  EvidenceRequestResult,
  NfcScanResult,
  OtpChallenge,
  ResponderDashboardData,
  ResponderIdentity,
} from '../../types/responder';

type ConsentDuration = '24h' | '7d';

export interface ResponderApi {
  readEktpNfc(): Promise<NfcScanResult>;
  readEktpOcr(scanId: string): Promise<ResponderIdentity>;
  requestConsentOtp(params: {
    responderId: string;
    caseId: string;
    duration: ConsentDuration;
  }): Promise<OtpChallenge>;
  verifyConsentOtp(params: {
    challengeId: string;
    otpCode: string;
    responderId: string;
    duration: ConsentDuration;
  }): Promise<AccessGrant>;
  getDashboard(grantId: string): Promise<ResponderDashboardData>;
  listCaseEvidence(caseId: string): Promise<ResponderDashboardData['evidence']>;
  verifyEvidenceIntegrity(evidenceId: string): Promise<EvidenceIntegrityResult>;
  requestAdditionalEvidence(caseId: string, evidenceId: string): Promise<EvidenceRequestResult>;
}

const DEFAULT_CASE_ID = '11111111-1111-1111-1111-111111111111';

interface BackendCaseEvidenceRow {
  id: string;
  media_type: 'photo' | 'audio' | 'note' | 'visum_pdf';
  current_hash: string;
  server_ts: string;
}

function mapCaseEvidence(rows: BackendCaseEvidenceRow[]): ResponderDashboardData['evidence'] {
  return rows.map((row, idx) => {
    const kind = row.media_type === 'visum_pdf' ? 'document' : row.media_type;
    const formattedTime = new Date(row.server_ts).toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
    return {
      id: row.id,
      kind,
      title: `Bukti #${String(idx + 1).padStart(2, '0')} (${row.media_type})`,
      meta: `${formattedTime} · SHA-256`,
      status: 'Terkunci aman · Siap ditinjau',
    };
  });
}

export const httpResponderApi: ResponderApi = {
  async readEktpNfc() {
    return {
      scanId: `scan-nfc-${Date.now()}`,
      detectedAtIso: new Date().toISOString(),
    };
  },

  async readEktpOcr(scanId) {
    const res = await apiRequest<{
      data: { id: string; user_id: string; full_name_extracted: string };
    }>('/responders/identity/ocr', {
      method: 'POST',
      role: 'responder',
      body: JSON.stringify({
        scanId,
        verificationMethod: 'ocr',
      }),
    });

    return {
      responderId: res.data.user_id || res.data.id,
      ...RESPONDER,
      name: res.data.full_name_extracted || RESPONDER.name,
      maskedNik: '3174 08•• •••• 0001',
    };
  },

async requestConsentOtp({ responderId, duration }) {
    const res = await requestConsentOtp({ responderId, duration });
    return {
      challengeId: res.challengeId,
      maskedEmail: res.maskedVictimEmail,
      expiresAtIso: res.expiresAtIso,
      previewCode: res.demoOtpPreview,
    };
  },

  async verifyConsentOtp({ challengeId, otpCode, responderId, duration }) {
    const res = await verifyConsentOtp({
      challengeId,
      otpCode,
      responderId,
      duration,
    });
    return {
      grantId: res.grantId,
      durationLabel: duration === '24h' ? '24 Jam' : ACCESS_GRANT.durationLabel,
      modeLabel: ACCESS_GRANT.modeLabel,
      remainingLabel: duration === '24h' ? '24 jam tersisa' : ACCESS_GRANT.remainingLabel,
      expiresAtIso: res.expiresAtIso,
    };
  },

  async getDashboard(grantId) {
    const dashboard = await apiRequest<{
      responder: { id: string; full_name: string };
      activeGrants: Array<{
        id: string;
        case_id: string;
        expires_at: string;
      }>;
    }>(`/responders/dashboard?${new URLSearchParams({ grantId }).toString()}`, {
      method: 'GET',
      role: 'responder',
    });

    const activeGrant =
      dashboard.activeGrants.find((g) => g.id === grantId) || dashboard.activeGrants[0];
    const targetCaseId = activeGrant?.case_id || DEFAULT_CASE_ID;
    const evidence = await this.listCaseEvidence(targetCaseId);

    return {
      responder: {
        responderId: dashboard.responder.id,
        ...RESPONDER,
        name: dashboard.responder.full_name,
        maskedNik: '3174 08•• •••• 0001',
      },
      grant: {
        grantId: activeGrant?.id || grantId,
        durationLabel: ACCESS_GRANT.durationLabel,
        modeLabel: ACCESS_GRANT.modeLabel,
        remainingLabel: ACCESS_GRANT.remainingLabel,
        expiresAtIso:
          activeGrant?.expires_at || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      evidence,
    };
  },

  async listCaseEvidence(caseId) {
    const targetId = caseId === RESPONDER.caseId ? DEFAULT_CASE_ID : caseId;
    const res = await apiRequest<{ evidence: BackendCaseEvidenceRow[] }>(
      `/cases/${targetId}/evidence`,
      {
        method: 'GET',
        role: 'responder',
      }
    );
    return mapCaseEvidence(res.evidence);
  },

  async verifyEvidenceIntegrity(evidenceId) {
    const res = await apiRequest<{
      valid: boolean;
      chain: Array<{ id: string; stored_hash: string; server_ts: string }>;
    }>(`/evidence/${evidenceId}/integrity`, {
      method: 'GET',
      role: 'responder',
    });

    const target = res.chain.find((item) => item.id === evidenceId) || res.chain[res.chain.length - 1];
    const fingerprint = target?.stored_hash
      ? `${target.stored_hash.slice(0, 4)}...${target.stored_hash.slice(-4)}`
      : '0000...0000';

    return {
      evidenceId,
      fingerprint,
      isValid: res.valid,
      events: [
        { label: 'Dicatat dari ponsel', value: 'Terverifikasi SHA-256' },
        {
          label: 'Terkunci di server',
          value: target?.server_ts
            ? new Date(target.server_ts).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              })
            : 'Terkunci',
        },
      ],
    };
  },

  async requestAdditionalEvidence(caseId, evidenceId) {
    const targetId = caseId === RESPONDER.caseId ? DEFAULT_CASE_ID : caseId;
    const res = await apiRequest<{ data: { id: string; status: string } }>(
      `/cases/${targetId}/evidence-requests`,
      {
        method: 'POST',
        role: 'responder',
        body: JSON.stringify({
          requestType: `Kelengkapan untuk bukti ${evidenceId}`,
        }),
      }
    );

    return {
      requestId: res.data.id,
      status: res.data.status === 'open' ? 'pending' : 'pending',
    };
  },
};

export const responderApi: ResponderApi = httpResponderApi;