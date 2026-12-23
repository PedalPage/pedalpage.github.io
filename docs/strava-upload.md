# Uploading to Strava

How the `.fit` download is built for Strava, and why. Tested with uploads on 2026-12-22.

## How to upload

1. Open the ride on the History page (or use the summary right after the ride) and press
   **Download .fit**.
2. Upload the file by hand at <https://www.strava.com/upload/select>.
3. Type the title and pick the bike in Strava; neither can come from the file (see below).

Do not upload files ending in `-simulated.fit`: they would count in your statistics.

## What Strava takes from the file

| Data          | Result                                                                   |
| ------------- | ------------------------------------------------------------------------ |
| Activity type | `VirtualRide`, from `sport = cycling` and `sub_sport = virtual_activity` |
| Title         | Not read. Strava writes its own, e.g. "Evening Ride"                     |
| Bike          | No field known. Strava's documentation names none for files or uploads   |
| Pauses        | Counted as riding in the totals, so the `.fit` file has none (see below) |

With `sub_sport = indoor_cycling` the ride became a plain `Ride`. The workout name is still in
the file (`workout.wkt_name`), for programs that read it.

## Pauses are left out of the `.fit` file

The ridden seconds follow each other without gaps, from the real start time. A ride of 60
minutes with a 5 minute pause is therefore a 60 minute ride in the file, and ends 5 minutes
earlier than it really did.

**Why:** the first files kept the real times and marked the pauses with timer stop and start
events. Strava used them for the lap, but not for the activity. Two test files, each with 4
minutes of riding around a 10 minute pause:

| File                            | Moving time | Average power in the file | On Strava |
| ------------------------------- | ----------- | ------------------------- | --------- |
| A: riding at once after pause   | 14 min      | 143 W                     | 145 W     |
| B: first second after pause 0 W | 14 min      | 139 W                     | 40 W      |

The numbers fit Strava filling the pause with the first value after it. That is our
conclusion, not documented by Strava.

**Checked on 2026-12-23** with a real ride and a short pause: Strava showed
the ridden time, and the average power and heart rate of the app.

**The real times are kept** in the app's own records, in the backup and in the `.tcx` file. A
`.tcx` upload cannot be marked as a virtual ride, and was not tested with pauses.

## Laps

Since 2026-12-23 the `.fit` has one lap per block ridden, with its own averages. The totals of
the ride are the same as with one lap: checked on a real ride. How Strava shows them is not checked yet.
