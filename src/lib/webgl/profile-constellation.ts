/**
 * profile-constellation.ts — constelación del perfil integro (belentani.es).
 *
 * Módulo puro (sin dependencias de red) que tipa y prepara los buffers para la
 * escena WebGL que se genera con `python3 -m tools.perfil build`:
 *
 *   data/perfil-constelacion.json  → fuente canónica (Python/Java)
 *   public/constelacion-data.js    → ventana global para public/constelacion.html
 *
 * El runtime WebGL2 completo vive en public/constelacion.html (zero-dep,
 * offline-first). Este módulo aporta validación, geometría y los shaders
 * canónicos para cualquier integración futura en el App Router.
 */

export type ConstellationKind = "chapter" | "appendix" | "system" | "world" | "track";

export interface ConstellationStar {
  id: string;
  label: string;
  kind: ConstellationKind;
  x: number;
  y: number;
  z: number;
  size: number;
  color: string;
  ref_table: string;
  ref_id: string;
  meta?: Record<string, unknown>;
}

export interface ConstellationEdge {
  src: string;
  dst: string;
  kind: string;
}

export interface ConstellationData {
  note?: string;
  repo?: string;
  schema?: number;
  stars: ConstellationStar[];
  edges: ConstellationEdge[];
}

const KINDS: ReadonlySet<string> = new Set(["chapter", "appendix", "system", "world", "track"]);
const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/** Valida la forma de la constelación; lanza Error con el detalle concreto. */
export function parseConstellation(raw: unknown): ConstellationData {
  if (typeof raw !== "object" || raw === null) throw new Error("constelación: objeto raíz requerido");
  const data = raw as Partial<ConstellationData>;
  if (!Array.isArray(data.stars) || data.stars.length === 0) {
    throw new Error("constelación: stars vacío o ausente");
  }
  const ids = new Set<string>();
  for (const star of data.stars) {
    if (typeof star?.id !== "string" || !star.id) throw new Error("constelación: star sin id");
    if (ids.has(star.id)) throw new Error(`constelación: id duplicado ${star.id}`);
    ids.add(star.id);
    if (typeof star.label !== "string" || !star.label) throw new Error(`constelación: ${star.id} sin label`);
    if (!KINDS.has(star.kind)) throw new Error(`constelación: ${star.id} kind inválido ${String(star.kind)}`);
    for (const axis of ["x", "y", "z", "size"] as const) {
      const value = star[axis];
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new Error(`constelación: ${star.id}.${axis} no numérico`);
      }
    }
    if (star.size <= 0) throw new Error(`constelación: ${star.id}.size debe ser > 0`);
    if (typeof star.color !== "string" || !HEX_RE.test(star.color)) {
      throw new Error(`constelación: ${star.id}.color inválida (${String(star.color)})`);
    }
  }
  const edges: ConstellationEdge[] = Array.isArray(data.edges) ? data.edges : [];
  for (const edge of edges) {
    if (!ids.has(edge.src) || !ids.has(edge.dst)) {
      throw new Error(`constelación: arista referencial rota ${edge.src} → ${edge.dst}`);
    }
  }
  return {
    note: data.note,
    repo: data.repo,
    schema: data.schema,
    stars: data.stars as ConstellationStar[],
    edges,
  };
}

export function starsByKind(data: ConstellationData): Record<ConstellationKind, ConstellationStar[]> {
  const grouped = {
    chapter: [],
    appendix: [],
    system: [],
    world: [],
    track: [],
  } as unknown as Record<ConstellationKind, ConstellationStar[]>;
  for (const star of data.stars) grouped[star.kind].push(star);
  return grouped;
}

/** #rrggbb → [r, g, b] normalizados 0..1 */
export function hexToRgb(hex: string): [number, number, number] {
  if (!HEX_RE.test(hex)) throw new Error(`hexToRgb: color inválido ${hex}`);
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/**
 * Buffer interleaved para gl.POINTS: [x, y, z, size, r, g, b] por estrella.
 * Orden estable (orden de origen) para diffs y tests deterministas.
 */
export function buildStarBuffer(data: ConstellationData): Float32Array {
  const buffer = new Float32Array(data.stars.length * 7);
  data.stars.forEach((star, i) => {
    const [r, g, b] = hexToRgb(star.color);
    const o = i * 7;
    buffer[o] = star.x;
    buffer[o + 1] = star.y;
    buffer[o + 2] = star.z;
    buffer[o + 3] = star.size;
    buffer[o + 4] = r;
    buffer[o + 5] = g;
    buffer[o + 6] = b;
  });
  return buffer;
}

/** Buffer de aristas [x1,y1,z1,x2,y2,z2] por arista (para gl.LINES). */
export function buildEdgeBuffer(data: ConstellationData): Float32Array {
  const byId = new Map(data.stars.map((s) => [s.id, s]));
  const buffer = new Float32Array(data.edges.length * 6);
  data.edges.forEach((edge, i) => {
    const a = byId.get(edge.src);
    const b = byId.get(edge.dst);
    if (!a || !b) throw new Error(`buildEdgeBuffer: arista rota ${edge.src} → ${edge.dst}`);
    const o = i * 6;
    buffer[o] = a.x;
    buffer[o + 1] = a.y;
    buffer[o + 2] = a.z;
    buffer[o + 3] = b.x;
    buffer[o + 4] = b.y;
    buffer[o + 5] = b.z;
  });
  return buffer;
}

/** Semilla estable por estrella (twinkle) derivada del id. */
export function starSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 0xffffffff;
}

/** Shader canónico de la constelación (WebGL2 / GLSL ES 3.00). */
export const STAR_VERT_GLSL = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPosition;
layout(location = 1) in float aSize;
layout(location = 2) in vec3 aColor;
layout(location = 3) in float aSeed;
uniform mat4 uMvp;
uniform float uTime;
uniform float uPixelRatio;
out vec3 vColor;
out float vTwinkle;
void main() {
  gl_Position = uMvp * vec4(aPosition, 1.0);
  float twinkle = 0.75 + 0.25 * sin(uTime * 1.7 + aSeed * 6.28318);
  vTwinkle = twinkle;
  vColor = aColor;
  gl_PointSize = aSize * uPixelRatio * twinkle * (1.0 + 1.5 / max(gl_Position.w, 0.5));
}`;

export const STAR_FRAG_GLSL = `#version 300 es
precision mediump float;
in vec3 vColor;
in float vTwinkle;
out vec4 fragColor;
void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv);
  if (d > 0.5) discard;
  float glow = smoothstep(0.5, 0.0, d);
  fragColor = vec4(vColor * (0.35 + 0.65 * glow) * vTwinkle, glow);
}`;
