// Weather-only meshes. The street material and its samplers stay untouched.
import * as THREE from 'three';
import { AIR, clock } from './reveal.js';
import { around } from './route/roads.js';
import { shelterShader } from './rain-cover.js';
import study from './data/rain.json' with { type: 'json' };

const time={t:clock.uTime,rain:AIR.rain,wet:AIR.wet};
const sheetVertex=`
  attribute float shore;
  varying float edge;
  varying vec3 world;
  void main() {
    edge=shore; world=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`;
const sheetFragment=`
  uniform float t,rain,wet,fill;
  uniform vec3 sky;
  varying float edge;
  varying vec3 world;
  float hash(vec2 p) {
    vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  float ripples(vec2 p,float tick) {
    vec2 cell=floor(p), local=fract(p)-.5;
    float phase=tick*(.84+.32*hash(cell+4.))+hash(cell);
    float age=fract(phase);
    vec2 seed=cell+floor(phase)*17.;
    float d=length(local-(vec2(hash(seed),hash(seed+9.))-.5)*.33);
    float front=d-(.24+.07*hash(seed+6.))*sqrt(age);
    float w=clamp(fwidth(d),.006,.12);
    float crest=1.-smoothstep(.003,.014+w,abs(front));
    float trough=1.-smoothstep(.002,.013+w,abs(front+.045));
    return (crest-.58*trough)*(1.-age)*step(hash(seed+3.),rain)*(1.-smoothstep(.035,.12,w));
  }
  void main() {
    vec2 p=world.xz;
    float rim=fill-edge+.034*sin(8.*p.x+sin(7.*p.y))+.019*cos(12.*p.y+3.*p.x);
    vec3 view=normalize(cameraPosition-world);
    float sheen=pow(1.-abs(view.y),3.);
    float ring=ripples(p*1.65,t*1.9)+ripples(mat2(.8,.6,-.6,.8)*p*2.35+6.1,t*1.5);
    if(rim<0.) discard;
    float wind=.012*sin(22.*p.x+13.*p.y+t*2.)*rain;
    // Laterite mud below, a dull sky above: what stands behind a pool is mostly trees and houses, not bright cloud.
    vec3 c=mix(sky*vec3(.30,.25,.20),sky*vec3(.66,.68,.70),clamp(.08+.62*sheen+wind,0.,1.));
    c+=(sky*.8+.05)*ring*.34;
    float fade=1.-smoothstep(32.,58.,distance(cameraPosition,world));
    gl_FragColor=vec4(c,fade*smoothstep(.3,.72,wet)*smoothstep(0.,.34,rim)*(.50+.22*sheen));
  }`;

// Sample a small patch along the carriageway. Keep the high side of a kerb
// outside the shoreline, even when the centre is right beside the pavement.
function pool(site,height,fill,sky) {
  const {e,n,mm}=site, q=around(e,n)[0], dir=q.R.at(q.s)[3], s=Math.sin(dir), c=Math.cos(dir);
  const y=height(e,n), length=Math.min(5,2+mm*.009), width=length*.58;
  const P=[], shore=[], indices=[], nx=12, ny=20;
  for(let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
    const u=i*2/nx-1, v=j*2/ny-1, x=e+c*u*width+s*v*length, z=n-s*u*width+c*v*length;
    const h=height(x,z), r=q.r+u*width;
    const barrier=q.R.median && Math.sign(r)!==Math.sign(q.r);
    P.push(x,Math.min(h,y+.045)+.014,-z);
    shore.push(barrier || h-y>.05 ? 2 : Math.min(2,Math.hypot(u,v)*1.12+Math.max(0,h-y)*9));
    const k=j*(nx+1)+i;
    if(i && j) indices.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  geo.setAttribute('shore',new THREE.Float32BufferAttribute(shore,1)); geo.setIndex(indices);
  const mesh=new THREE.Mesh(geo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{...time,fill,sky},vertexShader:sheetVertex,fragmentShader:sheetFragment}));
  mesh.name='rain pool'; mesh.renderOrder=2;
  return mesh;
}

function strips(count,uniforms,vertexShader,fragmentShader,name) {
  const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));
  g.setIndex([0,1,2,2,1,3]);
  for(const a of ['base','flow']) g.setAttribute(a,new THREE.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(THREE.DynamicDrawUsage));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms,vertexShader,fragmentShader});
  m.forceSinglePass=true;
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.name=name; o.renderOrder=4; o.visible=false;
  return o;
}
const tailVertex=`
  attribute vec4 base,flow;
  attribute vec2 grade;
  varying vec2 uv0;
  varying float strength;
  void main(){
    float along=(position.y-.5)*1.28;
    float age=clamp(flow.z-along*grade.x,0.,1.);
    vec2 across=vec2(-flow.y,flow.x);
    vec3 p=base.xyz;
    p.y+=along*grade.y;
    p.xz+=flow.xy*along*base.w+across*(position.x*(.085+.26*age)+flow.w*age*.52);
    uv0=position.xy; strength=(1.-age)*(1.-age);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;
const tailFragment=`
  uniform float wet;
  uniform vec3 sky;
  varying vec2 uv0;
  varying float strength;
  void main(){
    float strip=1.-smoothstep(.12,1.,abs(uv0.x));
    float ends=smoothstep(.0,.23,min(uv0.y,1.-uv0.y));
    gl_FragColor=vec4(mix(sky*1.55+.08,sky*.18,strip),wet*strength*ends*strip*.65);
  }`;
const dripVertex=shelterShader+`
  attribute vec4 base,flow;
  uniform float t,rain;
  varying float amount;
  void main(){
    float age=fract(t*flow.x+base.w);
    vec3 p=base.xyz;
    p.y-=age*age*flow.y;
    p.xz+=flow.zw*age*.15;
    float len=.045+age*.25;
    amount=(under(p)||under(p-vec3(0.,len,0.)))?0.:rain*(1.-age*.6);
    vec2 eye=cameraPosition.xz-p.xz;
    p.xz+=vec2(-eye.y,eye.x)/max(.001,length(eye))*position.x*.005;
    p.y-=position.y*len;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`;
const dripFragment=`
  uniform vec3 sky;
  varying float amount;
  void main(){ gl_FragColor=vec4(sky*1.4+.12,amount*.56); }`;

export function runoff(group,height,cover) {
  const fill={value:0}, sky={value:new THREE.Vector3()}, sites=study.places.map(site=>({site}));
  const wakes=strips(256,{...time,sky},tailVertex,tailFragment,'wheel wakes');
  wakes.geometry.setAttribute('grade',new THREE.InstancedBufferAttribute(new Float32Array(512),2).setUsage(THREE.DynamicDrawUsage));
  const drips=strips(360,{...time,sky,...cover.uniforms},dripVertex,dripFragment,'roof runoff');
  group.add(wakes,drips);
  const trails=[], previous=new WeakMap();
  let stamp=0, roofWet=0, tileX, tileY, tileH, lastRoof;
  function show(o,n) {
    o.visible=n>0; o.geometry.instanceCount=n;
    if(n) for(const key of o===wakes?['base','flow','grade']:['base','flow']) o.geometry.attributes[key].needsUpdate=true;
  }
  function roofDrops(eye) {
    const origin=cover.uniforms.roofOrigin.value, {base,flow}=drips.geometry.attributes;
    const band=Math.floor(eye.y/6);
    if(tileX===origin.x && tileY===origin.y && tileH===band && cover.revision===lastRoof) {
      drips.visible=drips.geometry.instanceCount>0;
      return;
    }
    lastRoof=cover.revision; tileH=band;
    tileX=origin.x; tileY=origin.y;
    let count=0;
    for(const [[a,b],[x,y],top] of cover.eaves) {
      const len=Math.hypot(x-a,y-b);
      if(len<1 || top-eye.y>18) continue;
      const dx=(y-b)/len, dn=(a-x)/len;
      for(let j=.38;j<len;j+=.55+1.6*Math.abs(Math.sin(j*4.3+a))) {
        const e=a+(x-a)*j/len, n=b+(y-b)*j/len;
        if(Math.hypot(e-eye.x,n+eye.z)>22) continue;
        for(const sign of [-1,1]) {
          const X=e+sign*.49*dx, N=n+sign*.49*dn;
          // Emit only towards open ground. A seam between roofs is not an eave.
          if(cover.at(X,N,true)>-1000 || cover.at(e-sign*.48*dx,n-sign*.48*dn,true)<top-.4) continue;
          const fall=top-height(X,N);
          if(fall<.5) continue;
          const seed=Math.abs(Math.sin(e*75+n*13));
          base.setXYZW(count,X,top,-N,seed);
          flow.setXYZW(count,Math.sqrt(4.905/fall),fall,sign*dx,-sign*dn);
          count++; break;
        }
        if(count>=base.count) return show(drips,count);
      }
    }
    show(drips,count);
  }
  function update(dt,eye,tint,movers) {
    const rain=AIR.rain.value, wet=AIR.wet.value;
    sky.value.copy(tint);
    const target=Math.min(1,Math.max(0,(AIR.pool.value-.55)/.45));
    fill.value+=(target-fill.value)*(1-Math.exp(-dt/(target>fill.value?6:38)));
    for(const entry of sites) {
      const {e,n}=entry.site, visible=fill.value>.04 && Math.hypot(e-eye.x,n+eye.z)<58;
      if(visible && !entry.mesh) group.add(entry.mesh=pool(entry.site,height,fill,sky));
      if(entry.mesh) entry.mesh.visible=visible;
    }
    // The edge takes a moment to saturate. Keep the first frame for the shelter map.
    roofWet=rain>.08?Math.min(1,roofWet+dt*rain*2):0;
    if(roofWet>=1) roofDrops(eye); else drips.visible=false;
    stamp+=dt;
    for(const {c,g} of movers) {
      if(c.out || Math.abs(c.v)<1.5 || g.position.distanceToSquared(eye)>32*32) continue;
      const s=Math.sin(c.h), cos=Math.cos(c.h), dir=Math.sign(c.v);
      const back=g.userData.axle?.[dir>0?1:0] ?? -dir*c.L*.34;
      const x=c.e+back*s, z=-c.n-back*cos, old=previous.get(g);
      const len=old?Math.hypot(x-old.x,z-old.z):0;
      if(old && stamp-old.t<.25 && len<.24) continue;
      if(old && stamp-old.t<.25 && len<3 && old.dir===dir && wet>.32 && Math.abs(old.y-g.position.y)<.45) {
        for(const sign of c.two?[0]:[-1,1]) {
          // Follow each tyre's actual chord on bends, including the longer outer arc.
          const w=c.W*.41*sign, dx=x-old.x+(cos-old.cos)*w, dz=z-old.z+(s-old.s)*w;
          const d=Math.hypot(dx,dz);
          if(d<.015) continue;
          const X=x+cos*w-dx*.5, Z=z+s*w-dz*.5, h=height(X,-Z)+.024;
          if(cover.at(X,-Z,true)>h) continue;
          trails.push({x:X,y:h,z:Z,len:d,s:dx/d,cos:-dz/d,sign:sign*dir,
            start:(stamp+old.t)*.5,duration:stamp-old.t,dy:g.position.y-old.y});
        }
      }
      previous.set(g,{x,z,s,cos,dir,y:g.position.y,t:stamp});
    }
    const {base,flow,grade}=wakes.geometry.attributes;
    while(trails.length && (trails.length>base.count || stamp-trails[0].start>.95)) trails.shift();
    trails.forEach((v,i)=>{
      base.setXYZW(i,v.x,v.y,v.z,v.len);
      flow.setXYZW(i,v.s,-v.cos,(stamp-v.start)/.95,v.sign);
      grade.setXY(i,v.duration/.95,v.dy);
    });
    show(wakes,trails.length);
  }
  return {update,reset(){ roofWet=0; fill.value=0; trails.length=0; stamp+=1; }};
}
