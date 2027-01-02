/**
 * BELENTANI · GALÁCTICA — engine/gl-core.js
 * Núcleo WebGL1 minimalista: contexto, caché de programas, buffers,
 * gestión de pérdida de contexto y redimensionado con DPR limitado.
 * WebGL1 a propósito: compatibilidad máxima en GPUs integradas.
 */

import { CONFIG } from '../config.js';

const EXT_LOST = 'webglcontextlost';
const EXT_RESTORED = 'webglcontextrestored';

export class GLCore {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{onLost?: Function, onRestored?: Function}} hooks
   */
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.hooks = hooks;
    this.programs = new Map();
    this.buffers = new Set();
    this.textures = new Set();
    this.lost = false;

    const attrs = {
      alpha: true,
      antialias: false, // CONFIG.QUALITY.MSAA === false → sin MSAA en integradas
      depth: true,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: false,
    };

    this.gl =
      canvas.getContext('webgl', attrs) ||
      canvas.getContext('experimental-webgl', attrs);

    if (!this.gl) {
      this.unsupported = true;
      return;
    }

    const gl = this.gl;
    gl.clearColor(0.043, 0.039, 0.071, 1);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    this.debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    this.rendererName = this.debugInfo
      ? String(gl.getParameter(this.debugInfo.UNMASKED_RENDERER_WEBGL) || 'GPU genérica')
      : 'GPU genérica';

    this._onLost = (e) => {
      e.preventDefault();
      this.lost = true;
      hooks.onLost && hooks.onLost();
    };
    this._onRestored = () => {
      this.lost = false;
      this.programs.clear();
      this._rebuildStatics();
      hooks.onRestored && hooks.onRestored();
    };
    canvas.addEventListener(EXT_LOST, this._onLost);
    canvas.addEventListener(EXT_RESTORED, this._onRestored);
  }

  /** Nombre corto y clasificable de la GPU. */
  gpuLabel() {
    const r = this.rendererName.toLowerCase();
    if (/uhd graphics 6\d\d|iris|hd graphics/.test(r)) return 'intel-integrada';
    if (/apple/.test(r)) return 'apple';
    if (/rtx|radeon|geforce|arc/.test(r)) return 'discreta';
    if (/mali|adreno|powervr/.test(r)) return 'movil';
    return 'desconocida';
  }

  /** Compila un programa y lo guarda en caché por clave. */
  program(key, vsSrc, fsSrc) {
    if (this.lost) return this.programs.get(key) || null;
    let p = this.programs.get(key);
    if (p) return p;
    const gl = this.gl;
    const vs = this._shader(gl.VERTEX_SHADER, vsSrc);
    const fs = this._shader(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn('[galactica] link falló:', gl.getProgramInfoLog(p));
      gl.deleteProgram(p);
      return null;
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this.programs.set(key, { handle: p, u: this._uniforms(p), a: this._attribs(p) });
    return this.programs.get(key);
  }

  _shader(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn('[galactica] shader falló:', gl.getShaderInfoLog(s), '\n', src.slice(0, 220));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  _uniforms(p) {
    const gl = this.gl;
    const u = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      u[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name);
    }
    return u;
  }

  _attribs(p) {
    const gl = this.gl;
    const a = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveAttrib(p, i);
      a[info.name] = gl.getAttribLocation(p, info.name);
    }
    return a;
  }

  /** Crea un buffer VBO y lo registra para liberarlo después. */
  vbo(data, usage = this.gl.STATIC_DRAW) {
    const gl = this.gl;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    this.buffers.add(buf);
    return buf;
  }

  updateVbo(buf, data) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  }

  /** Quad de pantalla completa (-1..1) para pasadas 2D. */
  fullscreenQuad() {
    return this.vbo(new Float32Array([-1, -1, 3, -1, -1, 3]), this.gl.STATIC_DRAW);
  }

  /** Redimensiona el lienzo respetando el tope de DPR (gobernador). */
  resize(cssW, cssH, dpr) {
    const cap = Math.min(dpr || window.devicePixelRatio || 1, CONFIG.QUALITY.DPR_CAP);
    const w = Math.max(1, Math.round(cssW * cap));
    const h = Math.max(1, Math.round(cssH * cap));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.gl.viewport(0, 0, w, h);
    return { w, h, dpr: cap };
  }

  _rebuildStatics() {
    /* Los mundos reconstruyen sus buffers vía onRestored; aquí solo se limpia. */
  }

  dispose() {
    const gl = this.gl;
    if (!gl) return;
    this.canvas.removeEventListener(EXT_LOST, this._onLost);
    this.canvas.removeEventListener(EXT_RESTORED, this._onRestored);
    this.buffers.forEach((b) => gl.deleteBuffer(b));
    this.textures.forEach((t) => gl.deleteTexture(t));
    this.programs.forEach((p) => gl.deleteProgram(p.handle));
    this.buffers.clear();
    this.textures.clear();
    this.programs.clear();
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
  }
}

/** Atributo genérico: activa + enlaza un VBO con un layout dado. */
export function bindAttribute(gl, loc, buf, size, stride = 0, offset = 0) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
}
