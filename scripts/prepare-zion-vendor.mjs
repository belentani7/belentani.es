// Publish only the ES module dependency closure used by the static ZION scene.
// The installed, lockfile-pinned Three.js is the sole source of truth.
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { dirname, join, relative, resolve, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const project = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const source = dirname(dirname(require.resolve('three')));
const version = JSON.parse(readFileSync(join(project, 'package.json'), 'utf8')).dependencies.three;
assert.match(version, /^\d+\.\d+\.\d+$/);
assert.equal(JSON.parse(readFileSync(join(source, 'package.json'), 'utf8')).version, version);
const dest = join(project, 'public', 'zion', 'vendor', 'three', version);
const html = readFileSync(join(project, 'public', 'zion', 'hypergl.html'), 'utf8');
assert.ok(html.includes('/zion/vendor/three/' + version + '/build/three.module.js'));
assert.ok(html.includes('/zion/vendor/three/' + version + '/examples/jsm/'));
const seen = new Set();

function publish(modulePath) {
  const full = resolve(source, modulePath);
  const local = relative(source, full);
  assert.ok(local && local !== '..' && !local.startsWith('..' + sep) && !isAbsolute(local));
  assert.ok(local.endsWith('.js'), 'Unexpected renderer dependency: ' + local);
  if (seen.has(local)) return;
  seen.add(local);
  const contents = readFileSync(full, 'utf8');
  // Follow static relative imports and re-exports; bare "three" is the import map.
  for (const match of contents.matchAll(/(?:\bfrom\s*|\bimport\s*)(['"])(\.[^'"\r\n]+)\1/g)) {
    publish(relative(source, resolve(dirname(full), match[2])));
  }
  const output = join(dest, local);
  mkdirSync(dirname(output), { recursive: true });
  // Source maps are deliberately not published (BELENTANI SHIELD).
  writeFileSync(output, contents.replace(/^[ \t]*\/\/[#@]\s*sourceMappingURL=.*$/gm, ''));
}

for (const modulePath of [
  'build/three.module.js',
  'examples/jsm/postprocessing/EffectComposer.js',
  'examples/jsm/postprocessing/RenderPass.js',
  'examples/jsm/postprocessing/UnrealBloomPass.js',
  'examples/jsm/postprocessing/ShaderPass.js',
  'examples/jsm/postprocessing/OutputPass.js',
  'examples/jsm/environments/RoomEnvironment.js',
]) publish(modulePath);
copyFileSync(join(source, 'LICENSE'), join(dest, 'LICENSE'));
console.log('[ZION] Published Three.js ' + version + ': ' + seen.size + ' local modules.');
