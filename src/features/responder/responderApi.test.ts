import { beforeEach, describe, expect, it, vi } from 'vitest';

const apiRequestMock = vi.fn();

vi.mock('../../services/consentService', () => ({
  requestConsentOtp: vi.fn(),
  verifyConsentOtp: vi.fn(),
}));

vi.mock('../../services/supabaseClient', () => ({
  apiRequest: (...args: unknown[]) => apiRequestMock(...args),
}));

import { httpResponderApi } from './responderApi';

describe('httpResponderApi', () => {
  beforeEach(() => {
    apiRequestMock.mockReset();
  });

  it('meminta dashboard untuk grant yang baru diverifikasi', async () => {
    apiRequestMock
      .mockResolvedValueOnce({
        responder: { id: 'responder-1', full_name: 'Raka' },
        activeGrants: [
          {
            id: 'grant-1',
            case_id: 'case-1',
            expires_at: '2026-12-07T10:00:00.000Z',
          },
        ],
      })
      .mockResolvedValueOnce({ evidence: [] });

    await httpResponderApi.getDashboard('grant-1');

    expect(apiRequestMock).toHaveBeenNthCalledWith(
      1,
      '/responders/dashboard?grantId=grant-1',
      expect.objectContaining({ method: 'GET', role: 'responder' }),
    );
  });
});
