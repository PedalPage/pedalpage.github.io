// Simulator mode: the whole app on simulated devices. It is chosen when the page loads.
const KEY = 'pedalpage-simulator';

export const simulated =
  new URLSearchParams(location.search).has('sim') || sessionStorage.getItem(KEY) === 'on';

/** Reloads the page in the other mode. Only this tab changes, so it cannot linger. */
export function setSimulator(on: boolean): void {
  if (on) sessionStorage.setItem(KEY, 'on');
  else sessionStorage.removeItem(KEY);
  location.assign(location.pathname);
}
