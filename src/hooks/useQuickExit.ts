import { useEffect, useCallback } from 'react';
import { useVaultStore } from '../store/useVaultStore';

export const useQuickExit = () => {
  const { lockVault, setScreen } = useVaultStore();

  const executeQuickExit = useCallback(() => {
    lockVault();
    setScreen('s03-calculator');
    sessionStorage.clear();
  }, [lockVault, setScreen]);

  useEffect(() => {
    
    
    
    
  }, [executeQuickExit]);

  return { executeQuickExit };
};