import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execSync('cargo build --release -p minfigma-napi', { cwd: root, stdio: 'inherit' });

const ext = process.platform === 'win32' ? 'dll' : process.platform === 'darwin' ? 'dylib' : 'so';
const prefix = process.platform === 'win32' ? '' : 'lib';
const built = path.join(root, 'target', 'release', `${prefix}minfigma_napi.${ext}`);
const destDir = path.join(root, 'apps', 'desktop', 'native');
const dest = path.join(destDir, 'minfigma.node');

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(built, dest);
console.log(`Copied native N-API addon -> ${path.relative(root, dest)}`);
