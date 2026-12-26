// node scripts/sim-rain.mjs regenerates the study. --check compares without writing.
// --sensitivity adds a run with half the time step. All lengths in metres, time in seconds.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { groundHeight, mound, terrainHeight } from '../src/terrain.js';
import { alongside } from '../src/route/roads.js';
import { PLACES, BUILDINGS } from '../src/places/index.js';
import corridor from '../src/data/tram-corridor.json' with { type: 'json' };

const dx = 2, radius = 36, path = corridor.points;
const streets = [...new Set(path.filter(p => p.carriageway_m).map(p => p.road).filter(Boolean))];
const key = (e,n) => e * 8192 + n, offsets = [dx*8192, dx, -dx*8192, -dx];
const cells = new Map();
// Rasterise the actual polyline, including the turns. Leave one ring for free outflow.
for (let i=1; i<path.length; i++) {
  const a=path[i-1], b=path[i], x=b.e-a.e, y=b.n-a.n;
  for (let e=dx*Math.ceil((Math.min(a.e,b.e)-radius)/dx); e<=Math.max(a.e,b.e)+radius; e+=dx)
    for (let n=dx*Math.ceil((Math.min(a.n,b.n)-radius)/dx); n<=Math.max(a.n,b.n)+radius; n+=dx) {
      const t=Math.max(0,Math.min(1,((e-a.e)*x+(n-a.n)*y)/(x*x+y*y || 1)));
      const d=Math.hypot(e-a.e-x*t,n-a.n-y*t), k=key(e,n);
      if (d<=radius && !(cells.get(k)?.d<=d)) cells.set(k,{e,n,d,k});
    }
}
function fill(poly, change) {
  const X=poly.map(p=>p[0]), Y=poly.map(p=>p[1]);
  for(let e=dx*Math.ceil(Math.min(...X)/dx);e<=Math.max(...X);e+=dx)
    for(let n=dx*Math.ceil(Math.min(...Y)/dx);n<=Math.max(...Y);n+=dx) {
      const c=cells.get(key(e,n)); if(!c) continue;
      let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
        const [x,y]=poly[i], [u,v]=poly[j];
        if ((y>n)!==(v>n) && e<x+(n-y)*(u-x)/(v-y)) inside=!inside;
      }
      if(inside) change(c);
    }
}
for(const p of PLACES) {
  for(const a of p.areas || []) fill(a.p,c=>c.land=/earth|laterite/.test(a.surface)?'soil':'paving');
  for(const m of p.marks || []) if(m.k==='drain') {
    for(let i=1;i<m.pts.length;i++) {
      const [x,y]=m.pts[i-1], [u,v]=m.pts[i], L=Math.ceil(Math.hypot(x-u,y-v)) || 1;
      for(let j=0;j<=L;j++) {
        const c=cells.get(key(dx*Math.round((x+(u-x)*j/L)/dx),dx*Math.round((y+(v-y)*j/L)/dx)));
        if(c) c.grate=true;
      }
    }
  }
}
for(const b of BUILDINGS) if(!b.onPosts) fill(b.p,c=>c.roof=true);
const grid=[...cells.values()].sort((a,b)=>a.k-b.k), open=grid.filter(c=>!c.roof);
const intake={road:1,paving:3,soil:12,grass:25};
for(const [i,c] of open.entries()) {
  const {e,n,k}=c, q=alongside(e,n)[0], island=mound(e,n);
  c.i=i; c.z=groundHeight(e,n)+island; c.rain=1; c.street=-1;
  c.boundary=offsets.some(d=>!cells.has(k+d));
  if(island) c.land='grass';
  else if(c.z-terrainHeight(e,n)>.035) c.land='paving';
  else if(q) {
    const {R,s,r,over}=q, gap=Math.abs(r)-R.widthAt(s)[r>0?1:0], m=R.median;
    if(gap<=0 && over<1) {
      c.land='road'; c.street=streets.indexOf(R.name);
      c.edge=gap>=-dx;
      if(m && s>=(m.from??0) && s<=(m.to??R.length) && !m.gaps?.some(([a,b])=>s>a && s<b)) {
        c.divider={id:R.id,r,w:m.w,h:m.h};
        if(Math.abs(r)<m.w/2) { c.z+=m.h; c.street=-1; c.land='paving'; }
      }
    }
  }
  c.land??='soil';
}
// Route roof rain to the nearest open cell by a multi-source breadth-first walk.
const queue=open.slice();
for(const c of queue) for(const d of offsets) {
  const b=cells.get(c.k+d);
  if(b?.roof && !b.outlet) { b.outlet=c.outlet || c; b.outlet.rain++; queue.push(b); }
}
assert.equal(open.reduce((s,c)=>s+c.rain,0),grid.length);
console.log(grid.length,'cells;',grid.length-open.length,'roof;',open.filter(c=>c.grate).length,'marked drain cells');
console.log(streets.map((s,i)=>[s,open.filter(c=>c.street===i).length]));

// Face crests keep a thin median or a kerb between samples from vanishing.
const N=open.length, F=()=>new Float64Array(N);
const east=new Int32Array(N).fill(-1), north=east.slice(), rimE=F(), rimN=F();
const edges=[], sinks=[], watched=[], waterIn=F(), soil=F(), drain=F();
for(const c of open) {
  const {i,k,e,n,land}=c;
  waterIn[i]=c.rain;
  soil[i]=intake[land]/3600000;
  if(c.street>=0) watched.push(i);
  if(c.boundary) edges.push(i);
  if(c.grate || c.edge) {
    // 1 L/s per marked drain square or 0.1 L/s per two metres of assumed kerb inlet.
    drain[i]=(c.grate ? .001 : .0001)/(dx*dx); sinks.push(i);
  }
  for(const [d,adj,rim] of [[offsets[0],east,rimE],[offsets[1],north,rimN]]) {
    const b=cells.get(k+d); if(!b || b.roof) continue;
    adj[i]=b.i;
    const a=c.divider, f=b.divider;
    if(a && a.id===f?.id && a.r*f.r<0) rim[i]=a.h;
    else if(land==='road' || b.land==='road') {
      const x=(e+b.e)/2, y=(n+b.n)/2;
      rim[i]=Math.max(0,groundHeight(x,y)+mound(x,y)-Math.max(c.z,b.z));
    }
  }
}
// Street View heights are rounded to metres (docs/TRAM-CORRIDOR.md, Slopes).
// Bilinear noise on a 30 m lattice moves a whole piece of street together.
function bed(seed) {
  let state=seed;
  const noise=new Map(), sample=(x,y)=>{
    const k=key(x,y);
    if(!noise.has(k)) { state=(Math.imul(1664525,state)+1013904223)>>>0; noise.set(k,state/4294967296-.5); }
    return noise.get(k);
  };
  return Float64Array.from(open,({e,n,z})=>{
    if(!seed) return z;
    const x=Math.floor(e/30),y=Math.floor(n/30),u=e/30-x,v=n/30-y;
    const row=j=>(1-u)*sample(x,j)+u*sample(x+1,j);
    return z+(1-v)*row(y)+v*row(y+1);
  });
}

// Diffusive shallow water, split into conservative face exchanges. Chézy velocity
// C sqrt(depth * slope), capped by the available film and pair equilibrium.
// Reverse the sweep and swap axes to avoid favouring one side of a hill.
function sweep(h,z,adj,rim,first,step,dt) {
  for(let i=first;i>=0 && i<h.length;i+=step) {
    const j=adj[i]; if(j<0) continue;
    const head=z[i]+h[i]-z[j]-h[j];
    const a=head>0?i:j, b=head>0?j:i;
    const film=h[a]-Math.max(0,z[b]-z[a])-rim[i];
    if(film<=0) continue;
    const diff=Math.abs(head);
    const move=Math.min(film,diff*.5,dt/dx*32*film*Math.sqrt(film*diff/dx));
    h[a]-=move; h[b]+=move;
  }
}
function simulate(z,rate,pipes,dt=2) {
  const low=F().fill(Infinity), h=F(), peak=F(), when=F(), rain=rate/3600000*dt;
  let absorbed=0,escaped=0,drained=0,retained=0;
  for(let t=dt,k=0;t<=3600;t+=dt,k++) {
    for(let i=0;i<N;i++) {
      const wet=h[i]+rain*waterIn[i], loss=Math.min(wet,soil[i]*dt);
      absorbed+=loss; h[i]=wet-loss;
    }
    const a=k%2, b=(k>>1)%2;
    const x=()=>sweep(h,z,east,rimE,a?N-1:0,a?-1:1,dt);
    const y=()=>sweep(h,z,north,rimN,b?N-1:0,b?-1:1,dt);
    if(a===b) { x(); y(); } else { y(); x(); }
    if(pipes) for(const i of sinks) {
      const loss=Math.min(drain[i]*dt,h[i]); h[i]-=loss; drained+=loss;
    }
    for(const i of edges) { escaped+=h[i]; h[i]=0; }
    if(t>=3300) for(const i of watched) low[i]=Math.min(low[i],h[i]);
    for(const i of watched) if(h[i]>peak[i]) { peak[i]=h[i]; when[i]=t; }
  }
  for(const v of h) { assert(v>=0 && Number.isFinite(v)); retained+=v; }
  const input=grid.length*rate/1000;
  const error=Math.abs(input-retained-escaped-drained-absorbed)/input;
  assert(error<.001);
  const balance=Object.fromEntries(Object.entries({input,retained,escaped,drained,absorbed}).map(([k,v])=>[k,+(v*dx*dx).toFixed(3)]));
  const maxima=streets.map((street,s)=>{
    let best=-1;
    for(const i of watched) if(open[i].street===s && (best<0 || peak[i]>peak[best])) best=i;
    assert(best>=0,street);
    const {e,n}=open[best];
    return {street,e,n,mm:Math.round(peak[best]*1000),seconds:when[best]};
  });
  return {peak,h,low,summary:{rate,pipes,balance,error,maxima}};
}
const z=bed(0), runs=[];
// Closed two-cell tests: a lake at rest, an overtopped kerb and a draining step.
for(const [height,depth,crest,expected] of [
  [[.25,0],[.25,.5],0,[.25,.5]], [[0,0],[.08,0],.1,[.08,0]],
  [[0,0],[.12,0],.1,[.1,.02]], [[.2,0],[.06,0],0,[0,.06]],
  [[0,0],[0,.12],0,[.06,.06]]
]) {
  sweep(depth,height,[1,-1],[crest,0],0,1,8);
  assert(depth.every((v,i)=>Math.abs(v-expected[i])<1e-10));
}
for(const rate of [20,60,120]) for(const pipes of [false,true]) {
  const r=simulate(z,rate,pipes);
  assert(r.summary.maxima.every(m=>m.seconds>0 && m.seconds<=3600 && m.mm>0));
  assert(pipes ? r.summary.balance.drained>0 : r.summary.balance.drained===0);
  runs.push(r);
  console.log(rate,pipes,r.summary.balance,r.summary.maxima.map(m=>m.mm));
}

// Minimum spill elevation to any open boundary, including the same face crests.
// A moving sheet above a downhill street alone does not count as a puddle.
const graph=Array.from(open,()=>[]);
for(const [adj,rim] of [[east,rimE],[north,rimN]]) for(let i=0;i<N;i++) {
  const j=adj[i]; if(j<0) continue;
  graph[i].push([j,rim[i]]); graph[j].push([i,rim[i]]);
}
function basins(z) {
  const level=F().fill(Infinity), heap=[];
  function push(i,h) {
    level[i]=h;
    let k=heap.length;
    while(k>0) {
      const parent=(k-1)>>1;
      if(heap[parent].h<=h) break;
      heap[k]=heap[parent]; k=parent;
    }
    heap[k]={i,h};
  }
  for(const i of edges) push(i,z[i]);
  while(heap.length) {
    const {i,h}=heap[0], last=heap.pop();
    if(heap.length) {
      let k=0;
      while(2*k+1<heap.length) {
        let j=2*k+1;
        if(j+1<heap.length && heap[j+1].h<heap[j].h) j++;
        if(heap[j].h>=last.h) break;
        heap[k]=heap[j]; k=j;
      }
      heap[k]=last;
    }
    if(h!==level[i]) continue;
    for(const [j,rim] of graph[i]) {
      const spill=Math.max(h,Math.max(z[i],z[j])+rim);
      if(spill<level[j]) push(j,spill);
    }
  }
  return level.map((h,i)=>h-z[i]);
}

// A standing-water candidate must stay above 50 mm through the last five minutes.
// Test the exact same square in 20 independent downpours with assumed drains.
const base=runs.at(-1), capacity=basins(z), hits=new Uint8Array(N);
if(process.argv.includes('--sensitivity')) {
  const fine=simulate(z,120,true,1);
  console.log('1 s sensitivity',fine.summary.balance,fine.summary.maxima.map(m=>m.mm));
}
let worst=Math.max(...runs.map(r=>r.summary.error));
for(let trial=1;trial<=20;trial++) {
  const altered=bed(7919*trial), basin=basins(altered), r=simulate(altered,120,true);
  worst=Math.max(worst,r.summary.error);
  for(const i of watched) if(basin[i]>=.05 && r.low[i]>=.05) hits[i]++;
}
const places=[];
for(const i of watched.filter(i=>capacity[i]>=.05 && base.low[i]>=.05 && hits[i]>10)
  .sort((a,b)=>hits[b]-hits[a] || base.h[b]-base.h[a])) {
  const {e,n,street}=open[i];
  if(places.some(p=>(e-p.e)**2+(n-p.n)**2<225)) continue;
  places.push({e,n,street:streets[street],mm:Math.round(base.h[i]*1000),share:hits[i]/20});
}
assert(places.length>0);
console.log(places.length,'places; worst relative error',worst);
const {rainMap}=await import('./rain-map.mjs');
function output(file,data) {
  if(process.argv.includes('--check')) assert.equal(readFileSync(file,'utf8')===data,true,file+' is out of date');
  else writeFileSync(file,data);
}
output('src/data/rain.json',JSON.stringify({note:'Water may stand here. Simulation only, 120 mm/h for one hour with assumed drains.',trials:20,places},null,1)+'\n');
output('docs/astra/rain.svg',rainMap(grid,places,streets,base.summary.maxima));
const rows=['mm/h,assumed_drains,street,e_m,n_m,peak_mm,seconds'];
for(const {summary:r} of runs) for(const m of r.maxima) rows.push([r.rate,r.pipes,m.street,m.e,m.n,m.mm,m.seconds].join(','));
output('docs/astra/rain-peaks.csv',rows.join('\n')+'\n');
