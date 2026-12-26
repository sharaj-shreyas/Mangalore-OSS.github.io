import{n as e}from"./three.module-B9C9bXoV.js";import{$n as t,Dt as n,Sr as r,aa as i,mr as a,n as o,pi as s,vo as c,yo as l,yr as u}from"./lean-IPUD07VW.js";var d={uT:{value:0},uTime:{value:0}},f={night:{value:0},day:{value:1},dim:{value:0},wet:{value:0},rain:{value:0},flood:{value:-.2},flash:{value:0},pool:{value:0},run:{value:0},screen:{value:0},scr:{value:null},scrOn:{value:0},proj:{value:new u},hazeD:{value:new c(0,1,0)},hazeC:{value:new c},stir:{value:0}},p={map:{value:null},box:{value:new l(0,0,1,1)},on:{value:0}},m={ground:[0,.05,.1],walls:[9,.09,1.1],buildings:[13,.08,.55],trees:[18,.09,.32],street:[26,.07,.28],traffic:[31,.05,.5],far:[20,.026,.15],always:[-99,0,0]},h={wave:{value:new l(0,0,0,0)},cut:{value:new c(0,0,0)}},g=o.on?(()=>{let e=new Uint8Array(16384),r=new Uint8Array(65536),a=20261222;for(let t=0;t<16384;t++)a=Math.imul(a,1664525)+0x3c6ef35f>>>0,e[t]=a>>>24;for(let t=0;t<128;t++)for(let n=0;n<128;n++){let i=t*128+n;r[i*4]=e[i],r[i*4+1]=e[(t+71)%128*128+(n+37)%128],r[i*4+3]=255}let o=new n(r,128,128);return o.wrapS=o.wrapT=i,o.minFilter=o.magFilter=t,o.needsUpdate=!0,{value:o}})():null,_=o.on?`
uniform sampler2D uDice;
float rvH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rvN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f); vec2 d=textureLod(uDice,(i.xy+vec2(37.,71.)*i.z+f.xy+.5)/128.,0.).rg; return mix(d.x,d.y,f.z);}
`:`
float rvH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rvN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(rvH(i),rvH(i+vec3(1,0,0)),f.x),mix(rvH(i+vec3(0,1,0)),rvH(i+vec3(1,1,0)),f.x),f.y),
mix(mix(rvH(i+vec3(0,0,1)),rvH(i+vec3(1,0,1)),f.x),mix(rvH(i+vec3(0,1,1)),rvH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;a.prototype.onBeforeCompile=function(t){if(!t.vertexShader.includes(`#include <clipping_planes_vertex>`))return;let n=this.userData,r=m[n.layer||`always`];if(g&&(t.uniforms.uDice=g),t.uniforms.uT=d.uT,t.uniforms.uTime=d.uTime,t.uniforms.uL={value:new c(...r)},t.vertexShader=`varying vec3 vRW; uniform float uTime;
`+t.vertexShader.replace(`#include <clipping_planes_vertex>`,`#include <clipping_planes_vertex>
    vec4 rw=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      rw=instanceMatrix*rw;
    #endif
    vRW=(modelMatrix*rw).xyz;
    if(uWave.w>0.){ float wd=distance(vRW.xz,uWave.xy)-uWave.z; vRW.y+=uWave.w*exp(-wd*wd/(uWave.z*1.4+26.)); gl_Position=projectionMatrix*viewMatrix*vec4(vRW,1.); }`),t.uniforms.uWave=h.wave,t.uniforms.uCut=h.cut,t.vertexShader=`uniform vec4 uWave;
`+t.vertexShader,n.sway&&(t.vertexShader=t.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
    #ifdef USE_INSTANCING
      vec3 sp=instanceMatrix[3].xyz; float sw=sin(uTime*1.1+sp.x*.35+sp.z*.27)+.5*sin(uTime*2.7+sp.x*1.3+sp.y);
      transformed.xy+=vec2(.018,.012)*sw*(position.y+.5);
    #endif`)),t.fragmentShader=`varying vec3 vRW; uniform float uT; uniform float uTime; uniform vec3 uL;
${_}`+t.fragmentShader.replace(`#include <clipping_planes_fragment>`,o.still?`#include <clipping_planes_fragment>`:`#include <clipping_planes_fragment>
    if(uT<${44 .toFixed(1)}+20.){ float st=uL.x+length(vRW.xz-vec2(-6.,8.))*uL.y+max(vRW.y,0.)*uL.z+rvN(vRW*1.7)*1.1; if(uT<st) discard; }
    ${n.xray?`if(distance(vRW.xz,uCut.xy)>uCut.z) discard;`:`if(uCut.z>0.&&distance(vRW.xz,uCut.xy)<uCut.z) discard;`}`),t.fragmentShader=`uniform vec3 uCut;
`+t.fragmentShader,n.macro&&(t.fragmentShader=t.fragmentShader.replace(`#include <color_fragment>`,`#include <color_fragment>
    { float m=rvN(vRW*vec3(.35,.5,.35))*.6+rvN(vRW*vec3(1.6,.9,1.6)+7.)*.4;
      float streak=rvN(vec3(vRW.x*3.1,vRW.y*.22,vRW.z*3.1));
      diffuseColor.rgb*=mix(1.,.62+.62*m,${n.macro.toFixed(2)}); diffuseColor.rgb*=1.-${(n.streak||0).toFixed(2)}*smoothstep(.45,.85,streak); }`)),n.foliage&&(t.fragmentShader=t.fragmentShader.replace(`#include <normal_fragment_begin>`,`#include <normal_fragment_begin>
 normal=normalize(vNormal); nonPerturbedNormal=normal;`).replace(`#include <opaque_fragment>`,`
      #if NUM_DIR_LIGHTS>0
        float back=pow(max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.),2.5);
        outgoingLight+=diffuseColor.rgb*vec3(1.25,1.2,.45)*directionalLights[0].color*back*.10*rvN(vRW*.9);
      #endif
      #include <opaque_fragment>`)),this.fog!==!1&&(t.uniforms.uHazeD=f.hazeD,t.uniforms.uHazeC=f.hazeC,t.uniforms.uHazeK=f.day,t.fragmentShader=`uniform vec3 uHazeD,uHazeC; uniform float uHazeK;
`+t.fragmentShader.replace(`#include <fog_fragment>`,`
    #ifdef USE_FOG
      { vec3 hv=normalize(vRW-cameraPosition); float hd=vFogDepth, dd=hd*fogDensity; vec3 hf=1.-exp(-(dd*dd*mix(.6,1.,exp(-max(vRW.y-6.,0.)*.03))*vec3(.9,1.,1.16)+hd*.00055*uHazeK*vec3(.7,1.,1.45)));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uHazeC*pow(max(dot(hv,uHazeD),0.),5.),hf); }
    #endif`)),!o.on&&t.fragmentShader.includes(`#include <shadowmap_pars_fragment>`)&&(t.uniforms.uStir=f.stir,t.fragmentShader=`uniform float uStir;
`+t.fragmentShader.replace(`#include <shadowmap_pars_fragment>`,e.shadowmap_pars_fragment.replaceAll(`interleavedGradientNoise( gl_FragCoord.xy )`,`interleavedGradientNoise( gl_FragCoord.xy + uStir )`))),!o.on&&!this.normalMap&&!this.bumpMap&&(n.litglass||n.macro)){let e=n.litglass?[1.1,.011,9,.5]:this.metalness>.3?[16,.0011,5,.42]:this.roughness<.3?[1.6,.006,6,.6]:[26,9e-4,4,.3];t.fragmentShader=t.fragmentShader.replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
      float nearK=1.-smoothstep(${n.litglass?`40.,90.`:`9.,26.`},length(vViewPosition)); if(nearK>0.) roughnessFactor*=1.+${e[3].toFixed(2)}*nearK*(rvN(vRW*${e[2].toFixed(1)}+3.)*2.-1.);`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
      if(nearK>0.){ float bh=rvN(vRW*${e[0].toFixed(1)})*${e[1].toFixed(4)}*nearK; vec3 bx=dFdx(-vViewPosition), by=dFdy(-vViewPosition), r1=cross(by,normal), r2=cross(normal,bx); float bd=dot(bx,r1); vec3 bg=sign(bd)*(dFdx(bh)*r1+dFdy(bh)*r2); normal=normalize(max(abs(bd),1e-9)*normal-bg); }`)}t.uniforms.uWet=f.wet,t.uniforms.uNight=f.night,t.fragmentShader=`uniform float uWet; uniform float uNight;
`+t.fragmentShader,n.key!==`ground`&&(n.layer||`always`)!==`always`&&(t.fragmentShader=t.fragmentShader.replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
    if(uWet>.01){ vec3 wN=normalize(cross(dFdx(vRW),dFdy(vRW))); float wu=uWet*${n.foliage?`(.4+.6*smoothstep(.1,.8,abs(wN.y)))`:`(.4+.6*smoothstep(.1,.8,wN.y))*smoothstep(-.6,-.2,wN.y)`}; /* the underside of a roof stays dry */ diffuseColor.rgb*=1.-${n.foliage?`.38`:`.42`}*wu; roughnessFactor=mix(roughnessFactor,roughnessFactor*${n.foliage?`.62`:`.4`}+.04,wu); }`)),(t.fragmentShader.includes(`RE_Direct`)||t.fragmentShader.includes(`#include <lights_physical_pars_fragment>`))&&(t.uniforms.uLm=p.map,t.uniforms.uLmB=p.box,t.uniforms.uLmOn=p.on,t.fragmentShader=`uniform sampler2D uLm; uniform vec4 uLmB; uniform float uLmOn;
`+t.fragmentShader.replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
    if(uLmOn>.01){ vec3 wn=transformDirectionByInverseViewMatrix(normal,viewMatrix); vec2 lp=(vRW.xz+wn.xz*.9-uLmB.xy)*uLmB.zw; if(lp.x>0.&&lp.y>.002&&lp.x<1.&&lp.y<.998){ lp.y*=.5; vec4 le=texture2D(uLm,lp); vec3 ld=texture2D(uLm,lp+vec2(0.,.5)).xyz; float up=vRW.y-le.a;
      ${n.foliage?`float ls=.15;`:`float ls=max(dot(wn,ld),0.)+.3*(1.-length(ld))+.05;`} ${n.indoor===`back`?`if(!gl_FrontFacing) ls*=.16;`:n.indoor?`ls*=.16;`:``} reflectedLight.directDiffuse+=le.rgb*uLmOn*ls*(1.-.93*smoothstep(6.,12.,up))*BRDF_Lambert(material.diffuseContribution); } }`)),n.litglass&&(t.fragmentShader=t.fragmentShader.replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
    if(uNight>.02){ vec3 gn=transformDirectionByInverseViewMatrix(nonPerturbedNormal,viewMatrix); float ga=floor(atan(gn.z,gn.x)/.2618+.5)*.2618; vec2 gp=vec2(dot(vRW.xz,vec2(-sin(ga),cos(ga))),dot(vRW.xz,vec2(cos(ga),sin(ga)))); /* rooms are counted along the wall, so a lit one ends at an upright line */ vec3 c0=vec3(floor(gp.x/2.3),floor(vRW.y/3.1),floor(gp.y/9.)); float hs=rvH(c0+3.7), on=vRW.y<4.3?1.:step(.62,hs)*(.35+.65*rvH(c0+1.3))*(.55+.45*fract(vRW.y/3.1)); totalEmissiveRadiance+=uNight*on*mix(vec3(1.,.66,.34),vec3(.72,.88,1.),step(.6,rvH(c0+9.1)))*(vRW.y<4.3?.95:.5)*(.7+.3*rvN(vRW*1.7)); }`)),n.patch&&n.patch(t)},a.prototype.customProgramCacheKey=function(){let e=this.userData||{};return[e.macro||0,e.streak||0,!!e.foliage,!!e.sway,!!e.litglass,e.indoor||``,!!e.xray,e.mesh||0,(e.layer||`always`)===`always`,e.key||``,this.fog===!1,!o.on&&!this.normalMap&&!this.bumpMap&&(this.metalness>.3?`m`:this.roughness<.3?`g`:`p`)].join()};var v={};function y(e,t,{cast:n=!0,receive:i=!0,alpha:a=!1}={}){for(let n of[e.material].flat())n.userData.layer=t;return e.castShadow=n,e.receiveShadow=i,e.customDepthMaterial=function(e,t,n){let i=e+!!t+!!n;return v[i]||(v[i]=new r({depthPacking:s,side:2}),v[i].userData={layer:e,sway:n}),v[i]}(t,a,[e.material].flat()[0].userData.sway),e}export{y as a,d as i,p as n,m as r,f as t};