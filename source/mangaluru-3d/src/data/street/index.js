// Other things seen along a street: parking places, wires, widths of the walk, advertising, road markings, ages of buildings, drains, ground.
// Real observations only. One file for each stretch. Form: schemas/street-record.schema.json. Check: node scripts/check-damage.mjs
import { toMetres } from '../../geo.js';
import court from './court.json' with { type: 'json' };
import courts from './courts.json' with { type: 'json' };
import hampankatta from './hampankatta.json' with { type: 'json' };
import clocktower from './clocktower.json' with { type: 'json' };
import mgroad from './mgroad.json' with { type: 'json' };
import maidan from './statebank-maidan.json' with { type: 'json' };
import jailroad from './jailroad.json' with { type: 'json' };
import stand from './statebank-stand.json' with { type: 'json' };
import balmatta from './balmatta.json' with { type: 'json' };
import groundMgroad from './ground-mgroad.json' with { type: 'json' };
import groundKsrao from './ground-ksrao.json' with { type: 'json' };
import groundJyoti from './ground-jyoti.json' with { type: 'json' };
import groundBunts from './ground-bunts.json' with { type: 'json' };
import balmattacross from './balmattacross.json' with { type: 'json' };
import milagres from './milagres.json' with { type: 'json' };
import theresa from './theresa.json' with { type: 'json' };
import bejaikapikad from './bejaikapikad.json' with { type: 'json' };
import kapikadroad from './kapikadroad.json' with { type: 'json' };
import lalbaghbejai from './lalbaghbejai.json' with { type: 'json' };
import bejaikavoor from './bejaikavoor.json' with { type: 'json' };
import bejaijunction from './bejaijunction.json' with { type: 'json' };
import honnakatte from './honnakatte.json' with { type: 'json' };
import honnakattenorth from './honnakattenorth.json' with { type: 'json' };
import hosabettu from './hosabettu.json' with { type: 'json' };
/** All records, with e and n in metres added (and to: the other end, for a stretch). */
export const STREET = [court, courts, hampankatta, clocktower, mgroad, maidan, stand, balmatta, groundMgroad, groundKsrao, groundJyoti, groundBunts, balmattacross, milagres, bejaikapikad, kapikadroad, lalbaghbejai, bejaikavoor, bejaijunction, theresa, jailroad, honnakatte, honnakattenorth, hosabettu].flat().map((d) => { const [e, n] = toMetres(d.lon, d.lat); return { ...d, e, n, ...(d.to && { to: toMetres(...d.to) }) }; });
