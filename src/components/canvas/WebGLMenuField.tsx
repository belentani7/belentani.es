'use client';

import { useEffect, useRef } from 'react';

/** Single-pass cinematic field + GPU-rendered spherical navigation nodes.
 * HTML retains native link/button behavior, focus and screen-reader labels.
 * No external textures, network calls, audio autoplay or extra renderer dependencies.
 */
const QUAD_VERT = `
attribute vec2 aPosition;
void main(){gl_Position=vec4(aPosition,0.0,1.0);}
`;
const FIELD_FRAG = `
precision mediump float;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform vec3 uTint;
uniform float uVariant;
float hash(vec2 p){return fract(sin(dot(mod(p,289.0),vec2(127.1,311.7)))*4375.13);}
float glow(float d,float w){return exp(-abs(d)/w);}
void main(){
  vec2 uv=gl_FragCoord.xy/max(uResolution,vec2(1.0));
  vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.0);
  vec2 q=p+uPointer*.022;
  float t=uTime*.16;
  vec3 c=vec3(.008,.003,.012);
  float nebula=exp(-3.2*dot(q,q));
  c+=uTint*nebula*.047;
  vec2 starGrid=uv*vec2(90.0,65.0);
  vec2 cell=floor(starGrid);
  float star=hash(cell);
  vec2 off=vec2(hash(cell+4.0),hash(cell+12.0))*.7+.15;
  float pin=glow(length(fract(starGrid)-off),.048)*step(.972,star);
  c+=vec3(.72,.85,1.0)*pin*(.18+.14*sin(t+star*31.0));
  float a=.27+.08*sin(t+uVariant);
  mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
  vec2 e=rot*q; e.y*=2.6;
  float r=length(e);
  float arcs=glow(r-.37,.0035)+.55*glow(r-.62,.003)+.25*glow(r-.90,.0025);
  float angle=atan(e.y,e.x);
  c+=uTint*arcs*(.045+.085*pow(.5+.5*cos(angle*2.0-t),4.0));
  c+=uTint*glow(r-.37,.022)*.025;
  // Analytic reflective sphere, with a rotating specular field and limb.
  vec2 sphere=q-vec2(.08*sin(uVariant),.025);
  float radius=.17;
  float rr=dot(sphere,sphere)/(radius*radius);
  if(rr<1.0){
    vec3 n=vec3(sphere/radius,sqrt(max(0.0,1.0-rr)));
    vec3 v=reflect(vec3(0.,0.,-1.),n);
    float ribbon=pow(.5+.5*sin(v.x*8.0+v.y*4.0+t),12.0);
    float rim=pow(1.0-n.z,3.0);
    float spec=pow(max(0.0,dot(n,normalize(vec3(-.6,.7,.5)))),28.0);
    c+=uTint*(.035+ribbon*.10+rim*.17)+vec3(.25,.32,.4)*spec*.20;
  }
  c+=uTint*glow(length(sphere)-radius,.018)*.035;
  c*=1.0-.36*smoothstep(.3,1.5,length(p));
  gl_FragColor=vec4(c,1.0);
}
`;
const NODE_VERT = `
attribute vec2 aPosition;
attribute vec3 aColor;
attribute float aSize;
attribute float aSelected;
varying vec3 vColor;
varying float vSelected;
void main(){gl_Position=vec4(aPosition,0.0,1.0);gl_PointSize=aSize;vColor=aColor;vSelected=aSelected;}
`;
const NODE_FRAG = `
precision mediump float;
uniform float uTime;
uniform float uVariant;
varying vec3 vColor;
varying float vSelected;
void main(){
  vec2 p=gl_PointCoord*2.0-1.0;p.y=-p.y;
  float r=length(p);
  float outer=exp(-abs(r-.64)*11.0)*(.20+.20*vSelected);
  vec3 c=vColor*outer;
  float alpha=outer;
  float rad=.58;
  if(r<rad){
    vec2 k=p/rad;
    vec3 n=vec3(k,sqrt(max(0.0,1.0-dot(k,k))));
    vec3 reflected=reflect(vec3(0.0,0.0,-1.0),n);
    float fresnel=pow(1.0-n.z,2.4);
    float stripe=pow(.5+.5*sin(reflected.x*10.0+reflected.y*4.0+uTime*.28+uVariant),10.0);
    float spec=pow(max(0.0,dot(n,normalize(vec3(-.48,.65,.58)))),34.0);
    float light=max(0.0,dot(n,normalize(vec3(-.7,.45,.45))));
    vec3 chrome=mix(vColor,vec3(.76,.88,1.0),.27+.38*stripe);
    c=chrome*(.10+.52*light+.38*stripe)+vec3(1.0)*spec*.95+vColor*fresnel*.64;
    c+=vColor*vSelected*.13;
    alpha=1.0;
  }
  float ring=exp(-abs(r-.78)*56.0)*(.28+.40*vSelected);
  c+=vColor*ring;alpha=max(alpha,ring);
  gl_FragColor=vec4(clamp(c,0.0,1.0),clamp(alpha,0.0,1.0));
}
`;

function color(value: string): [number, number, number] {
  const match = /^#([a-f0-9]{6})$/i.exec(value);
  if (!match) return [1, .12, .28];
  const hex = Number.parseInt(match[1], 16);
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

function makeProgram(gl: WebGLRenderingContext, vert: string, frag: string) {
  const shaders: WebGLShader[] = [];
  let program: WebGLProgram | null = null;
  try {
    for (const [kind, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const shader = gl.createShader(kind);
      if (!shader) throw new Error('Shader allocation failed');
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || 'Shader compile failed');
    }
    program = gl.createProgram();
    if (!program) throw new Error('Program allocation failed');
    shaders.forEach(shader => gl.attachShader(program!, shader));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Shader link failed');
    return program;
  } catch (error) {
    if (program) gl.deleteProgram(program);
    throw error;
  } finally { shaders.forEach(shader => gl.deleteShader(shader)); }
}

type Props = { tint?: string; variant?: number; enabled?: boolean };

export default function WebGLMenuField({ tint = '#ff315b', variant = 0, enabled = true }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    if (!canvas || !host || !enabled) return;
    let gl: WebGLRenderingContext | null = null;
    let field: WebGLProgram | null = null;
    let nodes: WebGLProgram | null = null;
    let quad: WebGLBuffer | null = null;
    let points: WebGLBuffer | null = null;
    let frame = 0;
    let visible = false;
    let stopped = false;
    let lost = false;
    let failed = false;
    let last = -Infinity;
    let pointerX = 0, pointerY = 0;
    const tintRGB = color(tint);
    const motion = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const startTime = performance.now();

    const destroy = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (gl && !lost && typeof gl.deleteProgram === 'function') {
        if (field) gl.deleteProgram(field);
        if (nodes) gl.deleteProgram(nodes);
        if (quad) gl.deleteBuffer(quad);
        if (points) gl.deleteBuffer(points);
      }
      field = nodes = null; quad = points = null;
      host.removeAttribute('data-webgl-renderer');
      host.querySelectorAll('[data-webgl-node-rendered]').forEach(el => { if(el.closest('.webgl-menu-surface')===host)el.removeAttribute('data-webgl-node-rendered'); });
    };

    const init = () => {
      if (field && nodes && quad && points) return true;
      if (lost || failed) return false;
      try {
        gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
        if (!gl || typeof gl.createShader !== 'function') return false;
        field = makeProgram(gl, QUAD_VERT, FIELD_FRAG);
        nodes = makeProgram(gl, NODE_VERT, NODE_FRAG);
        quad = gl.createBuffer(); points = gl.createBuffer();
        if (!quad || !points) throw new Error('Buffer allocation failed');
        gl.bindBuffer(gl.ARRAY_BUFFER, quad);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
        return true;
      } catch {
        failed = true; destroy(); return false;
      }
    };

    const draw = (now: number) => {
      frame = 0;
      if (stopped || lost || !visible || document.hidden || !init() || !gl || !field || !nodes || !quad || !points) return;
      if (!motion?.matches && now - last < 33) { frame = requestAnimationFrame(draw); return; }
      last = now;
      canvas.style.transform = 'translateY(' + host.scrollTop + 'px)';
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1440 / rect.width, 1200 / rect.height);
      const w = Math.max(1, Math.round(rect.width * scale)), h = Math.max(1, Math.round(rect.height * scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const time = motion?.matches ? 0 : (now - startTime) / 1000;
      gl.viewport(0,0,w,h);
      gl.disable(gl.BLEND);
      gl.useProgram(field);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      const fieldPos = gl.getAttribLocation(field, 'aPosition');
      gl.enableVertexAttribArray(fieldPos); gl.vertexAttribPointer(fieldPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(gl.getUniformLocation(field,'uResolution'),w,h);
      gl.uniform2f(gl.getUniformLocation(field,'uPointer'),pointerX,pointerY);
      gl.uniform1f(gl.getUniformLocation(field,'uTime'),time);
      gl.uniform1f(gl.getUniformLocation(field,'uVariant'),variant);
      gl.uniform3f(gl.getUniformLocation(field,'uTint'),...tintRGB);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.disableVertexAttribArray(fieldPos);

      const vertices: number[] = [];
      const maxPoint = (gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array)[1] || 64;
      host.querySelectorAll<HTMLElement>('[data-webgl-node]').forEach((el) => {
        if (el.closest('.webgl-menu-surface') !== host) return;
        el.removeAttribute('data-webgl-node-rendered');
        if (el.closest('details:not([open])') && !el.closest('summary')) return;
        const b = el.getBoundingClientRect();
        if (b.width < 1 || b.height < 1 || b.bottom < rect.top || b.top > rect.bottom) return;
        const x = (b.left + b.width / 2 - rect.left) / rect.width * 2 - 1;
        const y = 1 - (b.top + 23 - rect.top) / rect.height * 2;
        if (b.top+23 < rect.top || b.top+23 > rect.bottom) return;
        const active = el.getAttribute('aria-selected') === 'true' || el.getAttribute('aria-pressed') === 'true' || el === document.activeElement || el.matches(':hover') ? 1 : 0;
        const rgb = el.dataset.webglAccent ? color(el.dataset.webglAccent) : tintRGB;
        vertices.push(x,y,...rgb,Math.min(maxPoint, 58*scale),active);
        el.setAttribute('data-webgl-node-rendered','');
      });
      if (vertices.length) {
        gl.useProgram(nodes);
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindBuffer(gl.ARRAY_BUFFER, points);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);
        const attributes = [['aPosition',2,0],['aColor',3,8],['aSize',1,20],['aSelected',1,24]] as const;
        for (const [name,size,offset] of attributes) {
          const location=gl.getAttribLocation(nodes,name);
          gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location,size,gl.FLOAT,false,28,offset);
        }
        gl.uniform1f(gl.getUniformLocation(nodes,'uTime'),time);
        gl.uniform1f(gl.getUniformLocation(nodes,'uVariant'),variant);
        gl.drawArrays(gl.POINTS,0,vertices.length/7);
        attributes.forEach(([name])=>gl!.disableVertexAttribArray(gl!.getAttribLocation(nodes!,name)));
        gl.disable(gl.BLEND);
      }
      host.setAttribute('data-webgl-renderer','ready');
      if (!motion?.matches) frame=requestAnimationFrame(draw);
    };
    const sync = () => {
      if (stopped || lost || !visible || document.hidden) {
        if (frame) cancelAnimationFrame(frame);
        frame=0; return;
      }
      if (!frame) frame=requestAnimationFrame(draw);
    };
    const onPointer = (event: PointerEvent) => {
      const b=host.getBoundingClientRect();
      pointerX=(event.clientX-b.left)/Math.max(b.width,1)-.5;
      pointerY=.5-(event.clientY-b.top)/Math.max(b.height,1);
      sync();
    };
    const resetPointer = () => {pointerX=pointerY=0;sync();};
    const onLost = (event: Event) => {event.preventDefault();lost=true;destroy();};
    const onRestored = () => {lost=false;failed=false;gl=null;sync();};
    const observer = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting; sync();
    }) : null;
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    observer?.observe(host);
    resize?.observe(host);
    // No GPU work for hidden surfaces or test environments without a viewport observer.
    if (!observer && canvas.getBoundingClientRect().width > 0) {visible=true;sync();}
    document.addEventListener('visibilitychange',sync);
    host.addEventListener('pointermove',onPointer);
    host.addEventListener('pointerleave',resetPointer);
    host.addEventListener('focusin',sync);
    host.addEventListener('focusout',sync);
    host.addEventListener('click',sync);
    host.addEventListener('toggle',sync,true);
    host.addEventListener('scroll',sync,true);
    window.addEventListener('resize',sync);
    motion?.addEventListener?.('change',sync);
    canvas.addEventListener('webglcontextlost',onLost);
    canvas.addEventListener('webglcontextrestored',onRestored);
    return () => {
      stopped=true;observer?.disconnect();resize?.disconnect();destroy();
      document.removeEventListener('visibilitychange',sync);
      host.removeEventListener('pointermove',onPointer);
      host.removeEventListener('pointerleave',resetPointer);
      host.removeEventListener('focusin',sync);host.removeEventListener('focusout',sync);
      host.removeEventListener('click',sync);host.removeEventListener('toggle',sync,true);
      host.removeEventListener('scroll',sync,true);
      window.removeEventListener('resize',sync);
      motion?.removeEventListener?.('change',sync);
      canvas.removeEventListener('webglcontextlost',onLost);
      canvas.removeEventListener('webglcontextrestored',onRestored);
    };
  },[tint,variant,enabled]);

  return <canvas ref={canvasRef} className="webgl-menu-canvas" aria-hidden="true" data-testid="webgl-menu-field" />;
}
