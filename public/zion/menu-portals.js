/* BELENTANI / ZION: GPU portal menus for the original static experience. */
(() => {
'use strict';
const QUAD_VERT = "\nattribute vec2 aPosition;\nvoid main(){gl_Position=vec4(aPosition,0.0,1.0);}\n";
const FIELD_FRAG = "\nprecision mediump float;\nuniform vec2 uResolution;\nuniform vec2 uPointer;\nuniform float uTime;\nuniform vec3 uTint;\nuniform float uVariant;\nfloat hash(vec2 p){return fract(sin(dot(mod(p,289.0),vec2(127.1,311.7)))*4375.13);}\nfloat glow(float d,float w){return exp(-abs(d)/w);}\nvoid main(){\n  vec2 uv=gl_FragCoord.xy/max(uResolution,vec2(1.0));\n  vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.0);\n  vec2 q=p+uPointer*.022;\n  float t=uTime*.16;\n  vec3 c=vec3(.008,.003,.012);\n  float nebula=exp(-3.2*dot(q,q));\n  c+=uTint*nebula*.047;\n  vec2 starGrid=uv*vec2(90.0,65.0);\n  vec2 cell=floor(starGrid);\n  float star=hash(cell);\n  vec2 off=vec2(hash(cell+4.0),hash(cell+12.0))*.7+.15;\n  float pin=glow(length(fract(starGrid)-off),.048)*step(.972,star);\n  c+=vec3(.72,.85,1.0)*pin*(.18+.14*sin(t+star*31.0));\n  float a=.27+.08*sin(t+uVariant);\n  mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));\n  vec2 e=rot*q; e.y*=2.6;\n  float r=length(e);\n  float arcs=glow(r-.37,.0035)+.55*glow(r-.62,.003)+.25*glow(r-.90,.0025);\n  float angle=atan(e.y,e.x);\n  c+=uTint*arcs*(.045+.085*pow(.5+.5*cos(angle*2.0-t),4.0));\n  c+=uTint*glow(r-.37,.022)*.025;\n  // Analytic reflective sphere, with a rotating specular field and limb.\n  vec2 sphere=q-vec2(.08*sin(uVariant),.025);\n  float radius=.17;\n  float rr=dot(sphere,sphere)/(radius*radius);\n  if(rr<1.0){\n    vec3 n=vec3(sphere/radius,sqrt(max(0.0,1.0-rr)));\n    vec3 v=reflect(vec3(0.,0.,-1.),n);\n    float ribbon=pow(.5+.5*sin(v.x*8.0+v.y*4.0+t),12.0);\n    float rim=pow(1.0-n.z,3.0);\n    float spec=pow(max(0.0,dot(n,normalize(vec3(-.6,.7,.5)))),28.0);\n    c+=uTint*(.035+ribbon*.10+rim*.17)+vec3(.25,.32,.4)*spec*.20;\n  }\n  c+=uTint*glow(length(sphere)-radius,.018)*.035;\n  c*=1.0-.36*smoothstep(.3,1.5,length(p));\n  gl_FragColor=vec4(c,1.0);\n}\n";
const NODE_VERT = "\nattribute vec2 aPosition;\nattribute vec3 aColor;\nattribute float aSize;\nattribute float aSelected;\nvarying vec3 vColor;\nvarying float vSelected;\nvoid main(){gl_Position=vec4(aPosition,0.0,1.0);gl_PointSize=aSize;vColor=aColor;vSelected=aSelected;}\n";
const NODE_FRAG = "\nprecision mediump float;\nuniform float uTime;\nuniform float uVariant;\nvarying vec3 vColor;\nvarying float vSelected;\nvoid main(){\n  vec2 p=gl_PointCoord*2.0-1.0;p.y=-p.y;\n  float r=length(p);\n  float outer=exp(-abs(r-.64)*11.0)*(.20+.20*vSelected);\n  vec3 c=vColor*outer;\n  float alpha=outer;\n  float rad=.58;\n  if(r<rad){\n    vec2 k=p/rad;\n    vec3 n=vec3(k,sqrt(max(0.0,1.0-dot(k,k))));\n    vec3 reflected=reflect(vec3(0.0,0.0,-1.0),n);\n    float fresnel=pow(1.0-n.z,2.4);\n    float stripe=pow(.5+.5*sin(reflected.x*10.0+reflected.y*4.0+uTime*.28+uVariant),10.0);\n    float spec=pow(max(0.0,dot(n,normalize(vec3(-.48,.65,.58)))),34.0);\n    float light=max(0.0,dot(n,normalize(vec3(-.7,.45,.45))));\n    vec3 chrome=mix(vColor,vec3(.76,.88,1.0),.27+.38*stripe);\n    c=chrome*(.10+.52*light+.38*stripe)+vec3(1.0)*spec*.95+vColor*fresnel*.64;\n    c+=vColor*vSelected*.13;\n    alpha=1.0;\n  }\n  float ring=exp(-abs(r-.78)*56.0)*(.28+.40*vSelected);\n  c+=vColor*ring;alpha=max(alpha,ring);\n  gl_FragColor=vec4(clamp(c,0.0,1.0),clamp(alpha,0.0,1.0));\n}\n";
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tint = {
  diamond:'#ff315b',machine:'#a28dff',key:'#ffc86a',ticket:'#ff315b',all:'#ff315b'
};
const colors = value => {
  const match = /^#([0-9a-f]{6})$/i.exec(value || '');
  const hex = match ? parseInt(match[1],16) : 0xff315b;
  return [(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255];
};
function program(gl, vs, fs) {
  const shaders=[], p=gl.createProgram();
  if (!p) throw Error('Portal program allocation failed');
  try {
    for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const s=gl.createShader(kind); if(!s) throw Error('Portal shader allocation failed');
      shaders.push(s);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p,s);
    }
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    return p;
  }catch(e){gl.deleteProgram(p);throw e;}finally{shaders.forEach(s=>gl.deleteShader(s));}
}
class Portal {
  constructor(host, grid, variant) {
    this.host=host;this.grid=grid;this.variant=variant;this.canvas=null;
    this.frame=0;this.last=-Infinity;this.started=0;this.xy=[0,0];this.failed=false;
    this.draw=this.draw.bind(this);
  }
  open() {
    if(this.canvas||this.failed||document.hidden)return;
    const c=document.createElement('canvas');
    c.className='zion-portal-field';c.setAttribute('aria-hidden','true');
    this.host.prepend(c);this.canvas=c;
    try{
      const gl=c.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if(!gl)throw Error('WebGL unavailable');
      this.gl=gl;this.field=program(gl,QUAD_VERT,FIELD_FRAG);this.nodes=program(gl,NODE_VERT,NODE_FRAG);
      this.quad=gl.createBuffer();this.points=gl.createBuffer();
      if(!this.quad||!this.points)throw Error('Portal buffers unavailable');
      gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
      this.started=performance.now();this.last=-Infinity;
      c.addEventListener('webglcontextlost',e=>{if(this.canvas!==c)return;e.preventDefault();this.close();this.failed=true;},{once:true});
      this.tick();
    }catch{this.close();this.failed=true;}
  }
  close() {
    if(this.frame)cancelAnimationFrame(this.frame);this.frame=0;
    this.host.removeAttribute('data-portal-renderer');
    this.host.querySelectorAll('[data-portal-rendered]').forEach(n=>n.removeAttribute('data-portal-rendered'));
    const gl=this.gl;
    if(gl&&!gl.isContextLost()){
      if(this.field)gl.deleteProgram(this.field);if(this.nodes)gl.deleteProgram(this.nodes);
      if(this.quad)gl.deleteBuffer(this.quad);if(this.points)gl.deleteBuffer(this.points);
      // Release resources promptly: the original planet and intro keep their own contexts.
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.canvas?.remove();this.canvas=this.gl=this.field=this.nodes=this.quad=this.points=null;
  }
  tick(){if(this.canvas&&!this.frame&&!document.hidden)this.frame=requestAnimationFrame(this.draw);}
  draw(now){
    this.frame=0;const gl=this.gl,c=this.canvas;if(!gl||!c||document.hidden)return;
    const still=reduced.matches||document.getElementById('motionBtn')?.getAttribute('aria-pressed')==='true';
    if(!still&&now-this.last<33){this.tick();return;}this.last=now;
    // Keep the configuration field behind its scrolling controls.
    c.style.transform='translateY('+this.host.scrollTop+'px)';
    const b=c.getBoundingClientRect();if(b.width<2||b.height<2)return;
    const scale=Math.min(devicePixelRatio||1,1.5,1600/b.width,1200/b.height);
    const w=Math.max(1,Math.round(b.width*scale)),h=Math.max(1,Math.round(b.height*scale));
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    const group=this.host.dataset.portalGroup||'all';
    const rgb=colors(this.host.id==='v4Config'?'#9caaff':tint[group]);
    const time=still?0:(now-this.started)/1000;
    gl.viewport(0,0,w,h);gl.disable(gl.BLEND);gl.useProgram(this.field);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
    let at=gl.getAttribLocation(this.field,'aPosition');
    gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,2,gl.FLOAT,false,0,0);
    gl.uniform2f(gl.getUniformLocation(this.field,'uResolution'),w,h);
    gl.uniform2f(gl.getUniformLocation(this.field,'uPointer'),...this.xy);
    gl.uniform1f(gl.getUniformLocation(this.field,'uTime'),time);
    gl.uniform1f(gl.getUniformLocation(this.field,'uVariant'),this.variant);
    gl.uniform3f(gl.getUniformLocation(this.field,'uTint'),...rgb);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(at);
    const v=[], bound=this.grid?.getBoundingClientRect()||b;
    const maxPoint=gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)[1]||64;
    this.grid?.querySelectorAll('a').forEach(el=>{
      el.removeAttribute('data-portal-rendered');
      const r=el.getBoundingClientRect(),cy=r.top+42;
      if(r.width<2||r.height<2||cy<bound.top+22||cy>bound.bottom-22||cy<b.top||cy>b.bottom)return;
      const accent=el.querySelector('.logo')?.style.getPropertyValue('--accent')||el.dataset.accent||tint[group];
      const col=colors(accent),x=(r.left+r.width/2-b.left)/b.width*2-1,y=1-(cy-b.top)/b.height*2;
      const active=el===document.activeElement||el.matches(':hover')?1:0;
      v.push(x,y,...col,Math.min(maxPoint,104*scale),active);
      el.setAttribute('data-portal-rendered','');
    });
    if(v.length){
      gl.useProgram(this.nodes);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.points);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.DYNAMIC_DRAW);
      const attrs=[['aPosition',2,0],['aColor',3,8],['aSize',1,20],['aSelected',1,24]];
      for(const [name,size,offset] of attrs){at=gl.getAttribLocation(this.nodes,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,28,offset);}
      gl.uniform1f(gl.getUniformLocation(this.nodes,'uTime'),time);gl.uniform1f(gl.getUniformLocation(this.nodes,'uVariant'),this.variant);
      gl.drawArrays(gl.POINTS,0,v.length/7);attrs.forEach(([name])=>gl.disableVertexAttribArray(gl.getAttribLocation(this.nodes,name)));gl.disable(gl.BLEND);
    }
    this.host.setAttribute('data-portal-renderer','ready');if(!still)this.tick();
  }
}
const main=document.querySelector('#zionMainMenu'),nav=main?.querySelector('nav'),platform=document.getElementById('platformPanel'),settings=document.getElementById('v4Config');
if(!main||!nav||!platform||!settings)return;
const scenes=[new Portal(nav,nav.querySelector('.zion-orbit-links'),1),new Portal(platform,document.getElementById('platformLinks'),2),new Portal(settings,null,3)];
function sync(){
  const visible=!document.body.classList.contains('intro-active');
  const show=[visible&&main.open,visible&&!platform.hidden,visible&&!settings.hidden];
  // The planet keeps its own renderer. Only the top visible interior may allocate another context.
  const active=show[0]?0:show[2]?2:show[1]?1:-1;
  scenes.forEach((s,i)=>{if(i!==active){s.close();if(!show[i])s.failed=false;}});
  if(active>=0){scenes[active].open();scenes[active].tick();}
}
const observer=new MutationObserver(sync);
observer.observe(main,{attributes:true,attributeFilter:['open']});
observer.observe(platform,{attributes:true,attributeFilter:['hidden','data-portal-group']});
observer.observe(settings,{attributes:true,attributeFilter:['hidden']});
observer.observe(document.body,{attributes:true,attributeFilter:['class']});
const links=document.getElementById('platformLinks');
if(links)observer.observe(links,{childList:true});
main.addEventListener('toggle',sync);
nav.querySelector('.zion-menu-close')?.addEventListener('click',()=>{main.open=false;main.querySelector('summary')?.focus();});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{main.open=false;}));
for(const scene of scenes){
  scene.host.addEventListener('pointermove',e=>{const b=scene.host.getBoundingClientRect();scene.xy=[(e.clientX-b.left)/Math.max(1,b.width)-.5,.5-(e.clientY-b.top)/Math.max(1,b.height)];scene.tick();});
  scene.host.addEventListener('pointerleave',()=>{scene.xy=[0,0];scene.tick();});
  for(const event of ['scroll','focusin','focusout','click'])scene.host.addEventListener(event,()=>scene.tick(),true);
  if(typeof ResizeObserver!=='undefined'){const resize=new ResizeObserver(()=>scene.tick());resize.observe(scene.host);}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){scenes.forEach(s=>{if(s.frame)cancelAnimationFrame(s.frame);s.frame=0;});}else sync();});
document.getElementById('motionBtn')?.addEventListener('click',()=>scenes.forEach(s=>s.tick()));
reduced.addEventListener?.('change',()=>scenes.forEach(s=>s.tick()));
addEventListener('resize',()=>scenes.forEach(s=>s.tick()));
addEventListener('pagehide',()=>scenes.forEach(s=>s.close()));
addEventListener('pageshow',sync);
sync();
})();
