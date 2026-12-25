import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
fs.mkdirSync(path.join(dir, 'dist-electron'), { recursive: true });

await esbuild.build({
  entryPoints: [path.join(dir, 'electron', 'main.ts')],
  outfile: path.join(dir, 'dist-electron', 'main.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['electron', '*.node'],
  sourcemap: false,
});

await esbuild.build({
  entryPoints: [path.join(dir, 'electron', 'preload.ts')],
  outfile: path.join(dir, 'dist-electron', 'preload.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  external: ['electron'],
  sourcemap: false,
});

console.log('Built Electron main.cjs and preload.cjs');
