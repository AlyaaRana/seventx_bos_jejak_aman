import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useQuickExit } from './useQuickExit';
import { useVaultStore } from '../store/useVaultStore';

describe('useQuickExit', () => {
  beforeEach(() => {
    useVaultStore.setState(useVaultStore.getInitialState(), true);
    sessionStorage.setItem('demo-key', 'demo-value');
  });

  it('mengunci brankas, membuka kalkulator, dan menghapus sessionStorage', () => {
    useVaultStore.getState().setupNewPin('2468');
    const { result } = renderHook(() => useQuickExit());

    act(() => result.current.executeQuickExit());

    expect(useVaultStore.getState()).toMatchObject({
      isVaultUnlocked: false,
      screen: 's03-calculator',
    });
    expect(sessionStorage.getItem('demo-key')).toBeNull();
  });
});
