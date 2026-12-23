/** Keeps the screen on until the returned function is called. */
export function keepScreenOn(): () => void {
  let lock: WakeLockSentinel | null = null;
  let wanted = true;
  const request = async () => {
    // The browser drops the lock whenever the page is hidden, and refuses it meanwhile.
    if (!navigator.wakeLock || document.visibilityState !== 'visible') return;
    try {
      const granted = await navigator.wakeLock.request('screen');
      if (wanted) lock = granted;
      else await granted.release();
    } catch {
      // Refused, e.g. on low battery: the ride works without it.
    }
  };
  document.addEventListener('visibilitychange', request);
  void request();
  return () => {
    wanted = false;
    document.removeEventListener('visibilitychange', request);
    void lock?.release();
  };
}
