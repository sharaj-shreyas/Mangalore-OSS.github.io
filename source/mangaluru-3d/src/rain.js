// Monsoon rain around the camera: falling streaks, distant sheets, splashes on the ground and spray behind wheels.
import * as THREE from 'three';
import { clock, AIR } from './reveal.js';
import { DROPS } from './vehicle/cabin.js';

import { cover, shelterShader as UNDER } from './rain-cover.js';
import { runoff } from './rain-water.js';

const BOX = [26, 15, 26], empty = [];
function streaks(max, roofs) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const S = new Float32Array(max * 4); for (let i = 0; i < max * 4; i++) S[i] = Math.random(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(S, 4));
  const u = { t: clock.uTime, rain: AIR.rain, ...roofs, col: { value: new THREE.Vector3(0.6, 0.65, 0.7) }, wind: { value: new THREE.Vector2(1.6, 0.7) }, lamp: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 0)) }, night: AIR.night, flash: AIR.flash };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec4 seed; uniform float t,rain; uniform vec2 wind; ${UNDER} uniform vec4 lamp[6]; uniform float night,flash; varying float a; varying vec2 q; varying float L;
    void main(){ vec3 B=vec3(${BOX.map((v) => v.toFixed(1)).join(',')}); float sp=8.6+seed.w*2.6; vec3 v=vec3(wind.x*(.8+.4*seed.w),-sp,wind.y); vec3 p=seed.xyz*B+v*t; p=mod(p-cameraPosition+B*.5,B)-B*.5+cameraPosition; float d=distance(p,cameraPosition);
      vec3 dir=normalize(v), side=normalize(cross(dir,p-cameraPosition)); float len=(.16+.4*seed.w)*(.55+.6*rain), w=.0016+.0013*d*.12+d*.00038; vec3 P=p+dir*len*position.y+side*w*position.x; q=position.xy; a=smoothstep(.35,1.6,d)*smoothstep(13.,8.,d)*step(fract(seed.w*7.31),rain*(.55+.45*rain));
      if(a>0.&&(under(p)||under(p+dir*len))) a=0.; L=0.; for(int i=0;i<6;i++){ vec3 r=p-lamp[i].xyz; float k=dot(r,r); L+=lamp[i].w*smoothstep(1.,-9.,r.y)*22./(6.+k); } gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
    fragmentShader: 'uniform vec3 col; uniform float flash; varying float a; varying vec2 q; varying float L; void main(){ if(a<.01) discard; float e=(1.-abs(q.x))*smoothstep(0.,.25,q.y)*smoothstep(1.,.7,q.y); vec3 c=col*(1.+flash*6.)+vec3(.85,.93,1.)*L; gl_FragColor=vec4(c,a*e*(.44+.3*clamp(L,0.,1.))); }' });
  g.instanceCount = max; m.forceSinglePass = true; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.name = 'rain'; o.userData.max = max; return o;
}
function sheets() { // curtains of rain further out
  const G = new THREE.Group(); [16, 34, 62].forEach((r, i) => { const g = new THREE.CylinderGeometry(r, r, r * 1.5, 48, 1, true), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: { t: clock.uTime, rain: AIR.rain, col: { value: new THREE.Vector3() }, k: { value: i } }, vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform float t,rain,k; uniform vec3 col; varying vec2 q; float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } void main(){ vec2 p=vec2(q.x*(520.+k*420.)+q.y*9.,q.y*9.+t*(5.2-k*.8)); float s=n(p)*n(p*vec2(2.3,.8)+7.); float g=n(vec2(q.x*9.+t*.25,q.y*1.6+t*.5+k)); float a=smoothstep(.22,.75,s)*(.25+.9*g)*smoothstep(0.,.15,q.y)*smoothstep(1.,.75,q.y); gl_FragColor=vec4(col,a*rain*rain*.2); }' }); const c = new THREE.Mesh(g, m); c.renderOrder = 4; G.add(c); }); G.name = 'rain-sheets'; return G;
}
function dots(roofs, max, frag, order) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(max * 3), A = new Float32Array(max * 3); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('life', new THREE.BufferAttribute(A, 3)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...roofs, scale: { value: 600 }, col: { value: new THREE.Vector3(0.6, 0.6, 0.6) } }, vertexShader: UNDER + 'attribute vec3 life; uniform float scale; varying vec2 l; void main(){ l=life.xz; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=life.x<1.?clamp(life.y*scale/max(-p.z,.5),1.,320.):0.; if(under((modelMatrix*vec4(position,1.)).xyz)) gl_PointSize=0.; if(gl_PointSize<.5) gl_Position=vec4(2.,2.,2.,1.); }', fragmentShader: `uniform vec3 col; varying vec2 l; ${frag}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = order; A.fill(9); o.userData = { P, A, max, i: 0 }; return o;
}

/** o: {scene, camera, renderer, height, movers(), hero()} */
export function buildRain(o) {
  const { scene, camera, renderer, height } = o, mask = cover(), S = streaks(14000,mask.uniforms), C = sheets(), G = new THREE.Group(); G.name = 'weather';
  const spl = dots(mask.uniforms,1500, 'void main(){ vec2 p=(gl_PointCoord-.5)*2.; p.y=p.y*-1.+.0; float t=l.x; float ring=smoothstep(.09,.0,abs(length(p*vec2(1.,2.8)+vec2(0.,1.5))-t*.8))*(1.-t); float jets=0.; for(int i=0;i<5;i++){ float a=float(i)-2.; vec2 j=vec2(a*.34*t,-.55+(1.35-abs(a)*.18)*t-1.7*t*t); jets+=smoothstep(.13,.02,length((p-j)*vec2(1.,.8))); } float a=clamp(ring+jets*(1.-t),0.,1.); if(a<.02) discard; gl_FragColor=vec4(col,a*.5); }', 4);
  const mist = dots(mask.uniforms,700, 'void main(){ float r=length(gl_PointCoord-.5)*2.; float a=pow(max(0.,1.-r),1.6)*(1.-l.x)*l.y; if(a<.004) discard; gl_FragColor=vec4(col,a); }', 4), V = new Float32Array(700 * 3), Ls = new Float32Array(700); G.add(S, C, spl, mist); scene.add(G); G.visible = false; let carry = 0, amount = 1; const tint = new THREE.Vector3(), water = runoff(G,height,mask);
  return {
    group: G, setAmount(k) { amount = k; S.geometry.instanceCount = Math.round(14000 * k); },
    update(dt, env) {
      const r = AIR.rain.value; const was=G.visible;
      G.visible = (r > 0.01 || AIR.wet.value > 0.3) && !o.underground?.();
      if (!G.visible) {
        if(was) { water.reset(); spl.userData.A.fill(9); mist.userData.A.fill(9); carry=0; }
        return;
      }
      const f = scene.fog.color, n = AIR.night.value; S.visible = C.visible = r > 0.01; tint.set(f.r, f.g, f.b); S.material.uniforms.col.value.copy(tint).multiplyScalar(1.35).addScalar(0.02 + 0.03 * (1 - n)); C.position.copy(camera.position); for (const c of C.children) c.material.uniforms.col.value.copy(tint).multiplyScalar(1.12); DROPS.col.value.copy(tint).addScalar(0.012); spl.material.uniforms.col.value.copy(tint).multiplyScalar(1.15).addScalar(0.05); mist.material.uniforms.col.value.copy(tint).multiplyScalar(1.05).addScalar(0.02); const sc = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); spl.material.uniforms.scale.value = mist.material.uniforms.scale.value = sc;
      // Integrate speed so a gust cannot move a windscreen rivulet back up the glass.
      DROPS.travel.value+=dt*(.5+r);
      const eye=camera.position, movers=o.movers();
      mask.update(eye,o.roofs(),o.halls?.() || empty,o.trains?.() || empty,o.hero()?.g);
      if(mask.at(eye.x,-eye.z)>eye.y || o.inside()) C.visible=false;
      water.update(dt,eye,tint,movers);
      const L = S.material.uniforms.lamp.value; let k = 0; for (const h of env.close) if (k < 6) L[k++].set(h.e, h.y, -h.n, h.k * n); for (; k < 6; k++) L[k].w = 0;
      // splashes: thrown down in front of the camera
      { const d = spl.userData; for (let i = 0; i < d.max; i++) if (d.A[i * 3] < 1) d.A[i * 3] += dt / 0.3; carry += r * r * 3600 * amount * Math.min(dt,.05); const fx = -camera.matrixWorld.elements[8], fz = -camera.matrixWorld.elements[10], a0 = Math.atan2(fx, -fz); while (carry > 1) { carry--; const a = a0 + (Math.random() - 0.5) * 2.4, q = 1 + Math.random() ** 1.5 * 24, e = camera.position.x + Math.sin(a) * q, m = -camera.position.z + Math.cos(a) * q, i = d.i = (d.i + 1) % d.max; d.P[i * 3] = e; { const y=mask.at(e,m); if(y> -1000) { d.A[i*3]=9; continue; } d.P[i * 3 + 1] = height(e, m) + 0.05; } d.P[i * 3 + 2] = -m; d.A[i * 3] = 0; d.A[i * 3 + 1] = 0.09 + Math.random() * 0.09; } spl.geometry.attributes.position.needsUpdate = spl.geometry.attributes.life.needsUpdate = true; }
      // spray and bow wash
      { const d = mist.userData; for (let i = 0; i < d.max; i++) { const j = i * 3; if (d.A[j] >= 1) continue; d.A[j] += dt / Ls[i]; V[j + 1] -= 5.5 * dt; const s = Math.exp(-1.6 * dt); V[j] *= s; V[j + 2] *= s; d.P[j] += V[j] * dt; d.P[j + 1] += V[j + 1] * dt; d.P[j + 2] += V[j + 2] * dt; d.A[j + 1] += dt * 1.5; }
        const wet = AIR.wet.value, deep = Math.max(0, AIR.flood.value + 0.05) * 9; if (wet > 0.2) for (const { c, g } of movers) { if (c.out || Math.abs(c.v) < 2.2) continue; const near = g.position.distanceTo(camera.position); if (near > 60) continue; const rate = (Math.abs(c.v) - 1.5) * (2.6 + deep * 5) * wet * amount * (near < 30 ? 1 : 0.5) * (c.two ? 0.5 : 1); let m = rate * dt; while (m > Math.random()) { m--; const s = Math.random() < 0.5 ? -1 : 1, rear = Math.random() < 0.6 ? -1 : 1, fx = Math.sin(c.h), fy = Math.cos(c.h), l = c.L * 0.36 * rear, w = c.W * 0.46 * s, i = d.i = (d.i + 1) % d.max, j = i * 3; d.P[j] = c.e + fx * l + fy * w; d.P[j + 1] = g.position.y + 0.08; d.P[j + 2] = -(c.n + fy * l - fx * w); const out = (0.5 + Math.random() * (0.8 + deep)) * s, v = Math.abs(c.v); V[j] = fx * v * 0.35 + fy * out * v * 0.28; V[j + 2] = -(fy * v * 0.35 - fx * out * v * 0.28); V[j + 1] = (0.6 + Math.random() * 1.2) * (0.5 + v * 0.13 + deep * 0.5); Ls[i] = 0.45 + Math.random() * 0.5; d.A[j] = 0; d.A[j + 1] = 0.28 + Math.random() * 0.3 + deep * 0.15; d.A[j + 2] = 0.17 + deep * 0.08; } }
        mist.geometry.attributes.position.needsUpdate = mist.geometry.attributes.life.needsUpdate = true; }
    },
  };
}
