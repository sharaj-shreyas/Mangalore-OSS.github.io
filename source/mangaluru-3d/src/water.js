// The ground material and the water on it, the same for every place.
// Rain wets the ground, collects in low spots, runs down slopes and along the kerbs, and leaves mud behind.
// Everything follows numbers taken from the ground mesh itself, so water goes where the ground would really send it.
import { settle, LEAN } from './lean.js';
import * as THREE from 'three';
import { AIR } from './reveal.js';

const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = LEAN.on ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/**
 * Adds what the water needs to a grid mesh of W x D points, `st` metres apart (rows run from north to south).
 * about(e, n) -> {s, r, heading, edge, tone, joint, line}: metres along and right of the nearest road, its compass heading,
 * metres left to its edge (negative outside), concrete tone 0..1, slab joints 0..1, painted edge line 0..1.
 */
export function* waterFieldSteps(g, W, D, st, about) {
  const P = g.attributes.position.array, N = W * D, run = new Float32Array(N * 2), flo = new Float32Array(N * 3), tan = new Float32Array(N * 4), edg = new Float32Array(N * 2), H = (i, j) => P[(clamp(j, 0, D - 1) * W + clamp(i, 0, W - 1)) * 3 + 1];
  const a = Math.max(1, Math.round(1.5 / st)), b = Math.max(2, Math.round(5 / st)), ring = Array.from({ length: 12 }, (_, k) => [Math.round(Math.cos(k * 0.5236) * b), Math.round(Math.sin(k * 0.5236) * b)]);
  for (let j = 0; j < D; j++) { if (j % 30 === 29) yield null; for (let i = 0; i < W; i++) {
    const v = j * W + i, h = P[v * 3 + 1], q = about(P[v * 3], -P[v * 3 + 2]), x = Math.sin(q.heading), y = Math.cos(q.heading); let de = (H(i + a, j) - H(i - a, j)) / (2 * a * st), dn = (H(i, j - a) - H(i, j + a)) / (2 * a * st); const m = Math.hypot(de, dn); if (m > 0.35) de = dn = 0; else if (m > 0.13) { de *= 0.13 / m; dn *= 0.13 / m; }
    let lo = 0, c = 0; for (const [u, w] of ring) { const d = H(i + u, j + w) - h; if (Math.abs(d) < 0.7) { lo += d; c++; } } // hollow if the ground around it is higher
    run.set([q.s, q.r], v * 2); flo.set([-(de * x + dn * y), -(de * y - dn * x), c > 5 ? clamp(lo / c, -0.12, 0.12) : 0], v * 3); tan.set([x, y, q.tone, q.joint], v * 4); edg.set([clamp(q.edge, -20, 20), q.line], v * 2);
  } }
  g.setAttribute('run', new THREE.BufferAttribute(run, 2)); g.setAttribute('flo', new THREE.BufferAttribute(flo, 3)); g.setAttribute('way', new THREE.BufferAttribute(tan, 4)); g.setAttribute('edg', new THREE.BufferAttribute(edg, 2)); return g;
}
/** All of it at once. */
export function waterField(...a) { let r; for (const c = waterFieldSteps(...a); !(r = c.next()).done;) ; return r.value; }

const TOP = `uniform float uRain,uFlood,uPool,uRun,uScrOn; uniform sampler2D tScr; uniform mat4 uProj; uniform vec4 uArea; uniform vec4 uZeb[4]; varying vec2 vRun; varying vec3 vFlo; varying vec4 vTan; varying vec2 vEdg; float gWater=0.,gFilm=0.;
  float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n2(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); ${LEAN.on ? 'return textureLod(uDice,(i+f+.5)/128.,0.).r;' : ''} return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  // Drops landing in water. Each throws out two or three rings that travel, fade and cross those of its neighbours.
  vec2 drops(vec2 p,float t,float rate){ vec2 b=floor(p-.5), o=vec2(0.); for(int k=0;k<4;k++){ vec2 i=b+vec2(k&1,k>>1); float h=h2(i),T=t*(.85+.6*h)+h*19.,n=floor(T),a=T-n; if(h2(i+n*3.7+.5)>rate) continue; vec2 c=i+.18+.64*vec2(h2(i+n*1.3+4.1),h2(i+n*2.1+8.7)),d=p-c; float r=length(d),x=(r-a*.95)/.05,g=exp(-x*x*.11)*(1.-a)*(1.-a)*smoothstep(0.,.05,r)*(.5+.8*h2(i+n)); o+=d/(r+1e-3)*sin(x*1.55)*g; } return o; }
  // Air bubbles that ride on puddles in heavy rain, then burst. xy = slope of the dome, z = bright rim.
  vec3 bubbles(vec2 p,float t,float rate){ vec2 i=floor(p); float h=h2(i+3.3),T=t*(.35+.4*h)+h*11.,n=floor(T),a=T-n; if(h2(i+n*5.1)>rate) return vec3(0.); vec2 d=fract(p)-.3-.4*vec2(h2(i+n*1.9),h2(i+n*2.7)); float R=(.05+.1*h2(i+n*.7))*smoothstep(0.,.08,a)*step(a,.92),r=length(d); if(r>R) return vec3(0.); float k=r/max(R,1e-3); return vec3(d/max(r,1e-3)*k*1.3,smoothstep(.72,.95,k)); }
  // follow the mirrored ray through the last frame until it meets something
  vec4 mirror(vec3 P,vec3 R,float blur){ float t=.18, dt=.22, j=.86+.28*rvH(vec3(gl_FragCoord.xy,fract(uTime)*37.)); vec2 uv=vec2(0.); bool hit=false; float t0=0.;
    for(int i=0;i<22;i++){ t0=t; t+=dt*j; dt*=1.32; vec3 Q=P+R*t; if(Q.z>-.1) break; vec4 c=uProj*vec4(Q,1.); uv=c.xy/c.w*.5+.5; if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.) break; float z=textureLod(tScr,uv,0.).a, d=-Q.z-z; if(d>0.&&(d<dt*1.5+.5||z>5.)&&z<5000.){ hit=true; break; } }
    if(!hit){ vec4 c=uProj*vec4(R,0.); if(c.w<=0.) return vec4(0.); uv=c.xy/c.w*.5+.5; float ey=smoothstep(0.,.12,uv.y)*smoothstep(0.,.12,1.-uv.y); uv.x=clamp(uv.x,.02,.98); /* past the left and right edge: the edge itself, blurred. Fading to the sky there left bright strips on the road */ return vec4(textureLod(tScr,uv,3.).rgb,ey); } float a=t0,b=t; for(int i=0;i<5;i++){ float m=(a+b)*.5; vec3 Q=P+R*m; vec4 c=uProj*vec4(Q,1.); uv=c.xy/c.w*.5+.5; if(-Q.z>textureLod(tScr,uv,0.).a) b=m; else a=m; }
    float l=clamp(blur*log2(2.+b*2.),0.,5.), sm=blur*.03*min(b,8.)/8.; vec3 col=textureLod(tScr,uv,l).rgb*.3+(textureLod(tScr,uv+vec2(0.,sm),l+.6).rgb+textureLod(tScr,uv-vec2(0.,sm),l+.6).rgb)*.22+(textureLod(tScr,uv+vec2(0.,sm*2.2),l+1.2).rgb+textureLod(tScr,uv-vec2(0.,sm*2.2),l+1.2).rgb)*.13; float ey=smoothstep(0.,.09,uv.y)*smoothstep(0.,.09,1.-uv.y); return vec4(col,ey); }
  vec3 gN; vec3 two(sampler2D t,vec2 p){ ${LEAN.on ? 'return texture2D(t,p).rgb;' : ''} return mix(texture2D(t,p).rgb,texture2D(t,mat2(.8,.6,-.6,.8)*p*.37+.31).rgb,.4); }`;

const DRY = `
  vec2 w=vec2(vRW.x,-vRW.z), wm=w; vec3 fn=normalize(cross(dFdx(vRW),dFdy(vRW))); if(abs(fn.y)<.62) w=vec2(vRW.x-vRW.z,vRW.y); vec2 wob=vec2(rvN(vRW*1.3)-.5,rvN(vRW.zyx*1.3+9.)-.5)*.5+vec2(rvN(vRW*5.)-.5,rvN(vRW.zyx*5.+3.)-.5)*.18;
  vec3 sp=texture2D(tSplat,(wm+wob*.8-uArea.xy)/uArea.zw).rgb; vec4 dc=texture2D(tDecal,(wm-uArea.xy)/uArea.zw); float cob=smoothstep(.62,.9,min(sp.r,sp.b)); sp.rb*=1.-cob; sp.g=max(sp.g,cob);
  float along=length(vRW.xz-vec2(-6.,8.)), pave=max(step(900.,uT),smoothstep(0.,1.6,uT-(4.5+along*.085+rvN(vRW*.8)*1.4))); // from 900 on the film of the start is over (src/reveal.js): then the paving lies everywhere, also in a place more than 11.7 km out, where the wave would never arrive
  vec3 cs=two(cA,w/4.), as=two(aA,w/3.), ss=two(sA,w/3.), vs=two(vA,w/3.);
  vec4 wt=vec4(sp.r,sp.g,sp.b,1.-min(1.,sp.r+sp.g+sp.b)); wt.xy*=pave; wt.z=max(wt.z,(1.-pave)*(sp.r+sp.g)); wt.w*=mix(.25,1.,pave); wt.z+=1.-min(1.,dot(wt,vec4(1)));
  wt*=vec4(.6+cs.r,.8+as.r,.6+ss.r*1.4,.5+vs.g*1.6); wt=pow(wt+1e-4,vec4(2.2)); wt/=dot(wt,vec4(1));
  float gy=clamp((.5-vTan.z)*2.,0.,1.); cs*=mix(vec3(.62,.62,.65),vec3(1.),max(gy,clamp((vTan.z-.6)/.4,0.,1.))); cs=mix(cs,dot(cs,vec3(.3,.5,.2))*vec3(.615,.625,.63)*(.82+.36*rvN(vRW*.6+2.)),gy); vec3 alb=cs*wt.x+as*wt.y+ss*wt.z+vs*wt.w; alb=mix(alb,texture2D(kA,w/2.).rgb,cob*pave); float dirt=rvN(vRW*.45)*.6+rvN(vRW*1.9)*.4;
  alb*=.8+.36*dirt; alb=mix(alb,alb*vec3(1.1,.93,.8),smoothstep(.55,.9,rvN(vRW*.22+4.))*.5);
  // slab joints and worn edge lines, drawn from metres so they stay sharp
  // Old town concrete (tone below .5): two long joints about 4 m from the centre line, a cut right across every 5 m, both filled with tar that has worn out in places
  alb*=1.-.33*pave*smoothstep(1.,1.6,vTan.w);
  if(vTan.w>1.5){ vec2 q=vRun, fw=fwidth(q)+1e-4; float ok=step(max(fw.x,fw.y),.8)*step(.05,vEdg.x)*pave, wv=(n2(q*vec2(.8,1.1))-.5)*.09, side_=step(-1.5,q.y)+step(1.8,q.y)+step(5.1,q.y), a=min(min(abs(q.y+1.5+wv),abs(q.y-1.8+wv)),abs(q.y-5.1+wv)), c=abs(mod(q.x+wv+side_*.9,5.)-2.5); float w0=.013+.012*n2(q*3.), j=max(smoothstep(w0+fw.y,w0*.5,a),smoothstep(w0+fw.x,w0*.5,c)); float gone=smoothstep(.2,.42,n2(q*vec2(1.3,1.7))*.7+n2(q*6.)*.3), chip=smoothstep(.11,.03,min(a,c))*step(.72,n2(q*vec2(5.,5.))); alb*=1.-(.4*j*gone+.16*chip)*min(1.,2.*vTan.w-3.)*ok*min(1.,.06/max(fw.x,fw.y)); alb*=1.+.07*(h2(vec2(floor((q.x+side_*.9-2.5)/5.),side_))-.5)*ok; }
  else if(vTan.w>.05||vEdg.y>.05){ vec2 q=vRun, fw=fwidth(q)+1e-4; float ok=step(max(fw.x,fw.y),.5)*step(.1,vEdg.x)*pave, wv=(n2(q*vec2(1.7,2.3))-.5)*.05; float a1=abs(q.y+wv), a2=abs(abs(q.y)-3.6+wv), c=abs(mod(q.x+wv+floor(q.y/3.6)*1.7,4.5)-2.25); float j=max(smoothstep(.025+fw.y,.012,min(a1,a2+step(vEdg.x,.8))),smoothstep(.025+fw.x,.012,c)); alb*=1.-.55*j*vTan.w*ok*min(1.,.05/max(fw.x,fw.y));
    float ln=smoothstep(.07+fw.y,.055,abs(vEdg.x-.32+wv*.4))*step(.3,n2(q*vec2(1.4,9.))*.6+n2(q*7.)*.55); alb=mix(alb,vec3(.74,.73,.69),ln*vEdg.y*.85*pave*step(max(fw.x,fw.y),.8)); }
  { vec2 q=vRun, fw=fwidth(q)+1e-4; if(max(fw.x,fw.y)<.8) for(int i=0;i<4;i++){ vec4 z=uZeb[i]; if(z.y<z.x||q.x<z.x||q.x>z.y||q.y<z.z||q.y>z.w) continue; float x=fract((q.y-z.z)/1.05), b=smoothstep(0.,fw.y+.02,x)*smoothstep(.54+fw.y+.02,.54,x), worn=smoothstep(.18,.5,n2(q*vec2(2.3,5.))*.55+n2(q*17.)*.5); alb=mix(alb,vec3(.8,.78,.72),b*worn*.88*pave); } }
  alb=mix(alb,dc.rgb,dc.a*pave); diffuseColor.rgb*=alb;
  ${LEAN.on ? 'vec3 nx=mix(texture2D(cN,w/4.).rgb,texture2D(sN,w/3.).rgb,wt.z+wt.w)*2.-1.;' : 'vec3 nx=(texture2D(cN,w/4.).rgb*wt.x+texture2D(aN,w/3.).rgb*wt.y+texture2D(sN,w/3.).rgb*(wt.z+wt.w))*2.-1.; nx=mix(nx,texture2D(kN,w/2.).rgb*2.-1.,cob);'} gN=vec3(nx.x,0.,-nx.y);`;

const WET = `
  if(uWet>.01){
    vec2 T=normalize(vTan.xy+1e-5), R=vec2(T.y,-T.x), P=vRun; float sl=length(vFlo.xy), far_=length(vViewPosition), t=uTime, hard=clamp(wt.x+wt.y,0.,1.), flat_=1.-smoothstep(.028,.07,sl), kerb=smoothstep(2.6,.15,vEdg.x)*step(-.6,vEdg.x), near_=smoothstep(20.,5.,far_);
    vec2 dir=vFlo.xy/max(sl,1e-4);
    // soaked first where it is low and worn, dry again in patches
    float blot=n2(w*.7)*.6+n2(w*3.1+6.)*.4, damp=smoothstep(blot*.55,blot*.55+.4,uWet);
    // standing water: hollows of the ground first, then small dips in the surface, then along the kerb
    float dip=n2(w*.33+3.)*.55+n2(w*1.25+8.)*.33+n2(w*4.7)*.12, need=.84-uPool*.31-clamp(vFlo.z,-.05,.1)*2.6-kerb*.1*uPool, pud=smoothstep(need,need+.045,dip)*mix(.12,1.,flat_)*smoothstep(0.,.22,uPool)*mix(.75,1.,hard);
    float dep=uFlood+clamp(vFlo.z,-.1,.1)*.8+kerb*.02-(n2(w*.6+5.)-.5)*.05, fl=smoothstep(0.,.03,dep)*flat_*pave*step(-9.,vEdg.x);
    // How fast it moves: about 1 m/s down the climb, a slow creep on the flat. Two copies take turns so the pattern never stretches.
    float speed=mix(.05,1.25,smoothstep(.004,.075,sl))*(.3+.7*max(uRun,uRain*.8)); vec2 adv=dir*speed; float c0=fract(t*.55),c1=fract(t*.55+.5),k=abs(1.-2.*c0); vec2 A=P-adv*(c0-.5)/.55+floor(t*.55)*vec2(3.7,1.9), B=P-adv*(c1-.5)/.55+floor(t*.55+.5)*vec2(3.7,1.9)+7.3;
    // On the flat the surface folds slowly around itself
    vec2 warp=vec2(n2(P*.9+t*.05),n2(P*.9+11.-t*.043))-.5, warp2=vec2(n2(P*2.3+warp*2.+t*.09),n2(P*2.3-warp*2.+5.-t*.08))-.5; vec2 F=(warp*1.1+warp2*.4)*flat_;
    vec2 st0=vec2(.42,2.3), st1=vec2(1.3,5.2); float sA=n2((A+F)*st0)*.6+n2((A+F)*st1+3.)*.4, sB=n2((B+F)*st0)*.6+n2((B+F)*st1+3.)*.4, str=mix(sA,sB,k);
    // threads that join into a sheet as the rain gets harder, thickest by the kerb
    float th=.74-uRun*.42-kerb*.34, sheet=smoothstep(th,th+.2,str)*smoothstep(.012,.035,sl)*smoothstep(-1.2,.2,vEdg.x)*smoothstep(.03,.35,uRun)*pave;
    // roll waves: thin water on a slope pulses downhill in low ragged steps
    float ph=dot(P,dir)*1.55+n2(P*vec2(.5,1.05))*2.7+n2(P*vec2(1.6,2.9))*.8, f0=fract(ph-t*speed*1.9), front=exp(-f0*5.)-.35*exp(-(1.-f0)*16.), rollA=smoothstep(.02,.055,sl)*sheet*smoothstep(.3,.9,uRun); float ph2_=dot(P,dir)*4.3+n2(P*vec2(1.7,3.1)+4.)*2.2, f1=fract(ph2_-t*speed*4.4); front+=(exp(-f1*4.)-.4)*.4;
    gWater=clamp(max(max(pud,fl),sheet*mix(.55,.95,uRun)),0.,1.);
    float lane=abs(abs(vRun.y)-1.9), tyre=smoothstep(.34,.08,abs(lane-.75))*hard*(.6+.4*n2(vRun*vec2(.2,1.))); gFilm=damp*mix(.4,1.,hard)*(1.-.35*tyre)*(.5+.5*smoothstep(0.,.35,uRain));
    // mud: carried by running water, dropped as a brown rim round puddles and along the edges once the rain stops
    float settle=smoothstep(.5,.05,uRain), soil=clamp(wt.z*1.4+smoothstep(1.6,-1.2,vEdg.x)*.55,0.,1.), rim=smoothstep(need-.15,need-.02,dip)*(1.-smoothstep(need,need+.04,dip))*smoothstep(.1,.5,uPool);
    float silt=smoothstep(.5,.72,n2(P*vec2(.35,2.8)+warp)*.65+n2(P*vec2(1.1,7.))*.35); float gMud=max(fl*smoothstep(0.,.085,dep)*.85,sheet*(.05+.3*kerb*uRun)); gMud=max(gMud,pud*(.1+.5*soil*(.4+.6*settle))); gMud=max(gMud,rim*settle*(.28+.5*soil)*flat_); gMud=max(gMud,silt*settle*damp*(.1+.55*max(kerb,soil*.8))*(1.-pud)); gMud=max(gMud,damp*wt.z*(.09+.16*settle)); /* rain washes the road, the mud shows when it stops */
    vec3 mud=vec3(.2,.128,.078)*(.75+.5*n2(w*.9+warp*2.))*(.85+.25*n2(w*9.));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15)))*vec3(.97,1.,1.04),.5*damp*hard*(1.-.6*settle*soil)); diffuseColor.rgb*=mix(1.,mix(.45,.4,wt.z),damp); diffuseColor.rgb=mix(diffuseColor.rgb,mud,clamp(gMud,0.,.92)); 
    // fine drifting lines of dust, leaf bits and foam that show how still water turns
    float lineA=abs(n2((P+F*2.6)*vec2(1.6,2.6)+t*.02)-.5), foam=smoothstep(.028,.0,lineA)*max(pud,fl)*mix(.18,.5,smoothstep(.5,.95,uRain))+smoothstep(.62,.9,front)*rollA*.5; diffuseColor.rgb+=vec3(.17,.155,.13)*foam*near_;
    // slope of the water surface
    float e_=.035; vec2 G=vec2(n2((mix(A,B,step(.5,k))+F+vec2(e_,0.))*vec2(3.1,6.4)),n2((mix(A,B,step(.5,k))+F+vec2(0.,e_))*vec2(3.1,6.4)))-n2((mix(A,B,step(.5,k))+F)*vec2(3.1,6.4)); vec2 sR=G*mix(1.1,3.4,smoothstep(.01,.06,sl))*(.35+.65*uRun)-dir*front*.2*rollA; vec2 sW=T*sR.x+R*sR.y;
    float hit=clamp(uRain*1.15,0.,1.); vec2 rp=vec2(0.); vec3 bub=vec3(0.); if(near_>.01){ vec2 dw=w-(T*adv.x+R*adv.y)*0.; rp=(drops(dw*4.6,t*1.25,hit*.95+uPool*.02*step(uRain,.05))+drops(dw*8.3+5.3,t*1.6,hit)*.75+drops(dw*13.7+9.1,t*2.1,hit)*.5)*near_; bub=bubbles((w-(T*adv.x+R*adv.y)*0.)*8.,t,uRain*uRain*.55)*smoothstep(12.,4.,far_)*max(pud,fl); }
    // each hit also throws up a pinhead of white that is gone in a blink; far away they merge into haze
    vec2 pc=w*46.; float tick=floor(t*18.), pop=step(.99-.035*uRain,h2(floor(pc)+tick*7.13))*smoothstep(.5,.1,length(fract(pc)-.5))*smoothstep(9.,2.,far_); diffuseColor.rgb+=(pop*.16+.022*smoothstep(4.,26.,far_))*uRain*smoothstep(.1,.7,uRain)+bub.z*.16;
    float fade=.12+.88*exp(-far_*.07); vec2 chop=(vec2(n2(w*19.+t*9.),n2(w*19.+7.-t*9.))-.5)*.1*uRain; vec2 S=rp*.42+sW+chop+bub.xy*.6; gN=mix(gN*mix(1.,.38,gFilm),vec3(S.x,0.,-S.y)*fade,gWater); gN+=vec3(rp.x,0.,-rp.y)*.1*fade*gFilm*(1.-gWater); }`;

/** zebras: up to four [from, to, left, right] in the road's running metres.
    S: painted surfaces. area: {e0, e1, n0, n1} covered by the two pictures. splat: red concrete, green asphalt, blue soil, red + blue cobble, black verge. */
export function groundMaterial(S, area, splat, decal, zebras = []) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92 }), own = { tSplat: tex(splat), tDecal: tex(decal, true) }; settle(own.tSplat, own.tDecal); m.userData.key = 'ground'; m.addEventListener('dispose', () => { own.tSplat.dispose(); own.tDecal.dispose(); });
  m.userData.patch = (sh) => {
    const U = { ...own, cA: S.concrete.map, cN: S.concrete.normalMap, aA: S.asphalt.map, aN: S.asphalt.normalMap, sA: S.soil.map, sN: S.soil.normalMap, vA: S.verge.map, kA: S.cobble.map, kN: S.cobble.normalMap }; for (const n in U) sh.uniforms[n] = { value: U[n] };
    Object.assign(sh.uniforms, { uArea: { value: new THREE.Vector4(area.e0, area.n0, area.e1 - area.e0, area.n1 - area.n0) }, uRain: AIR.rain, uFlood: AIR.flood, uPool: AIR.pool, uRun: AIR.run, tScr: AIR.scr, uScrOn: AIR.scrOn, uProj: AIR.proj, uZeb: { value: Array.from({ length: 4 }, (_, i) => new THREE.Vector4(...(zebras[i] || [1, 0, 0, 0]))) } });
    sh.vertexShader = 'attribute vec2 run; attribute vec3 flo; attribute vec4 way; attribute vec2 edg; varying vec2 vRun; varying vec3 vFlo; varying vec4 vTan; varying vec2 vEdg;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRun=run; vFlo=flo; vTan=way; vEdg=edg;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform sampler2D ${Object.keys(U).join(',')};\n${TOP}\nvoid main() {`).replace('#include <map_fragment>', DRY + WET)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,.15+.12*wt.z,gFilm),.05+.05*uRain,gWater);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directSpecular*=1.-.97*smoothstep(.02,.2,uRain); // no sun glare under a closed sky\n')
      .replace('#include <opaque_fragment>', `if(uWet>.03&&uScrOn>.5){ vec3 Vv=normalize(vViewPosition), Rv=reflect(-Vv,normal); vec4 s=mirror(-vViewPosition,Rv,mix(1.9,.35+.9*uRain,gWater)); float F=.02+.98*pow(1.-clamp(dot(normal,Vv),0.,1.),5.); outgoingLight=mix(outgoingLight,max(vec3(0.),outgoingLight-reflectedLight.indirectSpecular)+s.rgb*F*mix(.8*gFilm,1.,gWater),s.a*max(gWater,gFilm)); }\n #include <opaque_fragment>`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(gN,0.)).xyz*.9);');
  }; return m;
}
