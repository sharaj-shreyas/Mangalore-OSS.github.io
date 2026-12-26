// Quarter-metre roof heights around the eye. Only weather shaders sample this map.
// Cache static outlines and add moving boxes afresh, so no queue can evict a hall.
import * as THREE from 'three';
import { BUILDINGS } from './places/index.js';
import { floorOf } from './terrain.js';

const size=224, step=.25, span=size*step, clear=-1000;
export const shelterShader=`
uniform sampler2D roofMap;
uniform vec2 roofOrigin;
bool under(vec3 p) {
  vec2 uv=(vec2(p.x,-p.z)-roofOrigin)/${span.toFixed(1)};
  if(any(lessThan(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.)))) return false;
  return p.y<texture2D(roofMap,uv).r;
}`;

export function cover() {
  const fixed=new Float32Array(size*size), live=fixed.slice(), origin=new THREE.Vector2(Infinity,Infinity);
  const texture=new THREE.DataTexture(live,size,size,THREE.RedFormat,THREE.FloatType);
  const uniforms={roofMap:{value:texture},roofOrigin:{value:origin}};
  const tops=new WeakMap(), eaves=[];
  let previous, revision=0;
  function paint(data,poly,top) {
    const rows=poly.map(p=>(p[1]-origin.y)/step), hits=[];
    for(let j=Math.max(0,Math.floor(Math.min(...rows))); j<Math.min(size,Math.ceil(Math.max(...rows))); j++) {
      hits.length=0;
      for(let a=0,b=poly.length-1;a<poly.length;b=a++) {
        if((rows[a]>j+.5)!==(rows[b]>j+.5)) {
          const t=(j+.5-rows[a])/(rows[b]-rows[a]);
          hits.push((poly[a][0]+t*(poly[b][0]-poly[a][0])-origin.x)/step);
        }
      }
      if(hits.length>2) hits.sort((a,b)=>a-b);
      for(let i=0;i<hits.length;i+=2) {
        const lo=Math.max(0,Math.floor(Math.min(hits[i],hits[i+1]))-1);
        const hi=Math.min(size,Math.ceil(Math.max(hits[i],hits[i+1]))+1);
        for(let x=lo;x<hi;x++) {
          const k=j*size+x;
          data[k]=Math.max(data[k],top);
          if(j) data[k-size]=Math.max(data[k-size],top);
          if(j<size-1) data[k+size]=Math.max(data[k+size],top);
        }
      }
    }
  }
  function box(data,g,L,W,H,drip=false) {
    const {x,y,z}=g.position;
    if(!Number.isFinite(L+W+H) || Math.max(Math.abs(x-origin.x-span/2),Math.abs(-z-origin.y-span/2))>span/2+(L+W)/2) return;
    const a=drip || g.rotation.order==='YXZ' ? -g.rotation.y : Math.atan2(-g.matrix.elements[8],g.matrix.elements[10]);
    const s=Math.sin(a), c=Math.cos(a), top=y+H+Math.abs(Math.sin(g.rotation.x))*L*.5;
    const corner=(l,w)=>[x+l*s*L/2+w*c*W/2,-z+l*c*L/2-w*s*W/2];
    const p=[corner(-1,-1),corner(-1,1),corner(1,1),corner(1,-1)];
    paint(data,p,top+.12);
    if(drip) for(const j of [1,3]) eaves.push([p[j],p[(j+1)%4],top]);
  }
  function update(eye,vehicles,halls,trains,hero) {
    const x=Math.round(eye.x/6)*6-span/2, n=Math.round(-eye.z/6)*6-span/2;
    if(x!==origin.x || n!==origin.y || halls!==previous) {
      revision++; previous=halls; origin.set(x,n); fixed.fill(clear); eaves.length=0;
      // Test extents without allocating an index for the entire city on the first wet frame.
      for(const b of BUILDINGS) {
        let west=Infinity, south=Infinity, east=-Infinity, north=-Infinity;
        for(let i=0;i<b.p.length;i++) {
          const p=b.p[i];
          west=Math.min(west,p[0]); east=Math.max(east,p[0]);
          south=Math.min(south,p[1]); north=Math.max(north,p[1]);
        }
        if(east<x || west>x+span || north<n || south>n+span) continue;
        const top=tops.get(b) ?? floorOf(b)+(b.H || (b.gh || 3.4)+Math.max(0,(b.fl||1)-1)*(b.fh||3.2));
        tops.set(b,top);
        paint(fixed,b.p,top+.2);
        b.p.forEach((p,i)=>eaves.push([p,b.p[(i+1)%b.p.length],top]));
      }
      for(const g of halls) box(fixed,g,g.userData.L,g.userData.W,g.userData.H,true);
    }
    live.set(fixed);
    for(const g of vehicles) if(g.visible || g===hero) {
      const {L,W,H}=g.userData;
      if(Math.abs(g.position.x-eye.x)>36 || Math.abs(g.position.z-eye.z)>36) continue;
      if(g.rotation.order!=='YXZ') g.updateMatrix();
      box(live,g,L,W,H);
    }
    for(const t of trains) for(const {g,l} of t.mods) box(live,g,l+1.1,2.7,3.55);
    texture.needsUpdate=true;
  }
  function at(e,n,stationary=false) {
    const x=Math.floor((e-origin.x)/step), y=Math.floor((n-origin.y)/step);
    return x>=0 && x<size && y>=0 && y<size ? (stationary?fixed:live)[x+y*size] : clear;
  }
  return {update,at,uniforms,eaves,get revision(){ return revision; }};
}
