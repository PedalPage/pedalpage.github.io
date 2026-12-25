# AGENTS.md

Guidance for AI agents in this repo. This is a map, not a manual — read the code and
[docs/plan.md](docs/plan.md) for anything not covered here.

## Commands

Gates are declared once in `.gates.yml` (`format`, `lint`, `typecheck`, `test`, `build`,
`sast` = `pnpm audit`). `scripts/gate.sh` runs them and CI calls the same script.

- `bash scripts/gate.sh --quick`: format + lint + typecheck + test, the inner loop.
- `bash scripts/gate.sh lint test`: only the named gates.
- **Run `bash scripts/gate.sh` (all gates) before declaring a task done.**

Single test: `pnpm vitest run <file>`. Dev server: `pnpm dev`. Format: `pnpm format`.

## Lint rules (all errors, zero warnings)

- ESLint js/typescript-eslint/svelte recommended, `complexity` 15, `max-lines-per-function`
  300, `--max-warnings 0`; `svelte-check --fail-on-warnings` with TS `strict`; Prettier.
- Any source file over 1000 lines fails (`scripts/check_size.sh`).
- TypeScript is pinned to 6.0.x until typescript-eslint supports 7.

## Architecture

Browser-only SvelteKit 5 (runes) app, `adapter-static`, no server. See `docs/plan.md`.

- `src/lib/core/` — pure logic (BLE parsers, ZWO, session state machine, metrics, export).
  No browser APIs. Fully unit-tested.
- `src/lib/services/` — browser adapters (Web Bluetooth, IndexedDB, files, session tick).
  All I/O lives here.
- `src/lib/*.svelte.ts` — shared rune stores. `src/lib/components/` — reusable UI.
- `src/routes/` — pages.
- `src/service-worker/` — offline copy of the app; `app-update.svelte.ts` offers new versions.

## Releases

- **Every push to `main` goes live** (CI publishes it to GitHub Pages), so each push needs a higher
  `version` in `package.json` and an entry for that version in `CHANGELOG.md`.
- CI stops the release without them. Run `bash scripts/check_release.sh` before a push.
- Patch for fixes and texts, minor for new features. No "Unreleased" section on `main`.

## Code style

- Comments: 2 lines max, explain _why_ not _what_.
- Tests live next to the code (`foo.test.ts`), pin behavior, not implementation.
- TDD (red -> green) for new behavior/bug fixes in `core/` and frontend helpers.
- A new eslint-disable needs a one-line justification.

## Key constraints

- **Never copy or translate OpenCycling code (GPL), tests included.** Write from public
  specs; the license must stay open. Ideas and behavior may be reused.
- Chrome/Edge only (Web Bluetooth). `requestDevice` needs a user gesture.
- Device filters: by advertised service (FTMS, HRS, CSC) plus name prefix.
- Docs, code and comments in English; conversation with the author is in Hungarian.
