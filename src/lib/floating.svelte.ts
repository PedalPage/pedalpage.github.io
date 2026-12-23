// The floating ride window. It stays open while the rider visits other pages.
import { mount, unmount } from 'svelte';
import FloatingRide from './components/FloatingRide.svelte';
import { openFloatingWindow } from './services/floating-window';

class FloatingRideWindow {
  open = $state(false);
  #window: Window | null = null;

  async toggle(): Promise<void> {
    if (this.#window) return this.#window.close();
    const floating = await openFloatingWindow(460, 640);
    const content = mount(FloatingRide, {
      target: floating.document.body,
      props: { onover: () => floating.close() },
    });
    this.#window = floating;
    this.open = true;
    // Also fires when the rider closes the window with its own button.
    floating.addEventListener('pagehide', () => {
      void unmount(content);
      this.#window = null;
      this.open = false;
    });
  }
}

export const floatingRide = new FloatingRideWindow();
