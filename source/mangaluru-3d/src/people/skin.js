// The one material everybody shares: skin, cloth, hair and eyes from one sheet, dyed by two colours per vertex.
import { LEAN } from '../lean.js';
import * as THREE from 'three';
import { sheet } from './paint.js';
import { AIR } from '../reveal.js';
let SIZE = 2048 * LEAN.part; const made = {};
/** Call before the first person is made. 1024 for phones, 2048 otherwise. */
export const setSheet = (n) => { SIZE = n; };
const DYE_V = (skin) => `attribute vec4 ca; attribute vec4 cb; varying vec4 vCa; varying vec3 vCb; ${skin ? BONES : ''}\n`;
// Crowd figures read their bones from a small texture: one row per person, three texels per bone.  The bone after the last holds the umbrella.
const BONES = `attribute vec4 joints; attribute vec4 weights; attribute float who; uniform highp sampler2D uBones;
mat4 bone(float i){ int y=int(who+.5), x=int(i+.5)*3; vec4 a=texelFetch(uBones,ivec2(x,y),0),b=texelFetch(uBones,ivec2(x+1,y),0),c=texelFetch(uBones,ivec2(x+2,y),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }
mat4 boneMix(){ return bone(joints.x)*weights.x+bone(joints.y)*weights.y+bone(joints.z)*weights.z+bone(joints.w)*weights.w; }`;
const FILM = !!globalThis.__film; // films (films/three-ways) work out light from all sides one direction at a time, so what passes through skin adds up: less of it, and skin a little paler in its own colour
export const NB = 32; // bones per person, see pose.js
const skinning = (sh, U, normal) => { sh.uniforms.uBones = U; sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', normal ? '#include <beginnormal_vertex>\n mat4 bm=boneMix(); objectNormal=mat3(bm)*objectNormal;' : '#include <beginnormal_vertex>').replace('#include <begin_vertex>', `#include <begin_vertex>\n ${normal ? '' : 'mat4 bm=boneMix();'} transformed=(bm*vec4(transformed,1.)).xyz;
    if(cb.a < .999){
      float weight = (cb.a * 255. - 127.) / 126.;
      vec4 lag = texelFetch(uBones, ivec2(textureSize(uBones, 0).x - 1, int(who+.5)), 0);
      transformed.xz += max(weight,0.) * lag.xy + max(-weight,0.) * lag.zw;
    }`); };
const boneCode = () => BONES;
const patch = (U) => (sh) => {
  sh.vertexShader = DYE_V(false) + (U ? boneCode() : '') + '\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vCa=vec4(pow(ca.rgb,vec3(2.2)),ca.a*5.1); vCb=pow(cb.rgb,vec3(2.2)); if(vCa.a<.5){ vCa.rgb=mix(vec3(dot(vCa.rgb,vec3(.3,.59,.11))),vCa.rgb,.8)*.83+.004; vCb=mix(vec3(dot(vCb,vec3(.3,.59,.11))),vCb,.84)*.83+.004; }'); if (U) skinning(sh, U, true);
  sh.fragmentShader = 'varying vec4 vCa; varying vec3 vCb;\n' + sh.fragmentShader.replace('#include <map_fragment>', `vec4 pc=texture2D(map,vMapUv), pm=texture2D(roughnessMap,vRoughnessMapUv); float kind=floor(vCa.a+.5); vec3 dye=mix(mix(vCa.rgb,vCb,pm.r),vec3(1.),pm.b); diffuseColor.rgb=pc.rgb*dye;${FILM ? ' if(kind>.5&&kind<1.5) diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.35,.5,.15))),diffuseColor.rgb,.74)*1.12;' : ''}`)
    .replace('#include <roughnessmap_fragment>', `float roughnessFactor=pm.g; if(kind>.5&&kind<1.5) roughnessFactor*=.92; if(kind>2.5&&kind<3.5) roughnessFactor=min(roughnessFactor,.3); if(kind>3.5) roughnessFactor*=.45;`)
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
 if(kind<.5){ material.specularF90=.3; } else if(kind<1.5){ material.specularColorBlended*=.8; material.specularF90=.55; } else if(kind<2.5){ material.specularColorBlended*=.75; material.specularF90=.16; } else if(kind<3.5){ material.specularF90=.35; }`)
    // light passes a little way through skin: the shadow edge turns warm, and grazing light on cloth and hair softens
    .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS>0
      if(kind>.5&&kind<1.5){ float sN=dot(normal,directionalLights[0].direction); float w=smoothstep(-.45,.15,sN)*(1.-smoothstep(.0,.5,sN)); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*${FILM ? 'vec3(.012,.007,.005)' : 'vec3(.062,.024,.015)'}*w; }
      else if(kind>1.5&&kind<2.5){ vec3 vp=-vViewPosition; vec3 T=normalize(dFdx(vp)*dFdy(vMapUv.x)-dFdy(vp)*dFdx(vMapUv.x)+normal*.12*(pc.r-.5)); vec3 Hh=normalize(directionalLights[0].direction+normalize(vViewPosition)); float th=dot(T,Hh), sn=sqrt(max(0.,1.-th*th)); float lit=smoothstep(-.1,.5,dot(normal,directionalLights[0].direction)); reflectedLight.directSpecular+=directionalLights[0].color*(diffuseColor.rgb*1.1+.012)*(pow(sn,60.)*.55+pow(sn,14.)*.18)*lit*pc.r*smoothstep(.05,.5,dot(normal,normalize(vViewPosition))); }
      #endif
      if(kind>.5&&kind<1.5) ${FILM ? '' : 'reflectedLight.indirectDiffuse*=vec3(1.05,1.0,.97);'}`);
};
// The light inside a bus or an auto at night, for the people in it: the same sums as for the vehicle's own inside (lampShader in vehicle/lights.js).
const cabLight = (box) => (sh) => { const [f, c, , a, , w, t] = box.map((v) => (+v).toFixed(3)); sh.uniforms.uCabN = AIR.night; sh.uniforms.uCabD = AIR.day; sh.vertexShader = 'varying vec3 vCP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCP=position;'); sh.fragmentShader = 'varying vec3 vCP; uniform float uCabN,uCabD;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n if(vCP.y>${f}) totalEmissiveRadiance+=diffuseColor.rgb*uCabD*${(0.42 * box[5]).toFixed(3)}*(.55+.45*smoothstep(${f},${c},vCP.y));\n if(uCabN>.01&&vCP.y>${f}) totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.86,.96,1.),vec3(1.,.8,.55),${t})*uCabN*${w}*(.4+.6*clamp((vCP.y-${f})/(${c}-${f}),0.,1.))*(.75+.25*cos((vCP.z-${a})*3.7))*(.72+.28*normalize(vNormal).y)*1.5;`); };
export function material({ bones = null, cab = null, box } = {}) {
  const k = bones ? bones : cab || 'still'; const hit = [...Object.values(made)].find((m) => m.userData.of === k && m.userData.size === SIZE); if (hit) return hit; const T = sheet(SIZE);
  const m = new THREE.MeshStandardMaterial({ map: T.map, roughnessMap: T.mask, normalMap: T.normal, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 1, metalness: 0, side: THREE.DoubleSide }); m.name = 'people'; m.userData = { layer: 'traffic', key: bones ? 'people-bones' : cab ? 'people-' + cab : 'people', patch: cab ? (sh) => { patch(null)(sh); cabLight(box)(sh); } : patch(bones), size: SIZE }; Object.defineProperty(m.userData, 'of', { value: k, enumerable: false }); made[Object.keys(made).length] = m; return m;
}
export function shadowMaterial(bones) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.userData = { layer: 'traffic', key: 'people-bones-depth', patch: (sh) => { sh.vertexShader = 'attribute vec4 cb;\n' + boneCode() + '\n' + sh.vertexShader; skinning(sh, bones, false); } }; return d; }
