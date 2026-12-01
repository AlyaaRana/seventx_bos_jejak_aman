import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { CalculatorDisguise } from './CalculatorDisguise';
import { useVaultStore } from '../../store/useVaultStore';

describe('CalculatorDisguise', () => {
  beforeEach(() => {
    useVaultStore.setState(useVaultStore.getInitialState(), true);
  });

  it('unlocks with the same PIN, including a leading zero', () => {
    useVaultStore.getState().setupNewPin('0123');
    useVaultStore.getState().lockVault();
    render(<CalculatorDisguise />);

    for (const digit of ['0', '1', '2', '3']) {
      fireEvent.click(screen.getByRole('button', { name: digit }));
    }

    fireEvent.click(screen.getByRole('button', { name: '=' }));

    expect(useVaultStore.getState()).toMatchObject({
      isVaultUnlocked: true,
      screen: 's04-vault-home',
    });
  });
});
