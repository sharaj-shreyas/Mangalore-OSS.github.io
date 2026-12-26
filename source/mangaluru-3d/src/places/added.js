// Places written as map files: src/places/<id>/place.json. One line for each here, and its models in added.models.js. Guide: docs/FILE-GUIDE.md.
//   import corner from './corner/place.json' with { type: 'json' };
//   export const ADDED = [corner].map(fromMap);
import { fromMap } from './frommap.js';
import { withStreet } from './milagres/street.js';
import { withRoad } from './theresa/street.js';
import { draw as jail } from './jailroad/draw.js';
import { withStreet as honnakatteStreet } from './honnakatte/street.js';
import { withStreet as honnakattenorthStreet } from './honnakattenorth/street.js';
import { withStreet as hosabettuStreet } from './hosabettu/street.js';
import balmattacross from './balmattacross/place.json' with { type: 'json' };
import milagres from './milagres/place.json' with { type: 'json' };
import bejaikapikad from './bejaikapikad/place.json' with { type: 'json' };
import kapikadroad from './kapikadroad/place.json' with { type: 'json' };
import lalbaghbejai from './lalbaghbejai/place.json' with { type: 'json' };
import bejaikavoor from './bejaikavoor/place.json' with { type: 'json' };
import bejaijunction from './bejaijunction/place.json' with { type: 'json' };
import theresa from './theresa/place.json' with { type: 'json' };
import jailroad from './jailroad/place.json' with { type: 'json' };
import honnakatte from './honnakatte/place.json' with { type: 'json' };
import honnakattenorth from './honnakattenorth/place.json' with { type: 'json' };
import hosabettu from './hosabettu/place.json' with { type: 'json' };

export const ADDED = [fromMap(balmattacross), withStreet(fromMap(milagres)), ...[bejaikapikad, kapikadroad, lalbaghbejai, bejaikavoor, bejaijunction].map(fromMap), withRoad(fromMap(theresa)), jail(fromMap(jailroad)), honnakatteStreet(fromMap(honnakatte)), honnakattenorthStreet(fromMap(honnakattenorth)), hosabettuStreet(fromMap(hosabettu))];
