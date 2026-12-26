// Sizes of the two imagined metro lines, metres, and where they come from. Both use the same trains, so that they can be compared fairly with each other and with the tram.
/** The light metro on pillars. */
export const OVER = {
  deck: 7.8, clear: 5.5, depth: 2.3, foot: 2.2, lane: 2.95, radius: 40, grade: 0.04, apart: 3.7, // deck: edge to edge; clear: free height over the road; depth: underside of the beams to the top of the rail; foot: width of the pillar with its guard; apart: from track to track
  span: [16, 32], tries: [25, 26, 24, 27, 23, 28, 22, 29, 21, 30, 20, 31, 19, 32, 18, 17, 16], portal: [4.6, 14], // portal: where the two posts beside the road may stand, from the middle of the line
  platform: 36, side: 2.6, wide: 13.6, high: 0.3, stairs: [[19, 2.4, 'straight'], [19, 2, 'narrow']], // stairs: the ground that stairs and a lift need, long and wide; side: width of each platform. No ticket hall: tickets are bought on the phone or at a post on the platform, as on a tram
};
/** The same trains in two bored tunnels, stations dug from above. */
export const UNDER = {
  inner: 5.8, outer: 6.4, apart: 12.4, radius: 200, tight: 150, wide: 400, grade: 0.03, railBox: 14.2, railTunnel: 11.1, // railBox, railTunnel: top of the rail under the ground, in a station and in a tunnel (one tunnel width of soil above it)
  box: 80, boxWide: 19, platform: 36, island: 9.6, roof: 3, tail: 84, stairs: [[11, 3, 'mouth'], [7.5, 2.6, 'small mouth']], straights: [[55, 135], [560, 640], [1110, 1190], [1960, 2040], [2675, 2755], [3085, 3185]], // straights: metres along the tram's line where each station lies
};
/** near: metres along the tram's line (long.js). The same six places for both lines. */
export const STOPS = [
  { id: 'statebank', en: 'State Bank', kn: 'ಸ್ಟೇಟ್ ಬ್ಯಾಂಕ್', over: 60, under: 95, end: true }, { id: 'hampan', en: 'Hampankatta', kn: 'ಹಂಪನಕಟ್ಟೆ', over: 610, under: 600 }, { id: 'centre', en: 'City Centre', kn: 'ಸಿಟಿ ಸೆಂಟರ್', over: 1150, under: 1150 },
  { id: 'pvs', en: 'PVS Circle', kn: 'ಪಿ.ವಿ.ಎಸ್. ವೃತ್ತ', over: 1985, under: 2000 }, { id: 'corp', en: 'City Corporation', kn: 'ಮಹಾನಗರ ಪಾಲಿಕೆ', over: 2740, under: 2715 }, { id: 'ksrtc', en: 'KSRTC Bus Stand', kn: 'ಕೆ.ಎಸ್.ಆರ್.ಟಿ.ಸಿ.', over: 3125, under: 3135, end: true } ];
