import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useVaultStore } from '../../store/useVaultStore';

const readEktpNfcMock = vi.fn();

vi.mock('./responderApi', () => ({
  responderApi: {
    readEktpNfc: (...args: unknown[]) => readEktpNfcMock(...args),
  },
}));

import { ResponderNfcScanScreen } from './ResponderNfcScanScreen';

describe('ResponderNfcScanScreen', () => {
  beforeEach(() => {
    useVaultStore.setState(useVaultStore.getInitialState(), true);
    readEktpNfcMock.mockReset();
  });

  it('menyimpan sesi scan NFC sebelum menuju tahap OCR', async () => {
    readEktpNfcMock.mockResolvedValue({
      scanId: 'nfc-scan-123',
      detectedAtIso: '2026-11-30T00:00:00.000Z',
    });

    render(<ResponderNfcScanScreen />);
    fireEvent.click(screen.getByRole('button', { name: 'Tempel & mulai pemindaian demo' }));

    await waitFor(() => {
      expect(useVaultStore.getState().responderFlowSession.nfcScanId).toBe('nfc-scan-123');
    });
  });
});
