# Phase 8: publishing PedalPage

The author's list, extended with recommendations (2026-12-23). Only the decisions below are
final, and of the topics only those marked are done.

## Decisions

| #   | Question                               | Answer (2026-12-23)                                               |
| --- | -------------------------------------- | ----------------------------------------------------------------- |
| 1   | Own domain?                            | No. The app lives at the `github.io` address of the organization  |
| 2   | Public code, and under which license?  | AGPL-3.0. Public, as Pages needs it on a free plan                |
| 3   | Statistics?                            | GoatCounter and Search Console, on the landing page and docs only |
| 4   | Language of the landing page and docs? | English only                                                      |

The organization is to be called **PedalPage**. Its name is the address, so it must stay: browsers tie the stored rides to
the address, and after a move every rider sees an empty history until they restore a backup. All
Pages sites of the organization share that address, and so the browser storage too. The app
should be served from the root (a repo named `<organization>.github.io`), the workouts below it.

## Topics

- **GitHub organization, separate repo (done).** With a free organization, Pages works from
  [public repos only](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site),
  so the repo stays private until the closed trial.
- **Workout repo (later).** Sample workouts with their own page; the app could open them directly.
- **Menu (done).** A narrow bar with icons at the left of every page, quieter during a ride. On a
  phone it is at the bottom, and during a ride a menu button takes its place.
- **Landing page (done)** at `/`, in the repo of the app (decided 2026-12-23). Google Sites reportedly has
  [no own meta description, sitemap or structured data](https://christopholivierconsulting.com/google-sites-seo/).
- **Analytics.** Google Analytics needs
  [prior consent in Hungary](https://twobirds.com/en/trending-topics/global-cookie-review/hungary),
  so a cookie banner too. Chosen instead: [GoatCounter](https://goatcounter.com/), no cookies,
  free for non-commercial use, works on `github.io`. Landing page and docs only, never the ride
  data; name it on the privacy page. Counter: `https://pedalpage.goatcounter.com/count`, script
  `https://gc.zgo.at/count.js`. Search Console shows the searches that lead to the page.
- **SEO and search engines.** Title, description, share image and sitemap are done; every page of
  the `(site)` route group belongs in `static/sitemap.xml`. Then submit to Google and
  Bing. The landing page is prerendered with its title, description and text; the app pages are
  empty shells.
- **Documentation (done)** at `/guide`, with pictures of simulated rides: pairing, first ride,
  Strava, backup, problems. Change it when a label in the app changes.
- **Branding.** Logo, icon, faint wireframe drawing on the landing page, not on the ride screen.
  Decided 2026-12-23: the landing page opens with a workout profile in the zone colors on a light
  page, and the logo is a "P" made of a chainring and crank, instead of the wireframe.
- **Supported devices, browsers, systems.** Separate "tested" and "should work" lists. No Safari or
  Firefox ([Web Bluetooth](https://caniuse.com/web-bluetooth)); Linux may need a browser flag.
- **Version, changelog, credits (done)** on the About page. Credits: Svelte and SvelteKit (MIT), Dexie
  (Apache-2.0), Barlow font (OFL-1.1). Their license texts are in
  `static/licenses`.
- **Privacy and terms pages (done)**, linked from the footer. The privacy policy describes the
  visitor counter: change them together. Besides the public GitHub issues there is an email
  address (decided 2026-12-25), shown on request only, against spam (`ContactEmail.svelte`).
- **Installable, offline app (done)**, with a notice of updates that never reloads during a ride.
  Every address of the app gets the stored app page. The landing page comes from the host, and
  from the stored copy only without internet.
- **Backup reminder (done)** from 5 rides that are in no backup, on the history page and after a
  ride.
- **Feedback (done).** GitHub issue forms for problems, asking for the downloaded log, and for
  trainers that work or do not.
- **Name check.** Is the domain free, is there a product or trademark with the same name?

## License

**AGPL-3.0**, decided 2026-12-23. The options were:

| License    | Others may                                                        | Good if                           |
| ---------- | ----------------------------------------------------------------- | --------------------------------- |
| MIT        | Do almost anything, also in closed products, keeping the notice   | Reach matters most                |
| Apache-2.0 | The same, with an explicit patent grant                           | A more detailed text is preferred |
| AGPL-3.0   | Use and sell it, but must publish changes, also for a web service | Closed copies are not wanted      |
| None       | Read it only                                                      | Undecided                         |

- Versions already released under MIT stay MIT for others, even if the license changes later.
- Changing the license later may need the consent of outside contributors.
- The code license does not cover the name and logo; say so in the README.
- Workout files can have their own license, e.g. CC0.

## Disclaimer

### What others use

Read on 2026-12-23. Zwift: [terms on its EU page](https://www.zwift.com/eu/p/terms), dated
2019-05-28; a newer version may exist, its support page could not be read. MyWhoosh:
[terms](https://mywhoosh.com/terms-and-conditions/), dated 2026-11-12.

| Topic              | Zwift                                                                            | MyWhoosh                                                     |
| ------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Health             | See a doctor first, mainly over 35 or with an illness; stop on pain or dizziness | Advises seeing a medical professional                        |
| Own risk           | "at your sole risk", including injury, death, property                           | Injury, death, property damage are the user's responsibility |
| Equipment          | No own clause                                                                    | Malfunction is on the user or the vendor                     |
| Warranty           | "as is" and "as available"                                                       | No general "as is"; no promise of availability               |
| Accuracy           | Not promised, sensors not named                                                  | Not promised, sensors not named                              |
| Limit of liability | $100 or the fees of 12 months, whichever is more                                 | AED 1,000                                                    |
| Exceptions         | Injury or death caused by the platform, gross negligence, fraud                  | Death or injury by its negligence, fraud, where unlawful     |

### Limits

"Use at your own risk" is common and worth having, but it does not exclude everything. In Hungary,
[Civil Code 6:152](https://cms.law/en/int/expert-guides/limitations-and-exclusions-of-liability-in-b2b-contracts/hungary)
voids contract clauses that exclude liability for intentional breach or for harm to life, body or
health. Both companies have exceptions too. So the text says "to the extent the law allows".

### Draft

Own wording, not copied from either service. Reviewed again on 2026-12-25.
Review it once more before PedalPage earns money or belongs to a company.

> **Use PedalPage at your own risk.**
>
> **Health.** Indoor training is hard exercise. Ask a doctor before you start, especially if you
> have a heart condition or another illness, take medication, are pregnant or have not exercised
> for a long time. Stop at once and get help if you feel pain, dizziness, faintness or unusual
> shortness of breath. PedalPage is not a medical device and gives no medical advice. Its heart
> rate limits and alerts are training aids, not safety devices.
>
> **Workouts.** Workouts, targets and slopes can be too hard for you, also those from others.
> Choose what suits you, and stop pedaling whenever it feels wrong.
>
> **Equipment.** PedalPage changes the resistance of your trainer. The resistance can change
> suddenly, or stay on if the connection is lost. Check that your bike and trainer are in good
> condition and set up safely, and follow their manufacturers' instructions. You are responsible
> for your equipment and for whether it works with PedalPage.
>
> **Data.** Power, heart rate, cadence, speed, calories and FTP can be wrong or missing. Rides are
> stored only in your browser and can be lost; make backups.
>
> **No warranty.** PedalPage is free and provided "as is", without any warranty. To the extent the
> law allows, its authors are not liable for injury, damage to equipment or property, loss of data
> or any other damage from using it. Nothing here limits liability that the law does not allow to
> be limited.
>
> PedalPage is not affiliated with Zwift, MyWhoosh, Strava, Garmin or any trainer manufacturer.

### Where to show it

- In full on its own page, linked from the landing and About pages.
- Before the first ride, and on the devices page, which can load the trainer too: the text with
  an "I understand, I ride at my own risk" button, stored in the browser and shown again when the
  text changes.
- Open: a minimum age (MyWhoosh: 6, with parental consent under 18; Zwift: parental consent
  under 18).

## Order

1. **8a, basics:** name of the organization (it is the address), new repo, license file.
2. **8b, app:** menu, offline, version, backup reminder, disclaimer before the first ride.
3. **8c, closed trial:** publish hidden from search engines, move the history by backup, ride a few
   real workouts. CI publishes every push to `main` once the repo is public and Pages is set to
   "GitHub Actions". `noindex` in `src/app.html` keeps search engines away. A `robots.txt` that
   forbids reading would hide that tag, so there is none.
4. **8d, public release:** remove `noindex`, legal pages, SEO, search engines.
5. **Later:** workout repo.
