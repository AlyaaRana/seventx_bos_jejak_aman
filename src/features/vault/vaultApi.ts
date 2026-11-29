import { apiRequest } from '../../services/supabaseClient';
import type { EvidenceKind, EvidenceRecord } from '../../types/evidence';

export interface EncryptedEvidencePayload {
  cipherTextBase64: string;
  ivBase64: string;
  plaintextSha256?: string;
}

export interface NewEvidenceInput {
  title: string;
  type: EvidenceKind;
  encryptedPayload?: EncryptedEvidencePayload;
}

export interface SyncQueueItem {
  evidenceId: string;
  title: string;
  status: 'queued' | 'uploading' | 'synced';
  progress: number;
}

export interface EvidenceIntegrityCheck {
  evidenceId: string;
  isValid: boolean;
  checkedAtIso: string;
  isDemo: boolean;
}

export interface SyncQueueResult {
  syncedCount: number;
  items: SyncQueueItem[];
}

export interface VaultApi {
  listEvidence(): Promise<EvidenceRecord[]>;
  saveEvidence(input: NewEvidenceInput): Promise<EvidenceRecord>;
  checkEvidenceIntegrity(evidenceId: string): Promise<EvidenceIntegrityCheck>;
  listSyncQueue(): Promise<SyncQueueItem[]>;
  retrySyncQueue(wifiOnly: boolean): Promise<SyncQueueResult>;
}

interface BackendEvidenceRow {
  id: string;
  media_type: EvidenceKind;
  plaintext_sha256: string;
  current_hash: string;
  iv_base64: string | null;
  server_ts: string;
  sync_status: 'pending' | 'synced' | 'failed';
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export async function computeSha256FromBytes(bytes: Uint8Array): Promise<string> {
  const safeBytes = new Uint8Array(bytes);
  const buffer = await crypto.subtle.digest('SHA-256', safeBytes);
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function encryptBytesForVault(
  rawBytes: Uint8Array,
  passphrase = 'jejak-aman-vault-key'
): Promise<EncryptedEvidencePayload> {
  const safeBytes = new Uint8Array(rawBytes);
  const plaintextSha256 = await computeSha256FromBytes(safeBytes);
  const keyMaterial = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(passphrase)
  );
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyMaterial,
    { name: 'AES-GCM' },
    false,
    ['encrypt']
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    safeBytes
  );

  return {
    cipherTextBase64: bytesToBase64(new Uint8Array(encryptedBuffer)),
    ivBase64: bytesToBase64(iv),
    plaintextSha256,
  };
}

function formatEvidenceTimestamp(iso: string): string {
  const date = new Date(iso);
  return (
    date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
    }) +
    ' · ' +
    date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })
  );
}

function mapEvidenceRow(row: BackendEvidenceRow, index: number, customTitle?: string): EvidenceRecord {
  const labelMap: Record<EvidenceKind, string> = {
    photo: 'Foto Bukti',
    audio: 'Rekaman Suara',
    note: 'Catatan Kronologi',
    document: 'Dokumen Bukti',
  };
  return {
    id: row.id,
    title: customTitle || `${labelMap[row.media_type] || 'Bukti'} #${String(index + 1).padStart(2, '0')}`,
    timestamp: formatEvidenceTimestamp(row.server_ts),
    sha256Hex: row.current_hash || row.plaintext_sha256,
    type: row.media_type,
    ivBase64: row.iv_base64 ?? undefined,
  };
}

export const httpVaultApi: VaultApi = {
  async listEvidence() {
    const res = await apiRequest<{ data: BackendEvidenceRow[] }>('/vault/evidence', {
      method: 'GET',
      role: 'victim',
    });
    return res.data.map((row, idx) => mapEvidenceRow(row, res.data.length - 1 - idx));
  },

  async saveEvidence(input) {
    const encrypted =
      input.encryptedPayload ??
      (await encryptBytesForVault(new TextEncoder().encode(input.title)));

    const plaintextSha256 =
      encrypted.plaintextSha256 ??
      (await computeSha256FromBytes(new TextEncoder().encode(`${input.title}:${encrypted.cipherTextBase64}`)));

    const res = await apiRequest<{ data: BackendEvidenceRow }>('/vault/evidence', {
      method: 'POST',
      role: 'victim',
      body: JSON.stringify({
        clientLocalId: crypto.randomUUID(),
        mediaType: input.type,
        cipherTextBase64: encrypted.cipherTextBase64,
        ivBase64: encrypted.ivBase64,
        plaintextSha256,
      }),
    });

    return {
      ...mapEvidenceRow(res.data, 0, input.title),
      cipherTextBase64: encrypted.cipherTextBase64,
    };
  },

  async checkEvidenceIntegrity(evidenceId) {
    const res = await apiRequest<{ valid: boolean }>(`/vault/evidence/${evidenceId}/integrity`, {
      method: 'GET',
      role: 'victim',
    });
    return {
      evidenceId,
      isValid: res.valid,
      checkedAtIso: new Date().toISOString(),
      isDemo: false,
    };
  },

  async listSyncQueue() {
    const res = await apiRequest<{
      items: Array<{
        id: string;
        media_type: EvidenceKind;
        sync_status: 'pending' | 'synced' | 'failed';
      }>;
    }>('/vault/sync-queue', {
      method: 'GET',
      role: 'victim',
    });

    return res.items.map((item, idx) => ({
      evidenceId: item.id,
      title: `Bukti #${String(idx + 1).padStart(2, '0')}`,
      status: item.sync_status === 'synced' ? 'synced' : 'queued',
      progress: item.sync_status === 'synced' ? 100 : 0,
    }));
  },

  async retrySyncQueue(wifiOnly) {
    void wifiOnly;
    const items = await this.listSyncQueue();
    const pendingIds = items.filter((i) => i.status !== 'synced').map((i) => i.evidenceId);

    if (pendingIds.length > 0) {
      await apiRequest('/vault/sync-queue/retry', {
        method: 'POST',
        role: 'victim',
        body: JSON.stringify({ clientLocalIds: pendingIds }),
      });
    }

    const updated = await this.listSyncQueue();
    return {
      syncedCount: updated.filter((i) => i.status === 'synced').length,
      items: updated,
    };
  },
};

export const vaultApi: VaultApi = httpVaultApi;