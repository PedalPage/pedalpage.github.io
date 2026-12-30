# PedalPage plan

Status: phases 0-7 are built, 1.0.0 is public, see [phase 8](phase-8.md) for what is open.

## Goal

A browser-only indoor cycling trainer: no installer, no backend. The user opens a URL in
Chrome or Edge, pairs the trainer and HRM, rides an ERG workout and downloads a `.fit` file to
upload to Strava by hand.

PedalPage is a separate project, started from scratch. It takes ideas, but no code, from
[OpenCycling](https://github.com/szunyog/opencycling) (Tauri desktop app); see
[Relation to OpenCycling](#relation-to-opencycling-ideas-not-code). Scope: ride a `.zwo`
workout opened from the rider's own files, with three new session features (see
[New features](#new-features)). Multi-day training plans stay outside the app.

## Decisions taken

| Topic           | Decision                                                                |
| --------------- | ----------------------------------------------------------------------- |
| Project         | Own repo, own history; no code from OpenCycling                         |
| License         | AGPL-3.0 (decided 2026-12-23); all code is written from specs           |
| Runtime         | 100% client-side TypeScript, static hosting (HTTPS)                     |
| Framework       | SvelteKit 5 (runes) with `adapter-static`                               |
| BLE             | Web Bluetooth (Chrome/Edge desktop, Android Chrome)                     |
| Devices         | Trainer (FTMS), heart rate monitor (HRS), optional cadence sensor (CSC) |
| Cadence source  | Cadence sensor when connected and fresh, else trainer cadence           |
| Storage         | IndexedDB in the browser + JSON backup export/import                    |
| Data migration  | None: start fresh, no import from the OpenCycling desktop app           |
| Strava          | `.fit` download, manual upload (TCX as an alternative)                  |
| Updates         | A deploy is the update                                                  |
| Fine-tune step  | Fixed 1 W and 10 s per click                                            |
| Fine-tune scope | One block only, no "apply to all repeats"                               |
| Block averages  | Include zero-power / zero-cadence seconds; paused seconds excluded      |
| Workouts        | `.zwo` file opened on the ride page, read in the browser only           |
| Training plans  | Out of scope: managed outside the app; no plan tracking or weekly load  |

Accepted platform limits: no Safari/iOS, no Firefox (no Web Bluetooth). After a page reload,
devices are re-paired through the browser picker (one click each).

## Target architecture

```
src/
  lib/
    core/        pure logic, no browser APIs, fully unit-tested
      ble/                   FTMS, HRS, CSC parsers, ERG commands, crank cadence
      workout/               ZWO parsing (DOMParser), workout model, flattening
      session/               state machine, cadence source, fine-tune, block stats
      metrics.ts             power zones, NP, IF, TSS
      export/fit.ts, tcx.ts  activity file builders
    services/    browser adapters (I/O)
      types.ts               device interface shared by the real and simulated services
      ble.ts                 Web Bluetooth: picker, notifications, control point
      device-link.ts         connect/reconnect loop of one device
      event-log.ts           optional diagnostic log
      erg-writer.ts          ERG writes: serialized, coalesced, keep-alive
      ble-sim.ts             simulated trainer/HRM for dev without hardware
      store.ts               IndexedDB (Dexie): sessions, samples, settings
      ride.ts                one ride: drives core/session, records and saves samples
      ticker.ts              1 Hz tick from a Web Worker (tick.worker.ts)
      wake-lock.ts           keeps the screen on during a ride
      files.ts               workout file reading, .fit/.tcx/backup download
    *.svelte.ts  rune stores, calling services
    components/  reusable UI
  routes/        pages
```

Rule: `core/` stays pure, I/O lives only in `services/`.

## Relation to OpenCycling: ideas, not code

OpenCycling is GPL-3.0 and mostly written by its upstream author. To keep the
choice of PedalPage's license open, **no OpenCycling code is copied or translated**,
tests included. Every module is written from public specifications, and its tests are
written from the same specs. Ideas, feature behavior and lessons learned may be reused.

| Area                          | PedalPage                                  | Written from                                                         |
| ----------------------------- | ------------------------------------------ | -------------------------------------------------------------------- |
| FTMS, HRS, CSC, Cycling Power | `core/ble/`: `ftms.ts`, `hrs.ts`, `csc.ts` | Bluetooth SIG service specifications (FTMS 1.0, HRS, CSCS, CPS)      |
| ERG control, reconnect        | `services/erg-writer.ts`, `device-link.ts` | FTMS control point spec + [Spike findings](#spike-findings)          |
| Simulated devices             | `services/ble-sim.ts`                      | Own design, same interface as `ble.ts`                               |
| Session state machine         | `core/session/`                            | Own design (Running/Paused/Ramp/Finished)                            |
| ZWO workouts                  | `core/workout/`                            | Public ZWO format descriptions                                       |
| Metrics                       | `core/metrics.ts`                          | Published formulas (Coggan power zones, NP, IF, TSS)                 |
| TCX / FIT export              | `core/export/`                             | Garmin TCX schema; FIT protocol and profile, own encoder (see below) |
| Storage schema                | `services/store.ts`                        | Own design, see [Storage](#storage)                                  |
| UI                            | `routes/`, `lib/components/`               | New design, different from OpenCycling                               |
| Aero (TF.js pose)             | later                                      | Not in the first scope                                               |

**FIT export:** the Garmin FIT SDK license allows using the FIT protocol in our own software,
but not putting the SDK's code under a copyleft license. PedalPage has its own small FIT encoder
(`core/export/fit-writer.ts`, `fit.ts`), and the tests read the files back with an own decoder,
`test-fit-decoder.ts`. After a change of the format, check a file with another program too.

## BLE

- `navigator.bluetooth.requestDevice` per device role, filtering by advertised service
  (FTMS `0x1826`, HRS `0x180D`, CSC `0x1816`) plus name prefixes (`VANRYSEL`, `D500`,
  `Polar`). `optionalServices` lists every service read later, including Cycling Power
  (`0x1818`), or Chrome hides it.
- Indoor Bike Data notifications feed `ftms.ts`. ERG targets go to the control point
  (`0x2AD9`): request control, then set target power, re-sent every 10 s as a keep-alive.
- Cadence sensor: CSC Measurement (`0x2A5B`) crank data through `CrankCadence`. Reject a
  sensor whose CSC Feature has no crank support.
- ERG writes are serialized (Web Bluetooth rejects overlapping GATT operations) and
  coalesced: while a write is in flight only the latest target is kept, so fast `+`/`-`
  clicks send one write, not one per click.
- **Reconnect within a page session works:** on `gattserverdisconnected`, call
  `device.gatt.connect()` again on the same `BluetoothDevice`, no picker needed. Retry every
  3 s with **no attempt limit** while the session runs, and also when the first connect
  fails (sleeping sensors refuse it). Without a ride a lost device is given up on after 5 failed
  attempts, and the rider connects it again. Treat 2 failed ERG writes in a row as "link is down".
- A free block simulates a road with the rider's slope (`core/session/slope.ts`), the virtual gears of
  a bike with one cog. Measured on the D100 (2026-12-24): W = 3.1 v + 680 v × slope + 0.24 v³ (v in
  m/s, slope as a fraction), so a 0.2% step is about 16 W at 42 km/h.
- Stopping to pedal after the end of the session releases the trainer by simulating a flat road
  (control point `0x11`, 0% grade), with Stop as the fallback. Stop alone had no effect on
  the D100; the flat road works (both tried 2026-12-22): power follows speed within 1-2 s, and a new ERG target takes over again without a new control request.
- Diagnostic log (`services/event-log.ts`): off by default, turned on at the devices page, shown there live,
  kept in memory, saved as a file (`logs/` is git-ignored for these). Only "Clear log" or a reload empties it. Holds raw packets, ERG writes with their answers, status changes.
- After a reload, devices must be picked again. `navigator.bluetooth.getDevices()` can restore
  them silently where the browser supports it; the picker is the fallback.
- `requestDevice` needs a user gesture: the "Connect" buttons stay explicit clicks.

## Simulator mode

- Switched on at the devices page (or with `?sim`), for this tab only. The whole app then runs
  on a simulated trainer, HR strap and cadence sensor (`services/ble-sim.ts`), connected by
  themselves: power follows the ERG target, heart rate follows power.
- A bar on every page stops and starts the pedaling, breaks the trainer connection for 10 s,
  and leaves the mode.
- Simulated rides go to their own database (`pedalpage-simulator`), so they never reach the
  real history or a backup. The FTP is shared with the real mode.

## Session timing

- Hidden tabs throttle main-thread timers (down to once per minute after ~5 min). Run the
  1 Hz tick in a **dedicated Web Worker**: worker timers are not subject to intensive
  throttling. BLE notifications keep arriving regardless.
- Request a **Screen Wake Lock** while a session runs, and re-acquire it on
  `visibilitychange`.
- Save samples to IndexedDB incrementally (e.g. every 10 s) so a crash or closed tab keeps
  the ride; offer "resume or save" for an unfinished session on next load.

## Session behavior

Decided 2026-12-21. Pure state machine in `core/session/`, driven by the 1 Hz tick.

- **Start:** the ride page has two steps (`RideSetup.svelte`): devices, then the workout with a
  preview. The first one is skipped while the trainer is connected. **Start ride** arms the
  session; the clock starts at the first pedaling. Until then another workout can be opened
  and nothing is stored.
- **Pedaling** means cadence > 0 from the active cadence source; without any cadence
  source, power ≥ 10 W.
- **Auto-pause** after 5 s without pedaling; pedaling again resumes. A **Pause** button
  exists too, and a manual pause is resumed only by the Resume button.
- **Resume ramp:** after any pause the ERG target starts at 50% of the block target and
  rises linearly to 100% over 10 s.
- **Trainer lost:** the session pauses until the trainer reconnects, then continues like
  an auto-pause (pedaling resumes it, with the resume ramp).
- **Block navigation:** next and previous block buttons. Previous goes to the start of the
  previous block (or of the first block). A block ridden more than once accumulates its
  stats over all visits.
- **End:** after the last block the session finishes by itself, is saved, and the summary is
  shown. A Stop button ends it early. The trainer keeps the last target until the rider
  stops pedaling, because the released (flat road) load can be harder than a cool-down.
- **Recovery:** a ride the app was closed on is offered on the ride page: continue it (from
  the last saved position, at most 10 s back) or save it as it is.
- Elapsed time counts ridden seconds only; the workout position moves with riding and with
  block navigation.

## Opening workouts

Files never leave the machine: there is no server, the browser reads them locally.

- The ride page opens a `.zwo` file with `<input type="file" accept=".zwo">`, shows its blocks
  and starts it with a button. There is no separate workouts page and no remembered folder (dropped
  2026-12-22: not needed).
- The app keeps no copy of the file; each ride stores the workout it was ridden with.

## Storage

- Dexie over IndexedDB (`services/store.ts`). Object stores: `sessions` (each keeps a copy
  of its workout, the FTP and the fine-tune deltas), `samples` (one per ridden second,
  keyed by session and time), `settings` (FTP).
- Call `navigator.storage.persist()` at first run so the browser does not evict data.
- Settings page: "Export backup" (one JSON file, `core/backup.ts`) and "Import backup", for
  moving between browsers/machines. Import adds rides and skips any with a start time
  already present.
- Speed and distance are computed from power and weight on a virtual flat road (`core/speed.ts`).
  The trainer's own speed follows the gear in ERG mode, so it can be far too high.
  It is still stored with the samples. Rides without a weight count with 75 kg.
- What Strava reads from the `.fit` file, and why pauses are left out of it:
  [strava-upload.md](strava-upload.md).
- History page: finished rides, newest first; a ride's page has the summary, the `.fit` and
  `.tcx` downloads (also offered right after a ride) and delete.
- Ride files are named from the local start time and the workout, e.g.
  `2026-12-21-1900-sweet-spot-3x12-perc.fit`. Simulated rides get `-simulated` at the end.

## New features

All three live on the session page.

### 1. Workout profile with progress

- Show the full workout profile (blocks as zone-colored bars/ramps, height = target power)
  as a large chart on the session page.
- Progress indicator: a vertical cursor at the position. A shadow covers the ridden part,
  with the actual power line on top; the remaining part keeps its full color.
- The current block is underlined. Fine-tune changes (feature 2) redraw the profile with the
  adjusted targets.

### 2. Fine-tune per block (+/-)

- Each row in the block list gets `-` / `+` buttons next to the target power.
- Power step: fixed 1 W per click. The length has its own `-` / `+`, 10 s per click. The row shows the adjusted value in
  the theme's "changed" color, with the delta as a tooltip.
- Applies to that one block only, also within repeated intervals.
- Allowed on the current and future blocks; past blocks are locked. A block keeps at least
  10 s, and the current one cannot get shorter than what is ridden of it.
- On the current block the new target goes to the trainer immediately (through the
  post-resume ramp logic if paused). Fast clicks are coalesced into one ERG write (see
  [BLE](#ble)).
- Ramps: the delta shifts both start and end power.
- Adjustments are stored with the session (per-block delta), not written back to the ZWO.
- No target goes below 0 W; free blocks have nothing to adjust.
- Pure logic in `core/session/adjustments.ts` (`nudge`, `nudgeLength`, `adjustBlocks`), done.

### 3. Per-block averages

- Each block row shows average power, heart rate and cadence for that block.
- The current block updates live; finished blocks show their final values; future blocks
  show `—`.
- Computed from the 1 Hz samples tagged with the block index, counting all active seconds
  (zero power / zero cadence included) and skipping paused seconds. Kept as running sums,
  so no recomputation per tick. A block revisited through block navigation accumulates
  over all visits.
- Same per-block table on the history detail page (computed from stored samples).
- Missing values (e.g. no HR strap) are left out of that metric only.
- Pure logic in `core/session/block-stats.ts` (`addSample`, `blockStatsOf`,
  `blockAverages`), done.

### 4. Off-target warning

- Power and cadence turn to the theme's warning color, with an arrow showing which way to
  correct, when they are more than 5% off the target.
- Judged on a 3 s average, after 3 s outside, and not in the first 10 s of a block or after a
  pause. The raw values would warn several times as often.
- Warning colors: Cool-warm `#ff7ac3`, Ember `#ff86d0`, Glacier `#ff7f78`; red is taken by Z6.
- Pure logic in `core/session/off-target.ts` (`watchTarget`).

### 5. Ride chart

- The summary after a ride and the history page show power (over its colored targets), heart
  rate and cadence under each other on one axis of ridden time, with a shared cursor.
- No speed: it is computed from the power, so it would tell nothing new.
- Data in `core/ride-chart.ts`, drawn by `RideChart.svelte`.

### 6. From the coach's list (2026-12-23)

- **Laps:** a `.fit` lap per stretch ridden of a block. A pause does not split it, a jump does.
- **Targets** are stored with every second (`targetW`, without the resume ramp), so a change in
  the middle of a block shows from where it was made. Rides from before keep the old display.
- **Pauses** are listed in the summary and marked on the chart; the `.fit` still leaves them out.
- **Stop** needs a second press within 4 s; a double click does not count.
- **Heart rate limit** per block: limit, from which minute, and an easier target. Judged on the
  30 s average with at least 15 s over it. The app only offers the easier target, it never
  eases off by itself. Set with the heart button of the block, also in the floating window, or
  in the workout file with PedalPage's own attributes on a block: `HrLimit` (bpm),
  `HrLimitAfter` (s), `HrLimitPower` (share of FTP, 95% of the target if missing). Not tried
  yet whether other apps open such a file.
- **Low cadence guard:** below 60 rpm for 5 s the target is halved, from 75 rpm for 3 s it comes
  back with the resume ramp. Blocks with a target cadence under 75 use target - 15 and - 5.
  Off in the first 10 s after a start or pause; can be switched off in the settings.
- **Sounds** (Web Audio) for the last 3 s of a block, the change, the heart rate limit and the
  drink reminder (every 15 ridden minutes by default). Jumping with the buttons is silent.
  The change steps up before a harder block and down before an easier one. Three sound sets
  (Marimba is the default, Glass, Pulse), made by the app without audio files, share the melodies.
- **Texts:** `textevent` elements show for 10 s, or for their `duration`. In `IntervalsT` the
  offset counts from the start of the whole set; seen in examples only, there is no official
  spec. Between the blocks it counts from the start of the workout, which is our assumption.
- **Ranges and zones in `.zwo` files:** the app rides to one target, so `PowerLow` to `PowerHigh`
  of a steady block, a power `Zone` and `CadenceLow` to `CadenceHigh` become their middle. Zone 1
  is 50% and zone 7 is 160% of FTP. Compared on 2026-12-23 with the
  [unofficial reference](https://github.com/h4l/zwift-workout-file-reference). Left out: rest
  days, runs, `TextNotification`, texts by distance, game events.
- **Sample workouts** are our own or follow published protocols. Never copy workouts from other
  apps: their terms forbid passing them on.
- **FTP test:** a free block of exactly 20 minutes. Result: 95% of its average power, saved only
  when the rider accepts it. No result if it was cut short, paused or skipped.
- **Aerobic numbers:** heart rate of the last 4 minutes for blocks from 8 minutes; decoupling
  for steady blocks from 40 minutes, without the first 10.
- **Comparison** with earlier rides that have the same blocks by length and share of FTP.
- **Questions after the ride** are stored with it, and go into the text of "Copy summary".

## Design

Decided 2026-12-22 from mockups (layouts A-D). Layouts
A and D and the themes are built. Revised 2026-12-23 after the first real ride.

- **Layout A, the ride page:** on top the workout profile between elapsed time (left) and
  remaining time (right). Below it on the left the block list, with the previous and next
  block buttons at its bottom. The rest shows power, cadence and heart rate, each with its
  target under it if there is one, a large countdown of the block, W/kg, estimated calories
  and the ride controls.
- **Layout D, the floating window:** the same numbers, the profile, the current block with its
  `-` / `+` and the ride controls in a small always-on-top window (Document
  Picture-in-Picture, Chrome/Edge), for use over any other player. It opens with
  the whole block list; as it is made lower, parts drop out, down to one row with the four numbers and the time left in the block. Browsers
  cannot make this window see-through.
- **No players in the app:** the embedded YouTube and Spotify were removed on 2026-12-23,
  the floating window over any other player is more useful. With them went the options to dock
  the bar and to hide the block list.
- **Profile:** blocks colored by zone, a shadow over the ridden part with the actual power line
  on it, a cursor at the current position, a line under the current block.
- **Block rows:** zone chip with its number (never color alone), power and length. Ridden
  blocks show their averages (power, heart rate, cadence) in place of the `-` / `+`; the
  current block shows both, plus its time left and progress; future blocks show `-` / `+`.
- **Fine-tuning:** power by 1 W and length by 10 s per click. The current block cannot get
  shorter than what is already ridden of it. Changed values get the theme's own color.
- **Font:** Barlow Semi Condensed with tabular figures, shipped with the app.
- **Themes:** picked on the settings page, in a light and a dark group, stored with the settings.
  Default since 2026-12-23: Daylight, so the step from the landing page to the app is small. A
  rider who has picked a theme keeps it. The browser also keeps the theme in `localStorage`, so
  that `app.html` can set it before the first paint. The landing page and the guide follow it too,
  with a light and a dark (Cool-warm) set of pictures: retake both when the app looks different.

| Theme              | Z1 to Z6                                                    | Ground, panel        | Changed value |
| ------------------ | ----------------------------------------------------------- | -------------------- | ------------- |
| Daylight (default) | `#3f78b5` `#7fb0dc` `#bab3a3` `#f0a05a` `#e8703a` `#d1432f` | `#f1f3f5`, `#ffffff` | `#5b3fc4`     |
| Cool-warm          | `#3f78b5` `#7fb0dc` `#c9c4b8` `#f0a05a` `#e8703a` `#d1432f` | `#111215`, `#191b1f` | `#ffe08a`     |
| Ember              | `#7d4a3c` `#a4523a` `#cb5f35` `#ea7a3a` `#f9a35c` `#ffd29b` | `#12100f`, `#1c1917` | `#8ecbff`     |
| Glacier            | `#2f6478` `#3a7f97` `#469bb5` `#5fb7cf` `#8dd2e3` `#c8edf5` | `#0d1317`, `#141b20` | `#ffb066`     |

| Theme     | Button    | `-` / `+` button | Muted text | Track     |
| --------- | --------- | ---------------- | ---------- | --------- |
| Daylight  | `#e6e9ed` | `#d2d7dd`        | `#4c5058`  | `#bcc2ca` |
| Cool-warm | `#2b2e34` | `#3b3f47`        | `#a8abb2`  | `#4b4f58` |
| Ember     | `#322c28` | `#433b35`        | `#b3a9a0`  | `#544a42` |
| Glacier   | `#25313a` | `#33424d`        | `#9fb0bb`  | `#43545f` |

Zone 7 (above 150% of FTP) uses the Z6 color. Text on a zone color is `#121419` or white,
whichever reads better.

## Phases

| #   | Phase                   | Output                                                                                                    | Risk                                                   |
| --- | ----------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 0   | **Web Bluetooth spike** | Throwaway page: connect trainer + HRM + cadence sensor, read data, send ERG, survive a disconnect         | Done, see [Spike findings](#spike-findings)            |
| 1   | Scaffold                | SvelteKit + `adapter-static`, lint/format/typecheck/test gates, CI, app builds                            | Done                                                   |
| 2   | Core                    | `core/` modules + tests, written from specs (TDD)                                                         | Done                                                   |
| 3   | Storage + workouts      | `store.ts`, persist, backup export/import, workout file opening                                           | Done                                                   |
| 4   | BLE + sim               | `ble.ts`, `ble-sim.ts`, devices page working                                                              | Done, tried on the real devices                        |
| 5   | Session engine          | Worker tick, Wake Lock, incremental save, crash recovery                                                  | Built and tested with simulated devices and real rides |
| 6   | Export                  | `.fit` + `.tcx` download from history                                                                     | Built, used with real rides                            |
| 7   | New features            | Ride page redesign (see Design) with profile, fine-tune, block averages; themes; then the floating window | Built and tested with simulated devices and real rides |
| 8   | PWA + hosting           | Manifest, service worker (offline), static deploy (e.g. GitHub Pages)                                     | In progress, see [phase-8.md](phase-8.md)              |

Phases 2 and 3 can run in parallel with 4. Feature 1 can start right after phase 2.

## Spike findings

From four runs on 2026-12-20/21, Chrome on Windows, with a Van Rysel D100
trainer, an HRS strap and a CSC cadence sensor.

- **All three devices connect from the browser** and stream data.
- **The trainer sends no cadence.** It advertises as `VANRYSEL-HT-xxxx`. Indoor Bike Data
  flags stay `0x0040` (speed + power only). Cycling Power Feature claims crank data
  (`ff 1f 00 00`), but the measurements never carry it (flags `0x0001`). The IBD packets
  have 10 undeclared trailing bytes, five u16 values; none is cadence. The first is
  speed × 73.8 (roller speed), the second and third are noisy values with a fixed ratio of
  ~6.4, the fourth is constant 28, the fifth sits near 1000. **The cadence sensor is
  required for this trainer.**
- **ERG works**, including fast 1 W steps: 15 targets in 3 s, all acknowledged with
  `success`, power settled on target within ~10 s. Keep-alive ran 4.5 min without error.
- **Reconnect:** the cadence sensor came back by itself after a drop (6.9 s). The first
  connect to a sleeping sensor can fail, hence the retry on first connect.
- **One unexplained trainer drop** during ERG (powered trainer, not switched off): no
  answer to writes, then `gattserverdisconnected`, and reconnect kept failing for 45 s.
  Not reproduced in later runs (4.5 min and 27 min of ERG without any drop), so rare.
  Unlimited reconnect covers it.
- **Background tab:** 25 min hidden during ERG, all three devices connected. The 10 s
  main-thread timers never slipped (no gap over 10.6 s), and all 177 ERG writes were
  acknowledged. Chrome did not throttle this page; the Web Worker tick stays in the plan
  as cheap insurance, since that may differ on other machines or browser versions.
- **Minimized window** (tried with the app on 2026-12-22): 6 min of ERG, all 35 re-sent
  targets left 10.0 s apart and were acknowledged, no gap in the data of any device.
- `getDevices()` and `watchAdvertisements()` are off by default in Chrome, so after a
  reload devices are picked again (already an accepted limit).

Phase 0 is done: the browser can do everything the app needs from the hardware.

## Open questions

None at the moment.
