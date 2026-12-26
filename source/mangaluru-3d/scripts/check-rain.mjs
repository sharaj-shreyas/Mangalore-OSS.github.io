// Node checks exercise the objects Three will draw. No WebGL context is created here.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { AIR, clock } from '../src/reveal.js';
import { buildRain } from '../src/rain.js';
import { cover } from '../src/rain-cover.js';
import { groundHeight } from '../src/terrain.js';
import { STAND_ROOFS } from '../src/places/statebank.stand.rain.js';
import { DROPS, windscreen } from '../src/vehicle/cabin.js';
import study from '../src/data/rain.json' with { type: 'json' };

const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(60,1,.1,1000);
scene.fog=new THREE.FogExp2(new THREE.Color().setHSL(.56,.2,.65),.002);
const site=study.places[0];
function stand({e,n}) {
  camera.position.set(e,groundHeight(e,n)+2,-n);
  camera.updateMatrixWorld();
}
stand(site);
function car(x,z,i) {
  const g=new THREE.Group(), h=i*.2;
  g.position.set(x,0,z); g.rotation.set(.03,-h,0,'YXZ');
  g.userData={L:5,W:2,H:2.5};
  return g;
}
const roof=cover(), boxes=Array.from({length:20},(_,i)=>car((i%5-2)*6,Math.floor(i/5)*7-10,i));
const eye=new THREE.Vector3(3000,0,0);
for(const g of boxes) g.position.x+=eye.x;
roof.update(eye,boxes,[],[]);
for(const g of boxes) for(const x of [-.99,0,.99]) for(const z of [-2.49,0,2.49]) {
  const p=new THREE.Vector3(x,0,z).applyMatrix4(new THREE.Matrix4().compose(g.position,g.quaternion,g.scale));
  assert(roof.at(p.x,-p.z)>2.49,'car roof corner');
}
roof.update(eye,[],[],[]);
for(const g of boxes) assert.equal(roof.at(g.position.x,-g.position.z),-1000);
let samples=0;
for(const hall of STAND_ROOFS) {
  const a=-hall.rotation.y, {L,W,H}=hall.userData;
  roof.update(hall.position,[],STAND_ROOFS,[]);
  for(let l=-L/2;l<L/2;l+=.5) for(let w=-W/2;w<W/2;w+=.5) {
    const e=hall.position.x+l*Math.sin(a)+w*Math.cos(a);
    const n=-hall.position.z+l*Math.cos(a)-w*Math.sin(a);
    assert(roof.at(e,n)>hall.position.y+H-.2,'hall roof'); samples++;
  }
}
const mod=car(3000,0,1); mod.updateMatrix();
roof.update(eye,[],[],[{mods:[{g:mod,l:8}]}]);
assert(roof.at(3000,0)>3.4);
const g=car(site.e,-site.n,0), c={e:site.e,n:site.n,h:0,v:6,L:5,W:2};
let underground=false, inside=false, calls=0;
const weather=buildRain({scene,camera,renderer:{domElement:{height:800}},height:groundHeight,
  roofs:()=>[g],halls:()=>STAND_ROOFS,hero:()=>({g}),inside:()=>inside,underground:()=>underground,
  movers:()=>{ calls++; return [{c,g}]; }});
const get=name=>weather.group.getObjectByName(name);
const env={close:[]};
function tick(dt=1/60) {
  clock.uTime.value+=dt; g.position.set(c.e,groundHeight(c.e,c.n),-c.n);
  weather.update(dt,env);
}
tick(); assert.equal(calls,0); assert(!weather.group.visible);
AIR.rain.value=AIR.wet.value=AIR.pool.value=1;
tick(); const v0=DROPS.travel.value;
AIR.rain.value=.5; tick(); assert(DROPS.travel.value>v0);
AIR.rain.value=1;
for(let i=0;i<60;i++) { c.n+=.1; tick(); }
const wakes=get('wheel wakes'), first=get('rain pool'), fill=first.material.uniforms.fill;
assert(wakes.visible && wakes.geometry.instanceCount>2);
const flow=wakes.geometry.attributes.flow;
assert.equal(flow.getW(0),-flow.getW(1));
const small=fill.value;
c.v=0;
for(let i=0;i<120;i++) tick();
assert(fill.value>small && !wakes.visible);
assert(weather.group.children.filter(o=>o.isPoints).every(o=>o.userData.i>0));
for(const p of study.places) {
  assert(p.share>.5 && p.share<=1 && Number.isInteger(p.share*study.trials));
  stand(p); tick();
  const active=weather.group.children.filter(o=>o.visible && o.name==='rain pool');
  assert(active.length);
  for(const pool of active) {
    const {position,shore}=pool.geometry.attributes;
    assert.equal(position.count,shore.count);
    assert(position.array.every(Number.isFinite) && shore.array.every(Number.isFinite));
    assert(Math.min(...shore.array)<.001);
    assert(!pool.material.fragmentShader.includes('sampler'));
  }
}
camera.position.copy(STAND_ROOFS[2].position).y+=1.5;
tick(); assert(!get('rain-sheets').visible); assert(get('roof runoff').visible);
inside=true; stand(site); tick(); assert(!get('rain-sheets').visible);
underground=true; tick(); assert(!weather.group.visible);
inside=underground=false;
tick(4); const full=fill.value; AIR.rain.value=AIR.pool.value=0;
tick(); assert(fill.value<full && fill.value>full*.99);
assert(!get('roof runoff').visible && !get('rain').visible);
// Instantiate the real windscreen and wiper with a simple pane. Stub only the
// canvas paint calls used to texture the wiper materials in a browser.
const pane=new THREE.Group(), body=new THREE.Group(), cabin=new THREE.Group();
pane.add(body); body.add(cabin);
pane.userData.model={glass:new THREE.PlaneGeometry(1,1),atlas:{
  w:1,h:1,R:{front:{x:0,y:0,w:1,h:1}},textures:()=>[new THREE.Texture()]}};
const gradient=()=>({addColorStop(){}});
globalThis.document={createElement:()=>({getContext:()=>({
  createImageData:(x,y)=>({data:new Uint8ClampedArray(x*y*4)}),putImageData(){},
  fillRect(){},createLinearGradient:gradient,createRadialGradient:gradient
})})};
let wiper;
try {
  wiper=windscreen(cabin,{bottom:[0,0],top:[1,0],arms:[[0,0,.4]],amp:.65,mid:.7});
} finally { delete globalThis.document; }
const glass=cabin.children.find(m=>m.geometry?.attributes.q);
assert.equal(glass.geometry.attributes.q.count,6);
assert.equal(glass.material.uniforms.travel,DROPS.travel);
wiper.update(); assert(glass.visible);
let shaders=0;
function checkMaterial(o){
  if(!o.material) return;
  const {vertexShader:v,fragmentShader:f,uniforms}=o.material;
  for(const stage of [v,f]) {
    assert(!stage.includes('undefined') && stage.includes('void main()'));
    for(const [a,b] of [['{','}'],['(',')'],['[',']']]) assert.equal(stage.split(a).length,stage.split(b).length);
    for(const [,names] of stage.matchAll(/uniform\s+\w+\s+([^;]+);/g)) for(const name of names.split(',')) {
      assert(uniforms[name.trim().split('[')[0]],name);
    }
  }
  for(const [,name] of v.matchAll(/attribute\s+\w+\s+(\w+)/g)) assert(o.geometry.attributes[name],name);
  for(const [varying] of f.matchAll(/varying\s+\w+\s+\w+/g)) assert(v.includes(varying),varying);
  shaders++;
}
weather.group.traverse(checkMaterial); checkMaterial(glass);
AIR.wet.value=0; wiper.update(); assert(!glass.visible); const count=calls; tick(); tick();
assert(!weather.group.visible && calls===count);
console.log('Rain checks passed.',samples,'hall samples, 20 cars, train,',study.places.length,'sites,',shaders,'material interfaces.');
