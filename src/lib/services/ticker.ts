/** Calls `onTick` every second, also in a hidden tab. Returns the stop function. */
export function startTicker(onTick: () => void): () => void {
  const worker = new Worker(new URL('./tick.worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = onTick;
  return () => worker.terminate();
}
