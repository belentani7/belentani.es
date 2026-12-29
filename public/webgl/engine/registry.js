// Registro de escenas y parser de parámetros. Lógica pura: se puede probar sin WebGL.

import { QUALITY_LEVELS } from './renderer.js';

const registry = new Map();

const ID_PATTERN = /^[a-z][a-z0-9-]{0,23}$/;

export function registerScene(definition) {
  if (!definition || typeof definition !== 'object') {
    throw new TypeError('registerScene: se espera un objeto de escena');
  }
  const id = String(definition.id || '').trim().toLowerCase();
  if (!ID_PATTERN.test(id)) {
    throw new TypeError(`registerScene: id no válido (${JSON.stringify(definition.id)})`);
  }
  if (typeof definition.create !== 'function') {
    throw new TypeError(`registerScene: la escena "${id}" necesita una función create()`);
  }
  const entry = {
    ...definition,
    id,
    title: definition.title || id,
    description: definition.description || '',
    alt: definition.alt || '',
    order: Number.isFinite(definition.order) ? definition.order : registry.size + 1,
  };
  registry.set(id, entry);
  return entry;
}

export function listScenes() {
  return [...registry.values()].sort((a, b) => a.order - b.order).map((scene) => ({ ...scene }));
}

export function getScene(id) {
  const key = String(id || '').trim().toLowerCase();
  return registry.has(key) ? { ...registry.get(key) } : null;
}

export function hasScene(id) {
  return registry.has(String(id || '').trim().toLowerCase());
}

export function openScene(id, context = {}) {
  const definition = getScene(id);
  if (!definition) {
    throw new Error(`openScene: escena desconocida "${id}"`);
  }
  const original = registry.get(definition.id);
  const instance = original.create(context);
  if (!instance || typeof instance.render !== 'function') {
    throw new TypeError(`openScene: la escena "${definition.id}" no devolvió una instancia con render()`);
  }
  return { definition, instance };
}

export function clearScenes() {
  registry.clear();
}

// Acepta '?scene=galaxy&quality=eco', '#galaxy', '#/galaxy?quality=eco' o 'galaxy'.
export function parseQuery(input, options = {}) {
  const scenes = Array.isArray(options.scenes) && options.scenes.length ? options.scenes : listScenes().map((scene) => scene.id);
  const qualities = Array.isArray(options.qualities) && options.qualities.length ? options.qualities : QUALITY_LEVELS;
  const defaultScene = scenes.includes(options.defaultScene) ? options.defaultScene : scenes[0] || '';
  const defaultQuality = qualities.includes(options.defaultQuality) ? options.defaultQuality : 'auto';

  const result = {
    scene: defaultScene,
    quality: defaultQuality,
    paused: false,
    requestedScene: '',
  };

  const raw = String(input === undefined || input === null ? '' : input).trim();
  if (!raw) return result;

  const cleaned = raw.replace(/^#\/?/, '').replace(/^\?/, '');
  if (!cleaned) return result;

  const [pathPart, queryPart] = cleaned.includes('?') ? cleaned.split('?') : [cleaned, ''];
  const loose = pathPart.split('/').filter(Boolean)[0] || '';
  const pairs = [`scene=${loose}`, ...(queryPart ? queryPart.split('&') : [])];

  for (const pair of pairs) {
    if (!pair) continue;
    const [rawKey, rawValue = ''] = pair.split('=');
    const key = rawKey.trim().toLowerCase();
    const value = decodeURIComponent(rawValue.trim().replace(/\+/g, ' ')).toLowerCase();
    if (key === 'scene') {
      result.requestedScene = value;
      if (scenes.includes(value)) result.scene = value;
    } else if (key === 'quality' || key === 'calidad') {
      if (qualities.includes(value)) result.quality = value;
    } else if (key === 'paused' || key === 'pausa') {
      result.paused = value === '1' || value === 'true' || value === 'si';
    }
  }

  return result;
}
