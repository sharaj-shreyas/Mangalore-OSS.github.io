// Models of the buildings in places written as map files. One line for each place: import * as corner from './corner/build.js'; then ...corner below. Guide: docs/FILE-GUIDE.md.
import * as balmattacross from './balmattacross/build.js';
import * as milagres from './milagres/build.js';
import * as bejaikapikad from './bejaikapikad/build.js';
import * as kapikadroad from './kapikadroad/build.js';
import * as honnakatte from './honnakatte/build.js';
import * as honnakattenorth from './honnakattenorth/build.js';

export const ADDED_MODELS = { ...balmattacross, ...milagres, ...bejaikapikad, ...kapikadroad, ...honnakatte, ...honnakattenorth };
