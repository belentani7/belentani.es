import * as THREE from 'three';
import { bootShell, markReady, prefersReducedMotion, supportsWebGL2 } from './shell';
import { t } from './i18n';

type NodeDef = { id: string; name: string };

/**
 * Nombres tomados del archivo JUDAS (BELENTANI_HTML_INDIVIDUALES.zip, 11 capitulos).
 * El mapa muestra 9 de ellos; no se inventa ningun capitulo.
 */
const NODES: readonly NodeDef[] = [
  { id: 'espejo', name: 'Espejo' },
  { id: 'mascara', name: 'Máscara' },
  { id: 'llave', name: 'Llave' },
  { id: 'corazon', name: 'Corazón' },
  { id: 'pendrive', name: 'Pendrive' },
  { id: 'planeta-rojo', name: 'Planeta Rojo' },
  { id: 'amapola', name: 'Amapola' },
  { id: 'sangre', name: 'Sangre' },
  { id: 'ojo', name: 'Ojo' },
];

const DPR_CAP = 2;
const RING_RADIUS = 12;

/** PRNG determinista: mismo mapa en cada carga y en cada navegador. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261206);

type NodeLayout = { index: number; def: NodeDef; x: number; y: number; z: number };

function layoutNodes(): NodeLayout[] {
  const step = (Math.PI * 2) / NODES.length;
  return NODES.map((def, index) => {
    const angle = step * index + (rand() - 0.5) * 0.28;
    const radius = RING_RADIUS + (rand() - 0.5) * 2.4;
    return {
      index,
      def,
      x: Math.cos(angle) * radius,
      y: (rand() - 0.5) * 3.2,
      z: Math.sin(angle) * radius,
    };
  });
}

const LAYOUT = layoutNodes();

/* ------------------------------------------------------------------ */
/* Lista accesible (funciona sin WebGL)                                */
/* ------------------------------------------------------------------ */

function buildNodeList(onSelect: (index: number) => void): HTMLButtonElement[] {
  const host = document.querySelector<HTMLUListElement>('#nodes');
  if (!host) return [];

  host.textContent = '';
  const buttons: HTMLButtonElement[] = [];

  for (const node of LAYOUT) {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'node';
    button.setAttribute('aria-pressed', 'false');
    button.dataset.index = String(node.index);

    const idx = document.createElement('span');
    idx.className = 'node__index';
    idx.textContent = String(node.index + 1).padStart(2, '0');

    const name = document.createElement('span');
    name.className = 'node__name';
    name.textContent = node.def.name;

    button.append(idx, name);
    button.addEventListener('click', () => onSelect(node.index));
    li.appendChild(button);
    host.appendChild(li);
    buttons.push(button);
  }

  return buttons;
}

function setActive(buttons: HTMLButtonElement[], index: number): void {
  buttons.forEach((button) => {
    button.setAttribute('aria-pressed', String(Number(button.dataset.index) === index));
  });
  const label = document.querySelector<HTMLElement>('#hud-active');
  if (label) {
    label.textContent = `${t('universe.active')} · ${String(index + 1).padStart(2, '0')} ${LAYOUT[index].def.name}`;
  }
}

/* ------------------------------------------------------------------ */
/* Textura de halo generada en canvas (sin assets externos)            */
/* ------------------------------------------------------------------ */

function glowTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ------------------------------------------------------------------ */
/* Escena WebGL2                                                       */
/* ------------------------------------------------------------------ */

type SelectionApi = { select: (index: number) => void };

function initWebGL(canvas: HTMLCanvasElement, buttons: HTMLButtonElement[], api: SelectionApi): void {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  const halo = glowTexture();

  // --- estrellas de fondo ---
  const starCount = 3400;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const color = new THREE.Color();

  for (let i = 0; i < starCount; i += 1) {
    const radius = 48 + rand() * 90;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = radius * Math.cos(phi) * 0.6;
    starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

    const tint = rand();
    if (tint > 0.86) color.setHex(0xff5c8a);
    else if (tint > 0.7) color.setHex(0xe8c67a);
    else if (tint > 0.55) color.setHex(0x8fb7ff);
    else color.setHex(0xffffff);
    starColors[i * 3] = color.r;
    starColors[i * 3 + 1] = color.g;
    starColors[i * 3 + 2] = color.b;
  }

  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const stars = new THREE.Points(
    starGeometry,
    new THREE.PointsMaterial({
      size: 0.9,
      sizeAttenuation: true,
      vertexColors: true,
      map: halo,
      alphaTest: 0.02,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  scene.add(stars);

  // --- nodos ---
  const nodeMeshes: THREE.Mesh[] = [];
  const nodeHalo: THREE.Sprite[] = [];
  const nodeGeometry = new THREE.IcosahedronGeometry(0.42, 1);

  for (const node of LAYOUT) {
    const material = new THREE.MeshBasicMaterial({ color: 0xff5c8a });
    const mesh = new THREE.Mesh(nodeGeometry, material);
    mesh.position.set(node.x, node.y, node.z);
    mesh.userData.index = node.index;
    scene.add(mesh);
    nodeMeshes.push(mesh);

    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: halo,
        color: 0xff5c8a,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    sprite.position.copy(mesh.position);
    sprite.scale.setScalar(4.2);
    scene.add(sprite);
    nodeHalo.push(sprite);
  }

  // --- enlaces entre nodos consecutivos ---
  const linkPoints: number[] = [];
  for (let i = 0; i < LAYOUT.length; i += 1) {
    const a = LAYOUT[i];
    const b = LAYOUT[(i + 1) % LAYOUT.length];
    linkPoints.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const linkGeometry = new THREE.BufferGeometry();
  linkGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linkPoints, 3));
  const links = new THREE.LineSegments(
    linkGeometry,
    new THREE.LineBasicMaterial({ color: 0x8fb7ff, transparent: true, opacity: 0.18 }),
  );
  scene.add(links);

  // --- camara orbital ---
  const cameraState = {
    azimuth: 0.6,
    elevation: 0.22,
    radius: 30,
    targetAzimuth: 0.6,
    targetElevation: 0.22,
    targetRadius: 30,
  };

  function applyCamera(): void {
    cameraState.azimuth += (cameraState.targetAzimuth - cameraState.azimuth) * 0.08;
    cameraState.elevation += (cameraState.targetElevation - cameraState.elevation) * 0.08;
    cameraState.radius += (cameraState.targetRadius - cameraState.radius) * 0.08;

    const cosEl = Math.cos(cameraState.elevation);
    camera.position.set(
      Math.cos(cameraState.azimuth) * cameraState.radius * cosEl,
      Math.sin(cameraState.elevation) * cameraState.radius,
      Math.sin(cameraState.azimuth) * cameraState.radius * cosEl,
    );
    camera.lookAt(0, 0, 0);
  }

  let active = -1;

  function select(index: number): void {
    active = index;
    const node = LAYOUT[index];
    cameraState.targetAzimuth = Math.atan2(node.z, node.x);
    cameraState.targetRadius = 17;
    cameraState.targetElevation = Math.max(-0.5, Math.min(0.5, node.y / 12));

    nodeMeshes.forEach((mesh, i) => {
      const material = mesh.material as THREE.MeshBasicMaterial;
      material.color.setHex(i === index ? 0xe8c67a : 0xff5c8a);
      mesh.scale.setScalar(i === index ? 2.1 : 1);
      const sprite = nodeHalo[i];
      const spriteMaterial = sprite.material as THREE.SpriteMaterial;
      spriteMaterial.color.setHex(i === index ? 0xe8c67a : 0xff5c8a);
      spriteMaterial.opacity = i === index ? 0.95 : 0.5;
      sprite.scale.setScalar(i === index ? 6.4 : 4.2);
    });

    setActive(buttons, index);
  }

  // --- puntero ---
  const pointer = { down: false, x: 0, y: 0, moved: 0 };
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  canvas.addEventListener('pointerdown', (event) => {
    pointer.down = true;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.moved = 0;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointer.down) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.moved += Math.abs(dx) + Math.abs(dy);
    cameraState.targetAzimuth -= dx * 0.005;
    cameraState.targetElevation = Math.max(
      -1.2,
      Math.min(1.2, cameraState.targetElevation + dy * 0.004),
    );
  });

  canvas.addEventListener('pointerup', (event) => {
    pointer.down = false;
    if (pointer.moved > 8) return;

    const rect = canvas.getBoundingClientRect();
    ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(nodeMeshes, false);
    const hit = hits[0];
    if (hit) {
      const index = hit.object.userData.index;
      if (typeof index === 'number') select(index);
    }
  });

  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      cameraState.targetRadius = Math.max(9, Math.min(62, cameraState.targetRadius + event.deltaY * 0.02));
    },
    { passive: false },
  );

  // --- tamano ---
  function resize(): void {
    const parent = canvas.parentElement;
    if (!parent) return;
    const width = Math.max(1, parent.clientWidth);
    const height = Math.max(1, parent.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, DPR_CAP));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
  } else {
    window.addEventListener('resize', resize);
  }
  resize();

  // --- bucle ---
  const reduced = prefersReducedMotion();
  let running = true;
  let frames = 0;
  let lastFpsAt = performance.now();
  let lastFrameAt = performance.now();

  const fpsNode = document.querySelector<HTMLElement>('#hud-fps');
  const dprNode = document.querySelector<HTMLElement>('#hud-dpr');
  const qualityNode = document.querySelector<HTMLElement>('#hud-quality');

  if (dprNode) dprNode.textContent = renderer.getPixelRatio().toFixed(1);
  if (qualityNode) qualityNode.textContent = reduced ? 'static' : 'auto';

  function frame(now: number): void {
    if (!running) return;
    const delta = Math.min(0.05, (now - lastFrameAt) / 1000);
    lastFrameAt = now;

    if (!reduced) {
      stars.rotation.y += delta * 0.012;
      links.rotation.y = stars.rotation.y * 0.4;
      if (active < 0) cameraState.targetAzimuth += delta * 0.045;
    }

    applyCamera();
    renderer.render(scene, camera);

    frames += 1;
    if (now - lastFpsAt >= 500) {
      const fps = Math.round((frames * 1000) / (now - lastFpsAt));
      if (fpsNode) fpsNode.textContent = String(fps);
      frames = 0;
      lastFpsAt = now;
    }

    requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
      return;
    }
    if (!running) {
      running = true;
      lastFrameAt = performance.now();
      lastFpsAt = performance.now();
      frames = 0;
      requestAnimationFrame(frame);
    }
  });

  api.select = select;
  select(0);
  requestAnimationFrame(frame);
  markReady({ webgl2: true, nodes: NODES.length });
}

/* ------------------------------------------------------------------ */
/* Mapa 2D equivalente (sin WebGL2)                                    */
/* ------------------------------------------------------------------ */

function initCanvas2D(canvas: HTMLCanvasElement, buttons: HTMLButtonElement[], api: SelectionApi): void {
  const probe = canvas.getContext('2d');
  if (!probe) {
    markReady({ webgl2: false, nodes: NODES.length });
    return;
  }
  const ctx: CanvasRenderingContext2D = probe;

  const fallback = document.querySelector<HTMLElement>('#fallback');
  if (fallback) fallback.hidden = false;

  let active = 0;

  function project(node: NodeLayout, width: number, height: number): { x: number; y: number } {
    const scale = Math.min(width, height) * 0.034;
    return {
      x: width / 2 + node.x * scale,
      y: height / 2 + node.z * scale * 0.62 - node.y * scale * 0.5,
    };
  }

  function draw(): void {
    const parent = canvas.parentElement;
    const width = parent ? parent.clientWidth : 800;
    const height = parent ? parent.clientHeight : 500;
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < 420; i += 1) {
      const x = rand() * width;
      const y = rand() * height;
      const alpha = 0.15 + rand() * 0.55;
      ctx.fillStyle = `rgba(244,241,234,${alpha.toFixed(3)})`;
      ctx.fillRect(x, y, 1.1, 1.1);
    }

    ctx.strokeStyle = 'rgba(143,183,255,0.22)';
    ctx.lineWidth = 1;
    for (let i = 0; i < LAYOUT.length; i += 1) {
      const a = project(LAYOUT[i], width, height);
      const b = project(LAYOUT[(i + 1) % LAYOUT.length], width, height);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    for (const node of LAYOUT) {
      const { x, y } = project(node, width, height);
      const isActive = node.index === active;
      ctx.beginPath();
      ctx.arc(x, y, isActive ? 7 : 4, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? '#e8c67a' : '#ff5c8a';
      ctx.fill();

      ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = isActive ? '#f4f1ea' : 'rgba(169,163,181,0.9)';
      ctx.fillText(`${String(node.index + 1).padStart(2, '0')} ${node.def.name}`, x + 10, y + 4);
    }
  }

  function select(index: number): void {
    active = index;
    setActive(buttons, index);
    draw();
  }

  api.select = select;
  window.addEventListener('resize', draw);
  select(0);
  markReady({ webgl2: false, nodes: NODES.length });
}

/* ------------------------------------------------------------------ */

function main(): void {
  bootShell('universe');

  const canvas = document.querySelector<HTMLCanvasElement>('#sky');
  const api: SelectionApi = { select: () => undefined };
  const buttons = buildNodeList((index) => api.select(index));

  if (!canvas) {
    markReady({ webgl2: false, nodes: NODES.length });
    return;
  }

  if (supportsWebGL2()) {
    try {
      initWebGL(canvas, buttons, api);
      return;
    } catch (error) {
      // Si el contexto falla en tiempo de ejecucion, caemos al mapa 2D en vez de dejar la pagina vacia.
      console.error('WebGL2 no disponible en ejecucion, usando mapa 2D', error);
    }
  }

  initCanvas2D(canvas, buttons, api);
}

main();
