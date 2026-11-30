import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiRequestMock = vi.fn();

vi.mock('./supabaseClient', () => ({
  apiRequest: (...args: unknown[]) => apiRequestMock(...args),
}));

import {
  fetchConsentHistory,
  requestConsentOtp,
  revokeConsentGrant,
  verifyConsentOtp,
} from './consentService';

describe('consentService', () => {
  beforeEach(() => {
    apiRequestMock.mockReset();
  });

  it('meminta OTP persetujuan dengan durasi yang dipilih', async () => {
    apiRequestMock
      .mockResolvedValueOnce({ responders: [{ user_id: 'responder-1' }] })
      .mockResolvedValueOnce({
        grantId: 'grant-1',
        otpExpiresAt: '2026-11-30T12:00:00.000Z',
        demoOtpPreview: '123456',
      });

    const result = await requestConsentOtp({
      responderId: 'raka@lbh.id',
      duration: '24h',
    });

    expect(result.challengeId).toBe('grant-1');
    expect(result.demoOtpPreview).toBe('123456');
    expect(apiRequestMock).toHaveBeenLastCalledWith(
      '/consents/otp/request',
      expect.objectContaining({
        role: 'victim',
        method: 'POST',
      }),
    );
  });

  it('memverifikasi OTP dan mencabut izin', async () => {
    apiRequestMock
      .mockResolvedValueOnce({ data: { id: 'grant-1', expires_at: '2026-11-30T12:00:00.000Z' } })
      .mockResolvedValueOnce({ success: true });

    await expect(
      verifyConsentOtp({
        challengeId: 'grant-1',
        otpCode: '123456',
        responderId: 'responder-1',
        duration: '7d',
      }),
    ).resolves.toMatchObject({ granted: true, grantId: 'grant-1' });

    expect(apiRequestMock).toHaveBeenNthCalledWith(
      1,
      '/consents/otp/verify',
      expect.objectContaining({
        method: 'POST',
        role: 'victim',
        body: JSON.stringify({
          grantId: 'grant-1',
          otpCode: '123456',
          responderId: 'responder-1',
          duration: '7d',
        }),
      }),
    );

    await revokeConsentGrant('grant-1');
    expect(apiRequestMock).toHaveBeenLastCalledWith(
      '/consents/revoke',
      expect.objectContaining({
        role: 'victim',
        method: 'POST',
      }),
    );
  });

  it('mengambil riwayat persetujuan', async () => {
    apiRequestMock.mockResolvedValueOnce({
      grants: [],
      activities: [],
    });

    await expect(fetchConsentHistory()).resolves.toEqual({
      grants: [],
      activities: [],
    });
  });
});
