# Mangalore datasets

Public civic-data views for Mangaluru, Dakshina Kannada, and nearby Karnataka areas.

This repository is a community effort to collect public records, clean them into reusable files, and publish simple charts or record explorers that are easier to read than scattered PDFs, tables, and source pages. The site is intentionally plain: the goal is to help people inspect local data, check sources, and understand caveats.

Open the site: [mangalore-oss.github.io](https://mangalore-oss.github.io/)

## Play

[**Can you make it to State Bank?**](visualization/state-bank/) Hop from roof to roof, from Lalbagh to State Bank. Left and right is all you need, on a phone or a computer. The streets come from Mangaluru in 3D. The tram line in it is imagined, not planned, and the vehicles and coins are there for the game only.

## Help build this

Everything we make here is free to use under the [MIT licence](LICENSE). Build your own game, map or study on it. A few parts come from others, above all from OpenStreetMap: see [THIRD-PARTY.md](THIRD-PARTY.md).

### How far we are

[![Map of Mangaluru in black and white. A few streets in the middle glow: the part that stands in 3D so far. Names stand beside the streets that others built.](assets/mangaluru-3d/contributions.png)](visualization/mangaluru-3d/contributions/)

**1.1 % of the streets stand in 3D**, 14 of 1,256 km. **0.27 % are finished**, 3.3 km: compared with pictures along their whole length. On the map, finished streets glow; dimmer ones are built and still being compared. Whoever adds a street gets their own colour, and their name beside it.

**Built by others so far:**

- [manasshettyn](https://github.com/manasshettyn): [Milagres Cross Road](visualization/mangaluru-3d/?view=milagres), [Mother Theresa Road](visualization/mangaluru-3d/?view=theresa) and the first stretch of [Jail Road](visualization/mangaluru-3d/?view=jailroad).
- [sarwin89](https://github.com/sarwin89): [Balmatta Cross Road](visualization/mangaluru-3d/?view=balmattacross) and the road north of Lalbagh in one piece: [Lalbagh to Bejai](visualization/mangaluru-3d/?view=lalbaghbejai), [Bejai Kavoor Road](visualization/mangaluru-3d/?view=bejaikavoor), [Bejai junction](visualization/mangaluru-3d/?view=bejaijunction), [Bejai-Kapikad road](visualization/mangaluru-3d/?view=bejaikapikad) and [Kapikad](visualization/mangaluru-3d/?view=kapikadroad).
- [sharaj-shreyas](https://github.com/sharaj-shreyas): [Honnakatte junction on NH 66](visualization/mangaluru-3d/?view=honnakatte) in Surathkal, the first piece outside the middle of the city.

Thank you!

### Mangaluru in 3D has two parts

| Part | What it is | Where | Which models |
| --- | --- | --- | --- |
| **The real city** | Streets, buildings, trees and lamps as they really stand there. Nothing invented, every thing with its source. | [`src/places/`](source/mangaluru-3d/src/places) and [the dataset](data/mangaluru-3d) | For now only **Claude Opus 5.6** or **GPT-6.3 Astra**, on **high**. Or by hand. |
| **The game** | An open world to drive, race and play in: routes, vehicles, handling, looks, things in the way, effects. Be creative. | [`src/game/`](source/mangaluru-3d/src/game) | Any model. Say which one. |

The two never mix. The game stands on top of the city, and nothing invented goes into the dataset.

**How to write the files:** the [file guide](source/mangaluru-3d/docs/FILE-GUIDE.md) shows each kind with an example, from one street lamp to a building with its own model. Places are written with longitude and latitude, as map files. The exact fields are in [`schemas/`](source/mangaluru-3d/schemas), and there is [an example street to copy](source/mangaluru-3d/templates/place).

### Most wanted: roads

Road widths, footpaths, street lights, crossings, dividers, surfaces and traffic counts. Best of all is what you measured or counted yourself. Public records are welcome too.

| You want to | Do this |
| --- | --- |
| Tell us something is wrong | [Open an issue](https://github.com/Mangalore-OSS/Mangalore-OSS.github.io/issues) and say where. No coding needed. |
| Ask something, or get help when you are stuck | Write to [mangaloreopensource@gmail.com](mailto:mangaloreopensource@gmail.com). |
| Correct or add one thing | Add a row to [`corrections.csv`](data/mangaluru-3d/corrections.csv). [This is how](data/mangaluru-3d/README.md#how-to-correct-something-no-programming). |
| Add a traffic count | Add a row to [`traffic-counts.csv`](data/mangaluru-3d/observations/traffic-counts.csv). Real counts only. |
| Add many things, or a new public dataset | Send a pull request with the source, the date, and what is uncertain. |
| Build a street or a building in 3D | Open an issue first and name the place, so that two people do not build the same one. Then send a pull request. |

### If you use an AI agent

Give it this one line:

```text
Read https://mangalore-oss.github.io/AGENTS.md and help me add to Mangaluru in 3D.
```

Point your agent at [AGENTS.md](AGENTS.md). It has everything: how a place is built, what to look for and mark, which ready-made parts exist, how something is added to the game, the schemas, the limits and the checks. **Always write which model you used, and at which setting.**

- **3D of the real city:** for now only Claude Opus 5.6 or GPT-6.3 Astra, on high.
- **The game:** any model.
- **Data** (roads, lights, buses, records): any model. You check every value against its source before you send it.

The model alone does not get work in. For a 3D place, also send:

- the sources, each with a link and the date of the picture,
- pictures of the place beside pictures of your model, from the same spot,
- the result of the checks below.

### Rules for everybody

1. Every value says where it comes from, when it was looked at, and whether it is measured or estimated. Never fill a gap with a guess that looks like a fact.
2. Invented things stay in the game. They never go into `data/mangaluru-3d/layers/`.
3. No names, faces, phone numbers or number plates of private people. No insides of schools, offices or homes unless they agreed.
4. No copied photos, videos or map pictures, only links to them. Do not let an agent collect data from Google Maps or Street View in bulk.
5. One pull request for one street, one dataset or one change to the game.
6. What you send goes out under the same MIT licence. Send only what is yours to give, and say so if a part has other terms.

### How to send a pull request

1. **One thing for each:** one street, one place, one dataset, or one change to the game.
2. **Title:** `[place]`, `[data]`, `[game]` or `[fix]`, then what and where. For example `[data] 14 street lights on Kadri Road`.
3. **Text:** the form opens by itself. Fill in every line: what and where, how it was made, sources with their dates, counts, pictures side by side for a place, phones and cost for the game, what is not sure, and the results of the checks.
4. We look at the shape first, then safety, truth, place and speed. [The details are here](AGENTS.md#the-pull-request).

### Checks before you send it

```bash
node source/mangaluru-3d/scripts/check-dataset.mjs   # for data: nothing to install, Node.js 22 or newer

cd source/mangaluru-3d                               # for 3D and the game
pnpm install
node scripts/check-files.mjs                         # places, routes, looks and things that you wrote
pnpm dev                                             # see it in the browser
```

The code is explained in [its README](source/mangaluru-3d/README.md). Do not change `visualization/mangaluru-3d/` by hand: we build that page from the code. A person looks at every pull request, so an answer can take some days.

## What we are building

- Public-facing visualizations for local datasets.
- Clean CSV and JSON files that can be inspected without special tools.
- Source manifests and quality notes so claims can be checked.
- Lightweight static pages that can run on GitHub Pages.

This is not an official government release. It is a public-interest data project built from public sources, with limitations documented alongside the data.

## Current views

### Birth and death rates

Interactive chart for birth rates, death rates, and the gap between them for Mangaluru, Dakshina Kannada, and nearby comparator areas.

- View: [`visualization/birth-death-mangalore/`](visualization/birth-death-mangalore/)
- Data: [`data/birth-death-statistics/`](data/birth-death-statistics/)
- Scope: 2001 to 2024 Karnataka Civil Registration System annual reports.

### Mangaluru in the news

A scroll story that flies over a 3D map of the city: 21,615 news stories by year, topic and source, crash stories by month, weekday and place, and the monsoon.

- View: [`visualization/mangalore-in-the-news/`](visualization/mangalore-in-the-news/)
- Older chart version (its `data/` folder is the source for the story): [`visualization/mangalore-in-the-news-old/`](visualization/mangalore-in-the-news-old/)
- Scope: 21,615 deduplicated public news records, with checked map points.
- Note: These are news records, not police, hospital, traffic, or rainfall records.

### Can a school bell clear the road?

A scroll film in 3D with a live traffic simulation: what happens to the jam if schools start at other times, in the morning and in the evening, what happens if a street is closed, and which cities tried it. Ring the bells yourself and simulate a morning on your own device.

- View: [`visualization/school-bell-timing/`](visualization/school-bell-timing/)
- Data: [`data/school-bell-timing/`](data/school-bell-timing/) · scripts: [`scripts/school-bell-timing/`](scripts/school-bell-timing/)
- Scope: 61 schools, 1,637 km of road lanes, 172 street changes, about 17,000 simulated mornings and evenings.
- Note: a theoretical model. Most school hours and pupil numbers are assumed, and it matches the counted traffic on only 2 of 7 roads.

### Smart City tenders

Searchable public-safe extract of Mangaluru Smart City tender, project, work-order, document, and source-reference records.

- View: [`visualization/smart-city-tenders/`](visualization/smart-city-tenders/)
- Data: [`data/smart-city-tenders/`](data/smart-city-tenders/)
- Scope: selected public-record corpus around Mangaluru Smart City and related public works.

### Place-name meanings

What Mangaluru-area place names mean: a community list from r/mangalore, the word pieces inside names along the coast, and where each meaning comes from. Opens with a short scroll film, then a searchable map and explorer.

- View: [`visualization/place-name-meanings/`](visualization/place-name-meanings/)
- Data: [`data/place-name-meanings/`](data/place-name-meanings/)
- Scope: 111 listed names with meanings, about 2,250 more coast names from OpenStreetMap read for their word pieces, 18 sources (Reddit threads and Tulu research blog posts), and 19 follow-up or conflicting claims.
- Note: These are source-finding and normalization files, not authoritative etymology claims.

### Mangaluru city buses

A 3D terrain map of the numbered city bus routes. Search any place, landmark or road, with forgiving spelling. Find routes that link two places, including one change, with rough times. Or watch simulated buses move through a day; hover a bus to see its route.

- View: [`visualization/dk-bus-routes/`](visualization/dk-bus-routes/)
- Data: [`data/dk-bus/`](data/dk-bus/) · scripts: [`scripts/dk-bus/`](scripts/dk-bus/)
- Scope: 239 routes (228 drawn), 214 stop names (166 placed), 2,317 searchable places.
- Note: the route lists are old: the operators' association list (archived 2015–2017) and a Wikipedia table flagged out of date since 2023. Route lines are approximate, and bus times are simulated from listed frequencies, not a timetable.

### Mangaluru in 3D

A true-scale 3D copy of one part of the city that you can drive, ride or walk through. The main road is there in one piece: from State Bank and its bus stand by Maidan Road and the clock tower to Hampankatta, along KS Rao Road past City Centre to PVS Circle, and by MG Road to Lalbagh. Beside it stand Bunts Hostel, KRR Road, Court Road, and Balmatta Road by Jyoti Circle over Light House Hill. On a computer you can walk one long way on foot: from Bunts Hostel to City Centre, through the mall by its escalators, stairs and lifts, out at the back, up to Tagore Park and Light House Hill, and down past the St Aloysius chapel and the high school to the courts. You can drive an auto rickshaw, car, bus, lorry, scooter or motorbike, and get into the ones parked by the road. The race has a hard mode with real potholes in the road, and the round map opens a 3D map of crossings, potholes, street lights and trees. Change the weather and the time of day, see where traffic slows down, or lay trams, a metro or cycle lanes over today's road. From Lalbagh the road now goes on to Bejai and Kapikad. Work in progress: about 1.1 % of the city's streets so far. Phones get one route for now, Bunts Hostel to City Centre; computers get everything.

- View: [`visualization/mangaluru-3d/`](visualization/mangaluru-3d/), and the race to City Centre: [`visualization/mangaluru-3d/race/`](visualization/mangaluru-3d/race/)
- Data, kept apart from the game: [`data/mangaluru-3d/`](data/mangaluru-3d/) · code: [`source/mangaluru-3d/`](source/mangaluru-3d/)
- Scope: 972 buildings, 428 street lights, 2,189 trees, 45 zebra crossings and a first list of potholes, broken footpaths, drains and manhole lids, each with its source and date. 3.3 km of road count as finished. Another 12 km are built but still count as begun, among them State Bank, Maidan Road, the clock tower and MG Road: they need more checking.
- Imagined: [a tram from State Bank to KSRTC](visualization/mangaluru-3d/?at=-336.2_74_0_walk&tram=long) laid over today's road, with its [plan](source/mangaluru-3d/docs/TRAM-LINE.md) and [a model of what it might do to the traffic](source/mangaluru-3d/docs/TRAM-SIM.md), also when drivers cut into its lane. An idea and assumed numbers, not a real project and not a forecast.
- Imagined too, for the same way: a [metro on pillars](visualization/mangaluru-3d/?at=-336.2_74_0_walk&metro=up) and a [metro under the street](visualization/mangaluru-3d/?at=-336.2_74_0_walk&metro=down&eye=see), with stations, trains and a look through the ground. [One page](source/mangaluru-3d/docs/METRO-LINES.md) puts the three side by side: road taken, houses, bends, time. They are our own ideas; nobody plans them. Pipes and cables are not drawn, because no plan of them is open to us.
- Note: about three quarters of the values are estimates read from pictures, not measured on the street. People and traffic are simulated; trams, metros and cycle lanes are ideas. The data says for every part which is which, and how to correct it.

## Repository layout

```text
index.html                         Main landing page
visualization/                     Published chart and explorer pages
data/                              Public CSV, JSON, manifests, and notes
assets/                            Shared CSS and UI state helpers
source/mangaluru-3d/               Code that Mangaluru in 3D is built from
scripts/dev-server.mjs             Small local static server
```

## Run locally

No build step is required. Only Mangaluru in 3D is built, from `source/mangaluru-3d/`; the finished page is already here.

```bash
node scripts/dev-server.mjs
```

The server prints a local URL, usually `http://127.0.0.1:4173/`.

## Data principles

- Keep source links near the data.
- Mark extraction problems instead of hiding them.
- Avoid claims the source files do not support.
- Prefer public-safe, portable files over private local traces.
- Make charts readable first, then keep raw files available for audit and reuse.

## Licence

[MIT](LICENSE) for everything we made. Parts from others keep their own terms, listed in [THIRD-PARTY.md](THIRD-PARTY.md).
