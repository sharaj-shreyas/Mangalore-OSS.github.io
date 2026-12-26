# Two imagined metro lines, State Bank to KSRTC

**Both are imagined. They are our own idea, nobody's plan, and no permission, cost or demand stands behind them.** They belong to the "what could it look like" part of this work (`src/improve/`), kept apart from the real street. Switch them off and today's street comes back. Every board in the picture says "ಕಲ್ಪನೆಯ ಮೆಟ್ರೋ · Imagined metro, not planned".

What is official: in March 2025 the state asked the company that runs Bengaluru's metro to study whether a metro of about 64 km between Mangaluru, Udupi and Manipal could be built [1], and in April 2025 the district asked its departments for what they know [2]. The reports we read name no route inside the city, no station, no road, and do not say whether it would run above or below the ground. So nothing here follows an official line.

The two lines join the same two ends as the imagined tram (`docs/TRAM-LINE.md`), with the same trains (five modules, about 32 m), so that the three can be compared:
- **on pillars**: a light metro over the middle of the road;
- **under the street**: two bored tunnels, with stations dug from above.

## The three side by side
<!-- made: compare -->
|  | Tram on the road | Metro on pillars | Metro under the street |
| --- | --- | --- | --- |
| Length | 3179 m | 3098 m | 3038 m with the turning tracks |
| Stops | 9 | 6 | 6 |
| Road it takes | the two middle strips along the whole way | a raised strip 2.2 m wide in the middle, on 2.8 km | none; stairs come up on the footpaths |
| Tightest bend | 25 m | 41 m | 148 m |
| Steepest | as steep as the street | 4.0 in 100 | 3.0 in 100 |
| Rails above or below the street | level with it | up to 9.7 m above | 11 to 39 m below |
| Pillars | none, only posts for the wire | 126 | none |
| Posts and trees of today in its way | 2 electricity poles, 64 lamp posts | 99 lamp posts | only where stairs come up |
| Houses | none touched | none touched | passes under 57 of those built from pictures |
| One trip in the simulation, with all stops and the turn | 10.8 min | 8.4 min | 7.7 min |
| Held up by cars | yes, where it shares the road | no | no |
<!-- end: compare -->

Trip times come from simple trains in this model, without signals, crowds or faults. They show the order of size, no timetable.

## On pillars
- One pillar stands about every 25 m in a raised strip in the middle of the road. Where the middle is not free, two posts beside the road carry a beam.
- At least 5.5 m stay free over the road.
- The line bends more tightly (about 41 m) than an ordinary metro may. Opened to 60 m it would touch four houses. An ordinary metro asks for 120 m or more, and then the line would not fit over this road at all. That is why it is a light one.
- Close to junctions the island of a pillar narrows the lane beside it below 2.95 m, on 17 m in all. A real plan would have to solve these places one by one.
- Platforms: one at each side, 36 m long and about 3.6 m wide, under one closed, smooth roof without fans or openings. The sides and ends stay open to the air; the edges of the roof reach out 1 m so that monsoon rain from the side stays off. No doors along the edge: a white line, a strip with studs that can be felt, and marks where the doors stop. Pale stone floor, long teak seats, glass to above the head at the back, one line of light along the ceiling of each platform, boards that show the next trains. The wires hang from the roof, so no mast stands between the tracks.
- What it does to the street: shade and noise under the deck, trains level with the windows of the first and second floors, and at City Centre stairs that take most of the footpath.

## Under the street
- The tunnels are 5.8 m wide inside, with at least one tunnel's width of ground above them. Under the hill between City Centre and PVS Circle the rails lie almost 39 m deep.
- The six stations are pits 80 m long and 19 m wide. While they are built the road above is closed or carried on a temporary deck, for years.
- **City Centre is the hardest place.** The edge of the pit comes to about 2 m from a small house, and tall buildings stand close on both sides. Whether it can be built there at all, only a study of the ground and the foundations can say.
- A milk kiosk before the bus stand at State Bank stands over the turning track and would have to move.
- The tunnels pass under about 57 of the houses we have built from pictures. There are more that we know only from the map.
- The bends open to 148 m at the tightest. The standards we read ask for 200 m, and 120 m at the very least.

## What this cannot tell
- What lies in the ground: rock, laterite, water, foundations, wells. The model has no survey of it.
- Pipes, cables and drains. No plan of them with positions is open to us: the public list of the Smart City tenders names drawings of 2018, but their links no longer work. The model draws none, and an empty ground in the picture does not mean an empty ground.
- How many people would ride, what it would cost, who would lose land.
- Heights: those of the street are estimates in many places, and the depth of the rails follows them.

## Where the sizes come from
Marked *: seen only as a search result, the document itself did not open for us.
- Light metro (Government of India, standards for "Metrolite" and "Metro Neo")*: trains 2.65 m wide, bends down to 25 m, slopes up to 6 in 100, 5.5 m free over a road, a pillar with its guard no wider than 2.2 m, up to 60 km/h.
- Ordinary metro*: bends of 200 m wanted and 120 m at least, slopes of 2 in 100 and 4 at most (project report for Ahmedabad); 5.5 m over the road (Nagpur).
- Tunnels*: 5.6 to 5.8 m inside in Bengaluru, 5.8 m in Delhi, about 5 m from tunnel to tunnel.
- The rest (roof, seats, glass, colours, signs) is our own design.

[1] daijiworld.com, 5 March 2025, newsID 1274327. [2] daijiworld.com, 12 April 2025, newsID 1277484.

Lines worked out by `node scripts/make-metro.mjs`; made and checked by `node scripts/check-metro.mjs --write`.
