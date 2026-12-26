// Models of the buildings in places written as map files. One line for each place: import * as corner from './corner/build.js'; then ...corner below. Guide: docs/FILE-GUIDE.md.
import * as balmattacross from './balmattacross/build.js';
import * as milagres from './milagres/build.js';
import * as bejaikapikad from './bejaikapikad/build.js';
import * as kapikadroad from './kapikadroad/build.js';
import * as lalbaghbejai from './lalbaghbejai/build.js';
import * as bejaikavoor from './bejaikavoor/build.js';
import * as bejaijunction from './bejaijunction/build.js';
import * as theresa from './theresa/build.js';
import { hpcreamth } from './theresa/front.js';
import * as honnakatte from './honnakatte/build.js';
import * as honnakattenorth from './honnakattenorth/build.js';
import * as hosabettu from './hosabettu/build.js';

export const ADDED_MODELS = { ...balmattacross, ...milagres, ...bejaikapikad, ...kapikadroad, ...lalbaghbejai, ...bejaikavoor, ...bejaijunction, ...theresa, hpcreamth, ...honnakatte, ...honnakattenorth, ...hosabettu };
