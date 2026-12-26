// Places to cross a road on foot, as seen in pictures: where, how worn, and when the picture was taken. The map of OpenStreetMap has few of them and never says how worn they are.
// Real observations only. One file for each stretch. Form: schemas/street-crossing.schema.json. Check: node scripts/check-damage.mjs
import { toMetres } from '../../geo.js';
import route from './route.json' with { type: 'json' };
import jyoti from './jyoti.json' with { type: 'json' };
import hill from './hill.json' with { type: 'json' };
import mgroad from './mgroad.json' with { type: 'json' };
import maidan from './statebank-maidan.json' with { type: 'json' };
import stand from './statebank-stand.json' with { type: 'json' };
import balmatta from './balmatta.json' with { type: 'json' };
import hampankatta from './hampankatta.json' with { type: 'json' };
import clocktower from './clocktower.json' with { type: 'json' };
import campus from './campus.json' with { type: 'json' };
import hosabettu from './hosabettu.json' with { type: 'json' };
/** All records; e, n: this side of the road in metres, to: the other side. */
export const CROSSINGS = [route, jyoti, hill, mgroad, maidan, stand, hampankatta, clocktower, campus, balmatta, hosabettu].flat().map((d) => { const [e, n] = toMetres(d.lon, d.lat); return { ...d, e, n, to: toMetres(...d.to) }; });
