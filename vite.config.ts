import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';

const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
const commit = execSync('git describe --always --dirty --exclude "*"').toString().trim();
// Two builds of uncommitted work must not share a name: the offline copy is kept by name.
const build = commit.endsWith('dirty') ? `${commit}-${Date.now()}` : commit;

// No server at all: the app is a static SPA. Unknown paths get the SPA shell via
// 404.html, which is what GitHub Pages serves for them.
export default defineConfig({
  plugins: [
    sveltekit({
      adapter: adapter({ fallback: '404.html' }),
      prerender: { handleUnseenRoutes: 'ignore' },
      version: { name: `${version} (${build})`, pollInterval: 0 },
      // Registered in app-update.svelte.ts, which also offers the new versions.
      serviceWorker: { register: false },
    }),
  ],
});
