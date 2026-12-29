// Shaders GLSL ES 3.00 como cadenas de texto. Sin ficheros .glsl externos:
// todo el material gráfico viaja en el módulo, sin peticiones de red.

export const OCEAN_VERTEX = `#version 300 es
precision highp float;

in vec3 aPosition;

uniform mat4 uViewProjection;
uniform float uTime;
uniform float uAmplitude;

out vec3 vNormal;
out vec3 vWorld;
out float vHeight;

const int WAVES = 4;
const vec2 W_DIRECTION[WAVES] = vec2[WAVES](
  vec2(1.0, 0.16), vec2(-0.62, 0.79), vec2(0.35, -1.0), vec2(-0.9, -0.34)
);
const float W_FREQUENCY[WAVES] = float[WAVES](0.55, 1.05, 1.85, 2.9);
const float W_SPEED[WAVES] = float[WAVES](1.05, 1.5, 2.05, 2.6);
const float W_WEIGHT[WAVES] = float[WAVES](1.0, 0.55, 0.3, 0.15);

void main() {
  vec3 p = aPosition;
  float height = 0.0;
  vec2 slope = vec2(0.0);

  for (int i = 0; i < WAVES; i++) {
    vec2 dir = normalize(W_DIRECTION[i]);
    float phase = dot(dir, p.xz) * W_FREQUENCY[i] + uTime * W_SPEED[i];
    float amplitude = W_WEIGHT[i] * uAmplitude;
    height += amplitude * sin(phase);
    slope += dir * (amplitude * W_FREQUENCY[i] * cos(phase));
  }

  p.y = height;
  vHeight = height / max(uAmplitude, 0.0001);
  vNormal = normalize(vec3(-slope.x, 1.0, -slope.y));
  vWorld = p;

  gl_Position = uViewProjection * vec4(p, 1.0);
}
`;

export const OCEAN_FRAGMENT = `#version 300 es
precision highp float;

in vec3 vNormal;
in vec3 vWorld;
in float vHeight;

uniform vec3 uEye;
uniform vec3 uSun;
uniform vec3 uDeepColor;
uniform vec3 uShallowColor;
uniform vec3 uFoamColor;

out vec4 outColor;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 view = normalize(uEye - vWorld);
  vec3 light = normalize(uSun);

  float diffuse = max(dot(normal, light), 0.0);
  float specular = pow(max(dot(normal, normalize(light + view)), 0.0), 90.0);
  float fresnel = pow(1.0 - max(dot(normal, view), 0.0), 3.0);
  float crest = smoothstep(0.55, 1.0, vHeight);

  vec3 base = mix(uDeepColor, uShallowColor, diffuse * 0.85 + crest * 0.15);
  vec3 color = base * (0.28 + 0.85 * diffuse);
  color += uFoamColor * (specular * 0.9 + fresnel * 0.35 + crest * 0.28);

  outColor = vec4(color, 1.0);
}
`;

export const GALAXY_VERTEX = `#version 300 es
precision highp float;

in vec3 aPosition;
in vec3 aColor;
in float aSize;
in float aSeed;

uniform mat4 uViewProjection;
uniform float uTime;
uniform float uPixelRatio;

out vec3 vColor;
out float vTwinkle;

void main() {
  vec3 p = aPosition;
  float radius = length(p.xz);

  // Rotación diferencial: el núcleo gira más rápido que los brazos.
  float angle = uTime * (0.42 / (0.55 + radius * 0.2));
  float c = cos(angle);
  float s = sin(angle);
  p.xz = mat2(c, -s, s, c) * p.xz;
  p.y += sin(uTime * 0.7 + aSeed * 6.2831) * 0.06;

  vec4 clip = uViewProjection * vec4(p, 1.0);
  float depth = max(clip.w, 0.001);
  gl_PointSize = clamp(aSize * uPixelRatio * 120.0 / depth, 1.0, 9.0);
  gl_Position = clip;

  vColor = aColor;
  vTwinkle = 0.62 + 0.38 * sin(uTime * 2.6 + aSeed * 40.0);
}
`;

export const GALAXY_FRAGMENT = `#version 300 es
precision highp float;

in vec3 vColor;
in float vTwinkle;

out vec4 outColor;

void main() {
  vec2 offset = gl_PointCoord - vec2(0.5);
  float distance2 = length(offset);
  float alpha = smoothstep(0.5, 0.04, distance2);
  alpha *= alpha;
  outColor = vec4(vColor * vTwinkle, alpha);
}
`;

export const MESH_VERTEX = `#version 300 es
precision highp float;

in vec3 aPosition;
in vec3 aNormal;
in float aFlex;
in float aWave;

uniform mat4 uModel;
uniform mat4 uViewProjection;
uniform float uTime;

out vec3 vNormal;
out vec3 vWorld;

void main() {
  vec3 p = aPosition;

  // Las velas ondean; la lámina de agua sube y baja.
  if (aFlex > 0.001) {
    p.x += sin(uTime * 1.9 + p.y * 0.8 + p.z * 0.6) * aFlex * 0.3;
  }
  if (aWave > 0.001) {
    p.y += (sin(p.x * 0.85 + uTime * 1.25) * 0.12 + sin(p.z * 1.3 - uTime * 1.05) * 0.085) * aWave;
  }

  vec4 world = uModel * vec4(p, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(uModel) * aNormal);

  gl_Position = uViewProjection * world;
}
`;

export const MESH_FRAGMENT = `#version 300 es
precision highp float;

in vec3 vNormal;
in vec3 vWorld;

uniform vec3 uColor;
uniform vec3 uSun;
uniform vec3 uEye;
uniform float uShininess;

out vec4 outColor;

void main() {
  // Iluminación a dos caras: las velas y el agua se ven desde ambos lados.
  vec3 normal = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 light = normalize(uSun);
  vec3 view = normalize(uEye - vWorld);

  float diffuse = max(dot(normal, light), 0.0);
  float sky = 0.5 + 0.5 * normal.y;
  float specular = pow(max(dot(normal, normalize(light + view)), 0.0), max(uShininess, 1.0));
  float rim = pow(1.0 - max(dot(normal, view), 0.0), 3.0);

  vec3 color = uColor * (0.22 + 0.85 * diffuse + 0.22 * sky);
  color += vec3(1.0, 0.97, 0.92) * specular * 0.5;
  color += vec3(0.5, 0.68, 0.95) * rim * 0.32;

  outColor = vec4(color, 1.0);
}
`;
