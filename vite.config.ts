import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';

// No server at all: the app is a static SPA. Unknown paths get the SPA shell via
// 404.html, which is what GitHub Pages serves for them.
export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter({ fallback: '404.html' }),
      prerender: { handleUnseenRoutes: 'ignore' },
    }),
  ],
});
