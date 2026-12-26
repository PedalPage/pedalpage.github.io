# PedalPage

Free indoor cycling trainer that runs in the browser: connect a smart trainer, open a `.zwo`
workout and ride it. No account, no installer, and your rides stay on your device.

**[Open PedalPage](https://pedalpage.github.io)** ·
[Guide](https://pedalpage.github.io/guide) ·
[What is new](CHANGELOG.md)

![A ride in PedalPage](static/landing/ride.webp)

## What it does

- **Holds the watts for you:** sets the resistance of the trainer, block by block (ERG).
- **Can be changed while riding:** more or fewer watts and time for any block, and a slope in free
  blocks, for bikes without gears too.
- **Looks after your heart rate:** offers a lower target when you stay over the limit you set.
- **Tests your FTP** with a 20 minute test.
- **Goes to Strava:** saves a `.fit` file to upload, see [docs/strava-upload.md](docs/strava-upload.md).
- **Works without internet,** and can be installed as an app from Chrome or Edge.

## What you need

|               |                                                                                         |
| ------------- | --------------------------------------------------------------------------------------- |
| Tested        | Van Rysel D100 trainer, a heart rate strap and a cadence sensor, with Chrome on Windows |
| Should work   | Other Bluetooth trainers with FTMS, in Chrome or Edge on Windows, macOS and Android     |
| Does not work | Safari, Firefox, iPhone and iPad: they cannot reach Bluetooth sensors from a page       |

The heart rate strap and the cadence sensor are optional. Workouts to start with are in
[samples/workouts](samples/workouts).

Does it work with your trainer, or not? Tell it in an
[issue](https://github.com/PedalPage/pedalpage.github.io/issues). Without a GitHub account, there is
an email address on the [privacy page](https://pedalpage.github.io/privacy).

## Development

Requires Node 22+ and pnpm, and Chrome or Edge for Web Bluetooth.

```
pnpm install
pnpm dev                    # http://localhost:5173, without a trainer: Devices > Use the simulator
bash scripts/gate.sh        # all quality gates, same as CI
```

Short workouts for the simulator are in [samples/workouts/test](samples/workouts/test). How it is
built and why: [docs/plan.md](docs/plan.md).

## License

Copyright (C) 2026 the PedalPage authors. [AGPL-3.0](LICENSE) only. The license covers the code,
not the PedalPage name and logo.

Use at your own risk: PedalPage comes without any warranty and is not a medical device. See the
[terms](https://pedalpage.github.io/terms).
