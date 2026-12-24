import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { validateRendererStack, readTailwindOverrides } from './check-renderer-stack.mjs';

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

const workspace = readTailwindOverrides(readFileSync(new URL('../pnpm-workspace.yaml', import.meta.url), 'utf8'));
const locked = readTailwindOverrides(readFileSync(new URL('../pnpm-lock.yaml', import.meta.url), 'utf8'));

function changed(edit) {
  const copy = structuredClone(manifest);
  const overrides = { ...workspace };
  edit(copy, overrides);
  return validateRendererStack(copy, overrides);
}

test('current Next.js, React, R3F and Tailwind versions are compatible', () => {
  assert.deepEqual(validateRendererStack(manifest, workspace), []);
});

test('rejects React 18 / Fiber 8 under Next.js 15 App Router', () => {
  const errors = changed((p) => {
    p.dependencies.react = '18.3.1';
    p.dependencies['react-dom'] = '18.3.1';
    p.dependencies['@react-three/fiber'] = '8.16.0';
    p.dependencies['@react-three/drei'] = '9.100.0';
    p.devDependencies['@types/react'] = '18.3.3';
    p.devDependencies['@types/react-dom'] = '18.3.0';
  });
  assert.ok(errors.some((message) => message.includes('Fiber 8 crashes')));
});

test('rejects mismatched Tailwind internal package overrides', () => {
  const errors = changed((_p, overrides) => {
    overrides['@tailwindcss/oxide'] = '4.0.0';
    overrides['@tailwindcss/node'] = '4.0.0';
  });
  assert.ok(errors.some((message) => message.includes('@tailwindcss/oxide')));
  assert.ok(errors.some((message) => message.includes('@tailwindcss/node')));
});

test('rejects React mismatched to react-dom and TypeScript declarations', () => {
  const errors = changed((p) => {
    p.dependencies['react-dom'] = '18.3.1';
    p.devDependencies['@types/react'] = '18.3.3';
  });
  assert.ok(errors.some((message) => message.includes('react and react-dom')));
  assert.ok(errors.some((message) => message.includes('@types/react')));
});

test('rejects missing pinned dependency versions', () => {
  const errors = changed((p) => {
    p.dependencies.next = '^15.5.28';
  });
  assert.ok(errors.some((message) => message.includes('next must be pinned')));
});

test('workspace Tailwind overrides match the frozen lockfile', () => {
  assert.deepEqual(workspace, locked);
});

test('rejects missing and malformed overrides rather than bypassing the gate', () => {
  assert.throws(() => readTailwindOverrides('packages:\n  - "."\n'), /overrides/);
  assert.throws(() => readTailwindOverrides("overrides:\n  '@tailwindcss/oxide': ^4.3.3\n"), /non-exact/);
  assert.throws(() => readTailwindOverrides("overrides:\n  '@tailwindcss/oxide': 4.3.3\n  '@tailwindcss/oxide': 4.3.3\n"), /Duplicate/);
  assert.ok(validateRendererStack(manifest, {}).some(message => message.includes('@tailwindcss/oxide')));
});
