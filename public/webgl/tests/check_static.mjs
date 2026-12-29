import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const base = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const required = [
  'index.html',
  'app.js',
  'styles.css',
  'engine/math.js',
  'engine/gl.js',
  'engine/renderer.js',
  'engine/scene.js',
  'engine/shaders.js',
  'engine/fallback.js',
  'engine/registry.js',
  'demos/ocean.js',
  'demos/galaxy.js',
  'demos/catamaran.js',
];

let ok = true;
for (const rel of required) {
  const p = resolve(base, rel);
  if (!existsSync(p)) { console.error('MISSING:', rel); ok = false; } else { console.log('OK:', rel); }
}

for (const f of ['index.html', 'app.js', 'styles.css']) {
  const content = readFileSync(resolve(base, f), 'utf8');
  if (/https?:\/\//.test(content)) {
    console.error('ERROR:', f, 'contiene URLs externas');
    ok = false;
  }
}

const html = readFileSync(resolve(base, 'index.html'), 'utf8');
if (/<script[^>]*>[^<]*<\/script>/.test(html)) {
  console.error('ERROR: index.html tiene script inline');
  ok = false;
}

const appContent = readFileSync(resolve(base, 'app.js'), 'utf8');
const imports = appContent.match(/from ['"]([^'"]+)['"]/g) || [];
for (const imp of imports) {
  const path = imp.replace(/from ['"](.+)['"]/, '$1');
  const target = resolve(base, path);
  if (!existsSync(target)) { console.error('IMPORTE NO ENCONTRADO:', path); ok = false; }
}

console.log(ok ? 'CHECK_ESTATICO: OK' : 'CHECK_ESTATICO: FALLO');
process.exit(ok ? 0 : 1);
