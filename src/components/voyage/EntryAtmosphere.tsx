'use client';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { ENTRY_SECONDS, entryEnvelope } from './entryTimeline';

// A single procedural sky draw and a single star-streak draw. No texture downloads,
// postprocessing buffers, additional render passes or external assets.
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
  vec3 col=(red+blue+gold)*uReveal;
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
void main(){
  float p=uProgress;
  vec2 q=(vUv-.5)*vec2(uAspect,1.);
  float r=length(q);
  float ignition=smoothstep(.04,.14,p);
  float expansion=smoothstep(.12,.29,p);
  float radius=mix(.004,1.35,expansion);
  float core=exp(-r*r/max(.000001,radius*radius*.085));
  float point=exp(-r*r/.000012);
  float shell=exp(-pow((r-radius)/max(.006,radius*.14),2.));
  float angle=atan(q.y,q.x+.00001);
  float filaments=pow(.5+.5*cos(angle*17.+sin(angle*9.)*2.+r*22.),7.);
  float halo=exp(-r/max(.006,radius*.43));
  vec3 color=vec3(.85,.018,.065)*halo*.75
    +vec3(1.,.22,.13)*shell*ignition*.84
    +vec3(.48,.045,.30)*filaments*halo*ignition*.55
    +vec3(1.,.55,.29)*core*ignition*.55
    +vec3(1.,.055,.18)*point*(1.-ignition)*.86;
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
  float travel=uTime*12.+uTime*uTime*3.4;
  float z=mod(aOrigin.z-travel,105.)+3.;
  float length=0.16+uWarp*(3.+aSeed*17.);
  vec3 pos=vec3(aOrigin.xy,-z-aEnd*length);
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
  vec3 col=mix(vec3(1.,.15,.28),vec3(.61,.77,1.),smoothstep(.25,.95,vSeed));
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
    depthWrite:false,uniforms:{uTime:{value:0},uReveal:{value:0}},
  }),[]);
  const streakMaterial=useMemo(()=>new THREE.ShaderMaterial({
    vertexShader:streakVertex,fragmentShader:streakFragment,transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uWarp:{value:0}},
  }),[]);
  const geometry=useMemo(()=>{
    const count=lightweight?400:1500;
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
  useEffect(()=>()=>{skyMaterial.dispose();streakMaterial.dispose();bangMaterial.dispose();},[skyMaterial,streakMaterial,bangMaterial]);
  useFrame(({camera,size})=>{
    const p=progress.current;
    const env=entryEnvelope(p);
    const time=p*ENTRY_SECONDS;
    bangMaterial.uniforms.uProgress.value=p;
    bangMaterial.uniforms.uAspect.value=size.width/Math.max(1,size.height);
    if(bang.current)bang.current.visible=p<.34;
    skyMaterial.uniforms.uTime.value=time;
    skyMaterial.uniforms.uReveal.value=env.reveal;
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
