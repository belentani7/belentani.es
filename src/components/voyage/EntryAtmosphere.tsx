'use client';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { ENTRY_SECONDS, entryEnvelope } from './entryTimeline';

// Canonical entry: adapted from our own public/zion/hypergl.html (blob 1fe988ae5e91ec6012e7db818dc60fc59443df45).
// Logarithmic spiral and domain-warped plasma use the existing renderer, no external assets or extra context.
const skyVertex = `
varying vec3 vDirection;
void main(){
  vDirection=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
}`;
const skyFragment = `
varying vec3 vDirection;
uniform float uTime;
uniform float uReveal;
float hash(vec3 p){p=fract(p*0.3183099+vec3(.11,.37,.73));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise3(vec3 p){
  vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
void main(){
  vec3 d=normalize(vDirection);
  vec3 p=d*4.5;
  float n=noise3(p)*.57+noise3(p*2.15+4.)*.29+noise3(p*4.4-2.)*.14;
  float band=exp(-pow(abs(d.y+.19*sin(d.x*4.+d.z*3.)),2.)*9.);
  float cloud=smoothstep(.35,.8,n)*band;
  float dust=smoothstep(.46,.79,noise3(p*1.6+vec3(1.,uTime*.018,0.)));
  vec3 red=vec3(.31,.013,.047)*cloud;
  vec3 blue=vec3(.025,.055,.16)*cloud*dust;
  vec3 gold=vec3(.21,.10,.045)*pow(cloud,3.);
  // ZION's logarithmic spiral, translated to the atlas sky direction.
  float radius=length(d.xz);
  float angle=atan(d.z,d.x);
  float twist=angle*5.-log(max(.035,radius))*3.9+uTime*.12;
  float arms=pow(.5+.5*cos(twist+n*2.),7.);
  float disk=exp(-abs(d.y)*7.);
  float grain=pow(noise3(d*125.+n),13.);
  vec3 spiral=vec3(.55,.025,.085)*(arms*disk*(.18+dust*.6)+grain*disk*.74);
  // Multi-scale luminous filaments, foreground dust lanes and a warm galactic nucleus.
  float lane=noise3(p*3.1+vec3(n*3.7,dust*2.,1.4));
  float absorption=smoothstep(.35,.68,lane)*band;
  float ridges=pow(max(0.,1.-abs(2.*lane-1.)),8.);
  float nucleus=exp(-pow(length(vec2(d.x+.12,d.y*3.4)),2.)*13.);
  vec3 fine=vec3(.40,.035,.15)*ridges*cloud*.48
    +vec3(.32,.13,.048)*nucleus*band*.45;
  #ifdef ENTRY_HIGH_DETAIL
    float wisps=noise3(p*9.+vec3(n*6.,1.,dust*4.));
    float filament=pow(max(0.,1.-abs(wisps*2.-1.)),12.);
    fine+=vec3(.36,.095,.15)*filament*cloud*.32;
  #endif
  vec3 col=((red+blue+gold+spiral)*(1.-absorption*.58)+fine)*uReveal;
  gl_FragColor=vec4(col,1.);
}`;
// Camera-independent, single-pass singularity and expanding shock front.
const bangVertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const bangFragment = `
varying vec2 vUv;
uniform float uProgress;
uniform float uAspect;
// Domain-warped plasma from the original ZION HYPERGL voyage.
float h(vec3 p){p=fract(p*.3183099+vec3(.11,.37,.71));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float plasma(vec3 p){return n3(p)*.57+n3(p*2.08+4.3)*.29+n3(p*4.32+9.1)*.14;}
void main(){
  float p=uProgress;
  vec2 q=(vUv-.5)*vec2(uAspect,1.);
  float r=length(q);
  float ignition=smoothstep(.04,.14,p);
  float expansion=smoothstep(.12,.29,p);
  float radius=mix(.004,1.35,expansion);
  float core=exp(-r*r/max(.000001,radius*radius*.085));
  float point=exp(-r*r/.000012);
  float shock=(r-radius)/max(.006,radius*.14);
  float shell=exp(-shock*shock);
  float angle=atan(q.y,q.x+.00001);
  float filaments=pow(.5+.5*cos(angle*17.+sin(angle*9.)*2.+r*22.),7.);
  float halo=exp(-r/max(.006,radius*.43));
  vec2 uv=q/max(radius,.006);
  float d=length(uv);
  vec3 normal=vec3(uv,sqrt(max(0.,1.-d*d)));
  float macro=plasma(normal*4.+vec3(p*2.,0.,0.));
  float micro=plasma(normal*18.+macro*3.+vec3(0.,p*3.,0.));
  float veins=pow(1.-abs(sin((macro*14.+micro*5.)*3.14159)),7.);
  float sphere=(1.-smoothstep(.85,1.,d))*ignition;
  vec3 molten=vec3(.75,.008,.035)*(macro*.65+veins*.5)*sphere;
  vec3 color=vec3(.85,.018,.065)*halo*.75
    +vec3(1.,.22,.13)*shell*ignition*.84
    +vec3(.48,.045,.30)*filaments*halo*ignition*.55
    +vec3(1.,.55,.29)*core*ignition*.55
    +vec3(1.,.055,.18)*point*(1.-ignition)*.86+molten;
  float opacity=1.-smoothstep(.20,.34,p);
  gl_FragColor=vec4(color,opacity);
}
`;
const streakVertex = `
attribute vec3 aOrigin;
attribute float aSeed;
attribute float aEnd;
uniform float uTime;
uniform float uWarp;
varying float vAlpha;
varying float vSeed;
void main(){
  float travel=uTime*10.+uTime*uTime*3.1;
  float depthSpeed=mix(.82,1.18,aSeed);
  float z=mod(aOrigin.z-travel*depthSpeed,105.)+3.;
  float length=0.16+uWarp*(2.+pow(aSeed,2.)*24.);
  float drift=.12*sin(uTime*.6+z*.035+aSeed*6.28)*uWarp;
  mat2 twist=mat2(cos(drift),-sin(drift),sin(drift),cos(drift));
  vec3 pos=vec3(twist*aOrigin.xy,-z-aEnd*length);
  float nearFade=smoothstep(3.,12.,z);
  float farFade=1.-smoothstep(80.,108.,z);
  vAlpha=nearFade*farFade*uWarp*(1.-aEnd*.92)*(.28+aSeed*.68);
  vSeed=aSeed;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}`;
const streakFragment = `
varying float vAlpha;
varying float vSeed;
void main(){
  vec3 col=mix(vec3(1.,.11,.24),vec3(1.,.72,.38),smoothstep(.24,.62,vSeed));
  col=mix(col,vec3(.70,.84,1.),smoothstep(.68,.98,vSeed));
  gl_FragColor=vec4(col,vAlpha);
}`;
export function EntryAtmosphere({ progress, lightweight }: {
  progress: MutableRefObject<number>; lightweight: boolean;
}) {
  const bang = useRef<THREE.Mesh>(null);
  const bangMaterial=useMemo(()=>new THREE.ShaderMaterial({
    vertexShader:bangVertex,fragmentShader:bangFragment,
    transparent:true,depthWrite:false,depthTest:false,
    uniforms:{uProgress:{value:0},uAspect:{value:1}},
  }),[]);
  const sky = useRef<THREE.Mesh>(null);
  const tunnel = useRef<THREE.LineSegments>(null);
  const skyMaterial=useMemo(()=>new THREE.ShaderMaterial({
    vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,
    depthWrite:false,defines:lightweight?{}:{ENTRY_HIGH_DETAIL:1},
    uniforms:{uTime:{value:0},uReveal:{value:0}},
  }),[lightweight]);
  const streakMaterial=useMemo(()=>new THREE.ShaderMaterial({
    vertexShader:streakVertex,fragmentShader:streakFragment,transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uWarp:{value:0}},
  }),[]);
  const geometry=useMemo(()=>{
    const count=lightweight?600:2600;
    const origin=new Float32Array(count*6),seed=new Float32Array(count*2),end=new Float32Array(count*2);
    let s=817;const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
    for(let i=0;i<count;i++){
      const angle=random()*Math.PI*2,r=2+Math.sqrt(random())*48,z=random()*105,q=random();
      for(let j=0;j<2;j++){const k=i*2+j;origin.set([Math.cos(angle)*r,Math.sin(angle)*r,z],k*3);seed[k]=q;end[k]=j;}
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*6),3));
    g.setAttribute('aOrigin',new THREE.BufferAttribute(origin,3));
    g.setAttribute('aSeed',new THREE.BufferAttribute(seed,1));
    g.setAttribute('aEnd',new THREE.BufferAttribute(end,1));
    return g;
  },[lightweight]);
  useEffect(()=>()=>{geometry.dispose();},[geometry]);
  useEffect(()=>()=>{skyMaterial.dispose();},[skyMaterial]);
  useEffect(()=>()=>{streakMaterial.dispose();bangMaterial.dispose();},[streakMaterial,bangMaterial]);
  useFrame(({camera,size})=>{
    const p=progress.current;
    const env=entryEnvelope(p);
    const time=p*ENTRY_SECONDS;
    bangMaterial.uniforms.uProgress.value=p;
    bangMaterial.uniforms.uAspect.value=size.width/Math.max(1,size.height);
    if(bang.current)bang.current.visible=p<.34;
    skyMaterial.uniforms.uTime.value=time;
    skyMaterial.uniforms.uReveal.value=env.reveal*(1-env.settle);
    streakMaterial.uniforms.uTime.value=time;
    streakMaterial.uniforms.uWarp.value=env.warp;
    if(sky.current)sky.current.position.copy(camera.position);
    if(tunnel.current){tunnel.current.position.copy(camera.position);tunnel.current.quaternion.copy(camera.quaternion);}
  },-0.5);
  return <>
    <mesh ref={bang} material={bangMaterial} renderOrder={1000} frustumCulled={false}>
      <planeGeometry args={[2,2]} />
    </mesh>
    <mesh ref={sky} material={skyMaterial} renderOrder={-100} frustumCulled={false}>
      <sphereGeometry args={[210,24,16]} />
    </mesh>
    <lineSegments ref={tunnel} geometry={geometry} material={streakMaterial} frustumCulled={false} renderOrder={10} />
  </>;
}
