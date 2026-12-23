# PedalPage

Indoor cycling trainer that runs entirely in the browser: pair a smart trainer, heart rate
monitor and cadence sensor over Web Bluetooth, ride ERG workouts, download a `.fit` file.

Uploading rides to Strava: [docs/strava-upload.md](docs/strava-upload.md).

Status: early development. See [docs/plan.md](docs/plan.md).

In Chrome or Edge, the install button in the address bar makes it an app that also works without
internet. Changes are listed in [CHANGELOG.md](CHANGELOG.md).

## Development

Requires Node 22+ and pnpm, and Chrome or Edge for Web Bluetooth.

```
pnpm install
pnpm dev                    # http://localhost:5173, without a trainer: Devices > Use the simulator
bash scripts/gate.sh        # all quality gates, same as CI
```

Workouts to try are in [samples/workouts](samples/workouts), short ones for the simulator in its
`test` folder.

## License

Copyright (C) 2026 the PedalPage authors. [AGPL-3.0](LICENSE) only. The license covers the code,
not the PedalPage name and logo.

Use at your own risk: PedalPage comes without any warranty and is not a medical device.
