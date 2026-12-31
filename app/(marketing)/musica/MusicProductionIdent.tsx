'use client';

import { useEffect, useRef, useState } from 'react';

const vertex = `
attribute vec2 p;
void main(){gl_Position=vec4(p,0.,1.);}
`;
const fragment = `
precision mediump float;
uniform vec2 res;
uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.853);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
 vec2 uv=gl_FragCoord.xy/res;
 vec2 p=(uv-.5)*vec2(res.x/res.y,1.);
 float h=-.19;
 vec2 q=p-vec2(0.,.04);
 float r=length(q);
 float glow=exp(-r*12.);
 vec3 col=vec3(.007,.010,.017)+vec3(.07,.10,.16)*exp(-r*3.1);
 float dust=step(.997,hash(floor(uv*vec2(300.,170.))))*smoothstep(h,.2,p.y);
 col+=dust*.27;
 for(int i=0;i<5;i++){
  float fi=float(i);
  float radius=.17+fi*.073;
  float ring=exp(-abs(length(vec2(q.x,q.y*(1.+fi*.08)))-radius)*440.);
  col+=ring*vec3(.45,.52,.65)*(.14+.24*glow);
 }
 float pulse=.68+.12*sin(time*.45);
 col+=vec3(.67,.79,1.)*glow*pulse;
 col+=vec3(.84,.9,1.)*exp(-abs(q.x)*170.)*exp(-abs(q.y)*3.2)*.23;
 col+=vec3(1.)*exp(-r*95.)*1.6;
 if(p.y<h){
  float depth=h-p.y;
  vec2 w=vec2(p.x/(depth+.035),1./(depth+.035));
  float a=noise(w*vec2(3.2,.38)+vec2(time*.19,time*.33));
  float b=sin(w.y*1.8+sin(w.x*2.+time*.22)*1.5+time*.6);
  float wave=pow(max(0.,.5+.5*b),10.);
  float shimmer=exp(-abs(p.x+(.5-a)*depth*.24)/(depth*.26+.015));
  float reflection=shimmer*(.2+.65*a)*(.3+.7*wave)*exp(-depth*2.9);
  col=vec3(.005,.008,.013)+vec3(.075,.11,.17)*a*wave+vec3(.66,.77,.94)*reflection*.63;
  col+=vec3(.25,.33,.47)*exp(-abs(depth-.025)*190.)*exp(-abs(p.x)*2.1)*.25;
 }
 col*=1.-.45*smoothstep(.15,.83,length(p));
 gl_FragColor=vec4(col,1.);
}
`;

export default function MusicProductionIdent(){
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const [paused,setPaused]=useState(false);
 const [ready,setReady]=useState(false);
 const pauseRef=useRef(false);
 useEffect(()=>{pauseRef.current=paused;},[paused]);
 useEffect(()=>{
  const canvas=canvasRef.current;
  if(!canvas)return;
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
  if(!gl)return;
  function compile(type:number,source:string){
   const shader=gl!.createShader(type);
   if(!shader)return null;
   gl!.shaderSource(shader,source);gl!.compileShader(shader);
   if(!gl!.getShaderParameter(shader,gl!.COMPILE_STATUS)){gl!.deleteShader(shader);return null;}
   return shader;
  }
  const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
  const program=gl.createProgram(),buffer=gl.createBuffer();
  if(!vs||!fs||!program||!buffer){
   if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);
   if(program)gl.deleteProgram(program);if(buffer)gl.deleteBuffer(buffer);
   return;
  }
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);gl.deleteBuffer(buffer);return;}
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const pos=gl.getAttribLocation(program,'p');
  if(pos<0){gl.deleteBuffer(buffer);gl.deleteProgram(program);return;}
  gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const resolution=gl.getUniformLocation(program,'res'),clock=gl.getUniformLocation(program,'time');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible=true,lost=false,frame=0,last=0,elapsed=0;
  const draw=()=>{
   if(lost||gl.isContextLost())return;
   const dpr=Math.min(window.devicePixelRatio||1,1.25,1440/Math.max(1,canvas.clientWidth));
   const width=Math.max(1,Math.round(canvas.clientWidth*dpr)),height=Math.max(1,Math.round(canvas.clientHeight*dpr));
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
   gl.viewport(0,0,width,height);gl.uniform2f(resolution,width,height);gl.uniform1f(clock,elapsed);gl.drawArrays(gl.TRIANGLES,0,3);
  };
  const cancel=()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0;};
  const tick=(now:number)=>{
   frame=0;if(!visible||document.hidden||lost||motion.matches)return;
   if(last&&!pauseRef.current)elapsed+=Math.min((now-last)/1000,.05);
   last=now;draw();frame=requestAnimationFrame(tick);
  };
  const sync=()=>{cancel();if(!lost&&visible&&!document.hidden){draw();if(!motion.matches)frame=requestAnimationFrame(tick);}};
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
  observer.observe(canvas);
  const resize=new ResizeObserver(()=>{if(visible&&!document.hidden)draw();});resize.observe(canvas);
  const contextLost=(event:Event)=>{event.preventDefault();lost=true;cancel();setReady(false);};
  canvas.addEventListener('webglcontextlost',contextLost);
  document.addEventListener('visibilitychange',sync);motion.addEventListener('change',sync);
  draw();setReady(true);sync();
  return ()=>{
   cancel();observer.disconnect();resize.disconnect();
   canvas.removeEventListener('webglcontextlost',contextLost);
   document.removeEventListener('visibilitychange',sync);motion.removeEventListener('change',sync);
   gl.deleteBuffer(buffer);gl.deleteProgram(program);
  };
 },[]);
 return (
  <section aria-labelledby="music-production-ident" className="relative isolate mb-16 grid min-h-[420px] overflow-hidden border border-white/15 bg-[#05070b] text-white sm:mb-24 sm:min-h-[530px]">
   <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_43%,#a7c0e0_0%,#26364b_4%,#0b111c_18%,#05070b_55%)]"/>
   <canvas ref={canvasRef} aria-hidden="true" className={'pointer-events-none absolute inset-0 h-full w-full '+(ready?'opacity-100':'opacity-0')}/>
   <div className="relative z-10 flex min-h-full flex-col items-center justify-between gap-10 px-4 py-8 text-center sm:px-12 sm:py-12">
    <div className="flex w-full justify-between gap-4 font-mono text-[10px] uppercase tracking-[.18em] text-slate-300"><span>01 / Studio ident</span><span>O triunfo da luz</span></div>
    <div>
     <p id="music-production-ident" className="font-sans text-[clamp(1.6rem,6.1vw,5.4rem)] font-light tracking-[.19em] text-[#f3f6ff]">BELENTANI</p>
     <p className="mt-4 font-mono text-xs font-light tracking-[.36em] text-[#e2e8f0] sm:text-base">MUSIC PROD.</p>
    </div>
    <div className="flex w-full flex-wrap items-end justify-between gap-4 text-left">
     <p className="max-w-[18rem] text-xs leading-6 text-slate-300">A escuridão permanece. A luz prevalece.</p>
     <div className="flex flex-wrap gap-2">
      {ready&&<button type="button" aria-pressed={paused} onClick={()=>setPaused(v=>!v)} className="border border-white/30 bg-black/50 px-4 py-3 text-xs text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">{paused?'Reanudar movimiento':'Pausar movimiento'}</button>}
      <a href="#canciones-publicadas" className="border border-white/30 bg-black/50 px-4 py-3 text-xs text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">Explorar música ↓</a>
     </div>
    </div>
   </div>
  </section>
 );
}
