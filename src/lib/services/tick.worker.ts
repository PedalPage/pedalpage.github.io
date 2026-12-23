// The 1 Hz clock runs in a worker: browsers throttle page timers in hidden tabs, not these.
setInterval(() => postMessage(null), 1000);
