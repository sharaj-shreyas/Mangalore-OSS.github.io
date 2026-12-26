# Mangaluru in 3D: the code

A true-scale 3D copy of one part of Mangaluru that runs in a web browser: the main road from State Bank past the clock tower, Hampankatta Junction, City Centre and PVS Circle along MG Road to Lalbagh, with Maidan Road and Bunder Road beside it, and Bunts Hostel, KRR Road, Court Road, Balmatta Road from Jyoti Circle over Light House Hill, the outside of the St Aloysius campus, and Light House Hill with Lobo Prabhu Court. The lanes inside Central Market are not open yet. On a computer you can also walk through the City Centre mall by its escalators, stairs and lifts, out at the back up to Light House Hill, and on past the chapel and the high school down to Court Road. You can walk, race to City Centre, or get into almost any vehicle: auto-rickshaws, cars, buses, lorries, goods autos, motorbikes and scooters, parked or in traffic. It is a **work in progress**: about 1.1 % of the city's streets stand in 3D so far, 0.27 % are finished. A phone gets one route for now, Bunts Hostel to City Centre; a computer gets everything.

- The page: `visualization/mangaluru-3d/` (built from this folder, do not edit it by hand)
- The dataset, kept apart from the game: `data/mangaluru-3d/`. Its README says how to correct something without programming.

## Which part do you want to work on?

| Part | What it is | Folder | Which models |
| --- | --- | --- | --- |
| **The real city** | Streets, buildings, trees and lamps as they really stand there. Nothing invented, every thing with its source. | `src/places/` | For now only **Claude Opus 5.6** or **GPT-6.3 Astra**, on **high**. Or by hand. |
| **The game** | Race routes, vehicles, handling, looks, things in the way, effects. Be creative. | `src/game/` | Any model. Say which one. |

The two never mix. The game stands on top of the city and takes nothing away from it. What is invented never goes into the dataset.

**How to write the files:** [docs/FILE-GUIDE.md](docs/FILE-GUIDE.md) shows every kind of file with an example: a road, a footpath, a lamp, a building, a building with its own model, a race route. Places are written with longitude and latitude, as map files that open in QGIS. The exact fields and their limits are in [schemas/](schemas/), an example to copy is in [templates/place/](templates/place/). The game has [its own README](src/game/README.md).

**Your name in the city:** whoever adds something gets the credit for it. A name or a GitHub name is enough; more about you, and a small placard beside a street, if you like. How: [src/contributors/README.md](src/contributors/README.md). Placards float and glow a little, so that nobody takes them for real signs, and they never go into the dataset.

Rules for pull requests are in the [README of the site](../../README.md#help-build-this).

## Run it

Needs Node 22 or newer and pnpm.

```bash
pnpm install
pnpm dev
pnpm build     # writes visualization/mangaluru-3d
```

| Address | What opens |
| --- | --- |
| `?race` | the race; choose a vehicle or go on foot |
| `?race=auto`, `car`, `bus`, `walk` | the race at once |
| `?view=krrwest`, `pvs`, `xavier`, `hill` | a free look at the city |
| `&hour=20`, `&sky=3`, `&detail=light` | time of day, weather 0 to 3, amount of detail |

Keys: W A S D or arrows, C for inside and outside, R to be put back on the road. On foot, F gets you into a vehicle nearby: a parked car, auto or bus, or one that stands in the traffic. F again to get out. At the edge of the open streets you run back by yourself and get into something if it stands close by.

Vehicles dent and people bounce only while you play. That is part of the game, not of the record of the street: when you leave the game everything is whole again, and none of it is in the dataset.

## What is real and what is not

Roads, buildings, trees, lamps and walls follow pictures and videos of the place. Sources with links and dates are in `src/data/sources.js`, and for people in `src/people/SOURCES.js`. Many sizes are estimates. People, traffic, advertisements and bus names are invented. Trams, metros and cycle lanes are ideas and are off unless you turn them on. The long tram line is described in [docs/TRAM-LINE.md](docs/TRAM-LINE.md); what it might do to the traffic, as a model with assumed numbers, in [docs/TRAM-SIM.md](docs/TRAM-SIM.md). Two metro lines for the same way, one on pillars and one under the street, are in [docs/METRO-LINES.md](docs/METRO-LINES.md), beside the tram so that the three can be compared. Nobody plans them. No pipes or cables are drawn under the street, because no plan of them is open to us.

`docs/MEASUREMENTS.md` tells how things were measured, `docs/PLACE-FORMAT.md` how a place is described in code.

## Checks

```bash
node scripts/check-files.mjs      # files that people write: places, routes, looks, things
node scripts/check-contributors.mjs  # placards: filled in, beside a street, not in the dataset
node scripts/check-site.mjs       # roads, buildings, poles stand where they should
node scripts/check-race.mjs       # the race can be driven from start to finish
node scripts/check-traffic.mjs    # vehicles keep apart
node scripts/check-metro.mjs      # imagined metro lines: bends, slopes, houses, pillars, trains apart
node scripts/check-mall.mjs       # every stair, escalator and lift inside City Centre works
node scripts/check-feet.mjs       # everybody stands on the ground, not on a wall
node scripts/check-crash.mjs      # dents are where the knock was, and whoever is bumped into gets up again
node scripts/check-jumps.mjs      # sudden jumps, and things no driver would do
node scripts/check-people.mjs     # people cross the road safely
node scripts/check-clothes.mjs    # hands or legs through cloth
node scripts/check-dataset.mjs    # the dataset is in order
```

`check-jumps` still finds some faults. It prints where.

## Licence

MIT, like the rest of the site: use it, change it, build your own game on it. A few outlines come from OpenStreetMap (ODbL). See [THIRD-PARTY.md](../../THIRD-PARTY.md).
