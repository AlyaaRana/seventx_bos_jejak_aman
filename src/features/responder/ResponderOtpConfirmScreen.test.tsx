import { StrictMode } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVaultStore } from '../../store/useVaultStore';

const requestConsentOtpMock = vi.fn();

vi.mock('./responderApi', () => ({
  responderApi: {
    requestConsentOtp: (...args: unknown[]) => requestConsentOtpMock(...args),
    verifyConsentOtp: vi.fn(),
  },
}));

import { ResponderOtpConfirmScreen } from './ResponderOtpConfirmScreen';

describe('ResponderOtpConfirmScreen', () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    useVaultStore.setState(useVaultStore.getInitialState(), true);
    requestConsentOtpMock.mockReset();
  });

  it('requests one OTP challenge in StrictMode when none exists', async () => {
    requestConsentOtpMock.mockResolvedValue({
      challengeId: 'challenge-1',
      maskedEmail: 'm***a@demo.id',
      expiresAtIso: '2026-12-01T10:00:00.000Z',
      previewCode: '899600',
    });

    useVaultStore.getState().updateResponderFlowSession({
      identity: {
        responderId: 'responder-1',
        initials: 'RK',
        name: 'Raka',
        institution: 'LBH',
        caseId: 'case-1',
        maskedNik: '••••',
      },
    });

    render(
      <StrictMode>
        <ResponderOtpConfirmScreen />
      </StrictMode>,
    );

    await waitFor(() => {
      expect(useVaultStore.getState().responderFlowSession.otpChallenge?.challengeId).toBe('challenge-1');
    });

    expect(requestConsentOtpMock).toHaveBeenCalledTimes(1);
  });

  it('uses the OTP challenge passed from the survivor without requesting another', () => {
    useVaultStore.getState().updateResponderFlowSession({
      identity: {
        responderId: 'responder-1',
        initials: 'RK',
        name: 'Raka',
        institution: 'LBH',
        caseId: 'case-1',
        maskedNik: '••••',
      },
      otpChallenge: {
        challengeId: 'survivor-challenge',
        maskedEmail: 'm***a@demo.id',
        expiresAtIso: '2026-12-01T10:00:00.000Z',
        previewCode: '899600',
      },
    });

    render(<ResponderOtpConfirmScreen />);

    expect(screen.getByText('Kode OTP Aktif: 899600')).toBeTruthy();
    expect(requestConsentOtpMock).not.toHaveBeenCalled();
  });
});
