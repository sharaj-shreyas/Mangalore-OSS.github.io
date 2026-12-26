// Does the imagined tram line stay on today's carriageways? Strict rule of the owner: nothing is widened, tracks and platforms fit into the road there is.
// Looks at the outer edge of the tram and of every platform, metre by metre. Where a road's width is only estimated, so is the answer.  node scripts/check-kerbs.mjs
import { longLayout } from '../src/improve/long.js';
import { around } from '../src/route/roads.js';
import { BUILDINGS } from '../src/places/index.js';
import { inPoly } from '../src/improve/section.js';
const P=longLayout(),L=P.line,T=P.T;
const onRoad=(p)=>{const A=around(p[0],p[1]);return A.length?Math.min(...A.map(o=>o.over)):99};
const inHouse=p=>BUILDINGS.some(b=>b.p&&Math.abs(b.p[0][0]-p[0])<90&&Math.abs(b.p[0][1]-p[1])<90&&inPoly(b.p,p[0],p[1]));
for(const [what,k,cut] of [['body of the tram','tram',.35],['platform','plat',0]])for(const g of [0,1]){let runs=[],tot=0,house=0;
 for(let x=Math.ceil(T.x0);x<T.x1;x++){const e=P.E[g][k][x]-cut;if(k==='plat'&&P.E[g].plat[x]-P.E[g].tram[x]<.3)continue;const p=L.at(x,(g?1:-1)*e),o=onRoad(p);if(inHouse(p))house++;if(o>.1){tot++;const r=runs.at(-1);if(r&&x-r[1]<4){r[1]=x;r[2]=Math.max(r[2],o)}else runs.push([x,x,o]);}}
 if(tot>1||house)process.exitCode=1;console.log(what,g?'to State Bank':'to KSRTC','| m outside every carriageway',tot,'| in a building',house,'|',runs.map(r=>`${r[0]}-${r[1]} (${r[2].toFixed(1)} m)`).join(', '));}
