import { beforeEach, describe, expect, it } from 'vitest';
import { useVaultStore } from './useVaultStore';

describe('useVaultStore', () => {
  beforeEach(() => {
    useVaultStore.setState(useVaultStore.getInitialState(), true);
  });

  it('menyiapkan PIN, membuka brankas, dan mengunci kembali', () => {
    const store = useVaultStore.getState();

    store.setupNewPin('2468');
    expect(useVaultStore.getState()).toMatchObject({
      hasSetupPin: true,
      secretPin: '2468',
      isVaultUnlocked: true,
      screen: 's04-vault-home',
    });

    useVaultStore.getState().lockVault();
    expect(useVaultStore.getState()).toMatchObject({
      isVaultUnlocked: false,
      screen: 's03-calculator',
    });

    expect(useVaultStore.getState().unlockVaultWithPIN('2468')).toBe(true);
    expect(useVaultStore.getState().isVaultUnlocked).toBe(true);
    expect(useVaultStore.getState().unlockVaultWithPIN('1111')).toBe(false);
  });

  it('menyimpan bukti baru di urutan teratas', () => {
    useVaultStore.getState().addEvidence({
      id: 'evidence-1',
      title: 'Foto bukti',
      timestamp: '2026-11-29T10:00:00.000Z',
      sha256Hex: 'abc123',
      type: 'photo',
    });

    expect(useVaultStore.getState().evidenceList[0]).toMatchObject({
      id: 'evidence-1',
      title: 'Foto bukti',
      type: 'photo',
    });
  });

  it('meneruskan challenge OTP ke peran pendamping tanpa membawa sesi lain', () => {
    const otpChallenge = {
      challengeId: 'challenge-1',
      maskedEmail: 'm***a@demo.id',
      expiresAtIso: '2026-12-01T10:00:00.000Z',
      previewCode: '899600',
    };

    useVaultStore.getState().updateResponderFlowSession({
      nfcScanId: 'old-scan',
      otpChallenge,
    });

    useVaultStore.getState().setScreen('s04-vault-home');
    expect(useVaultStore.getState().responderFlowSession.otpChallenge).toEqual(otpChallenge);

    useVaultStore.getState().setRole('responder');

    expect(useVaultStore.getState().responderFlowSession).toEqual({
      nfcScanId: null,
      identity: null,
      otpChallenge,
      grant: null,
    });

    useVaultStore.getState().setRole('survivor');
    expect(useVaultStore.getState().responderFlowSession.otpChallenge).toBeNull();
  });
});
