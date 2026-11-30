import { useEffect, useState } from 'react';

export function useElapsedSeconds(running: boolean): number {
  const [state, setState] = useState({ running, elapsed: 0 });

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(
      () => setState((current) => ({
        running,
        elapsed: current.running === running ? current.elapsed + 1 : 1,
      })),
      1000,
    );
    return () => window.clearInterval(interval);
  }, [running]);

  return running ? (state.running === running ? state.elapsed : 0) : 0;
}

export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
