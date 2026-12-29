/** WebGL app entrypoint — sub-app estática de belentani.es/webgl */
import { Fallback } from './engine/fallback.js';
import { Renderer } from './engine/renderer.js';
import { Scene } from './engine/scene.js';
import { Ocean } from './demos/ocean.js';
import { Galaxy } from './demos/galaxy.js';
import { Catamaran } from './demos/catamaran.js';

const canvas = document.getElementById('webgl-canvas');
const sceneSelect = document.getElementById('scene-select');
const pauseBtn = document.getElementById('pause-btn');
const qualitySelect = document.getElementById('quality-select');
const fpsEl = document.getElementById('fps');

let renderer = null;
let scene = null;
let demo = null;
let animationId = null;
let lastTime = 0;

const demos = {
  ocean: Ocean,
  galaxy: Galaxy,
  catamaran: Catamaran,
};

function init() {
  const gl = canvas.getContext('webgl2', { antialias: true });
  if (!gl) {
    document.body.appendChild(new Fallback().element());
    return;
  }
  renderer = new Renderer(gl);
  scene = new Scene(renderer);
  loadDemo(sceneSelect.value || 'ocean');
  sceneSelect.addEventListener('change', (e) => loadDemo(e.target.value));
  pauseBtn.addEventListener('click', () => { renderer.togglePause(); });
  qualitySelect.addEventListener('change', (e) => { renderer.setQuality(e.target.value); });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); renderer.togglePause(); }
    if (e.key === '1') { sceneSelect.value = 'ocean'; sceneSelect.dispatchEvent(new Event('change')); }
    if (e.key === '2') { sceneSelect.value = 'galaxy'; sceneSelect.dispatchEvent(new Event('change')); }
    if (e.key === '3') { sceneSelect.value = 'catamaran'; sceneSelect.dispatchEvent(new Event('change')); }
  });
  animate();
}

function loadDemo(name) {
  if (demo) demo.destroy();
  const DemoClass = demos[name] || demos.ocean;
  demo = new DemoClass(renderer, scene);
  demo.init();
}

function animate(now = 0) {
  animationId = requestAnimationFrame(animate);
  const dt = lastTime ? now - lastTime : 16;
  lastTime = now;
  if (!renderer.isPaused()) {
    scene.update(dt / 1000);
    demo.update(dt / 1000);
  }
  renderer.render(scene, demo);
  fpsEl.textContent = Math.round(renderer.getFPS());
}

init();
