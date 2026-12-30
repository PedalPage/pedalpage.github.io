# Changelog

## 1.0.4

- No change in the app. The site can be verified in Bing Webmaster Tools.

## 1.0.3

- An unknown address no longer reloads without end while a new version waits for the restart.

## 1.0.2

- Files of the site opened by their address, like the sitemap, show up in a browser that already has
  the app, instead of a page that is not found.

## 1.0.1

- No change in the app. The site can be verified in Google Search Console.

## 1.0.0

- The first public release: search engines may list PedalPage now.
- The diagnostic log is off until you turn it on on the devices page. Rides no longer turn it on.
- "Clear log" is above the log, on the right.

## 0.10.4

- The devices page no longer lets you change the resistance while a ride controls the trainer: the
  trainer left the target, and the ride did not notice.
- A slope that the trainer refused is sent again.
- If the storage of the browser does not work, the app tells it instead of staying empty. The message
  about a failed save goes away once a later one works.
- Two settings changed at the same time are both kept.
- After an update, icons and pictures are the new ones too.

## 0.10.3

- No change in the app. The README is for riders now, and GitHub has forms to report a problem or
  whether a trainer works.

## 0.10.2

- The devices page asks to accept the disclaimer too, as it can load the trainer.
- The disclaimer also covers workouts that are too hard, so it has to be accepted again.
- The privacy policy tells more exactly what happens to emails.

## 0.10.1

- The privacy, terms and guide pages have an email address for those without a GitHub account.
- A release now needs a new version and an entry here, checked by CI.

## 0.10.0

- The ride page leads to a ride in two steps: connect the devices, then choose the workout, see what
  is in it and press Start ride. A lost trainer can be connected again during the ride.
- Free blocks have a slope with − and + buttons, big ones under the time, for bikes
  without gears. The app remembers it, and it can be tried on the devices page.
- After a ride, the app stops calling back a device that went to sleep. During a ride it still
  tries without a limit.
- The guide tells how to get a workout: samples, an AI prompt, libraries and editors. The ride page
  links to it in a new tab.
- The file buttons look like the other buttons.
- The buttons of the blocks fit in very narrow windows.
- The sample FTP test follows the widely published 20 minute protocol.
- The menu is a bar with icons at the side, the same on every page and during a ride. On a phone
  it is at the bottom.
- The landing page and the guide follow the theme picked in the app.
- Opens more `.zwo` files: power and cadence as a range, power as a zone, messages between the
  blocks and messages with their own length.
- The heart rate limit form fits in one line in the floating window.
- The history says where the simulated and the real rides are.
- Light theme, now the default. The dark themes are still on the settings page.
- Landing page, and a logo in place of the plain icon.
- Guide with pictures: pairing, riding, Strava, backups and problems.
- The landing page and the guide count their visits with GoatCounter; the app does not.

## 0.9.0

The first version in this repo.

- Smart trainer, heart rate monitor and cadence sensor over Web Bluetooth, or a simulator.
- ERG rides from `.zwo` files, with fine-tuning, heart rate limits, sounds and a floating window.
- History with charts, comparison, FTP test, `.fit` and `.tcx` downloads and backups.
- Installs as an app and works without internet.
- Reminder to make a backup, a disclaimer before the first ride, privacy policy and terms.
- Layout for Android phones, upright and on their side.
