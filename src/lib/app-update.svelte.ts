// Installs the offline copy of the app, and tells when a new version is ready.
import { dev } from '$app/env';
import { resolve } from '$app/paths';

class AppUpdate {
  ready = $state(false);
  #registration: ServiceWorkerRegistration | undefined;

  async start(): Promise<void> {
    if (dev || !('serviceWorker' in navigator)) return;
    const registration = await navigator.serviceWorker.register(
      `${resolve('/(site)')}service-worker.js`,
      {
        type: 'module',
      },
    );
    this.#registration = registration;
    this.#look();
    registration.addEventListener('updatefound', () => {
      registration.installing?.addEventListener('statechange', () => this.#look());
    });
    document.addEventListener('visibilitychange', () => {
      // Fails without internet, which is fine.
      if (document.visibilityState === 'visible') registration.update().catch(() => undefined);
    });
  }

  /** Reloads this tab only: another one may be in a ride. */
  restart(): void {
    const reload = () => location.reload();
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true });
    this.#registration?.waiting?.postMessage('activate');
  }

  #look(): void {
    // Without a controller this is the first install, not an update.
    this.ready = Boolean(this.#registration?.waiting && navigator.serviceWorker.controller);
  }
}

export const appUpdate = new AppUpdate();
