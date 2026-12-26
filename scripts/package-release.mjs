import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archMap = {
  x64: 'x86_64',
  arm64: 'aarch64',
};
const targetArch = archMap[process.arch];
if (!targetArch || process.platform !== 'linux') {
  console.error(`Unsupported platform/arch for release packaging: ${process.platform}/${process.arch}`);
  process.exit(1);
}

const archiveName = `min-figma-linux-${targetArch}.tar.gz`;
const releaseDir = path.join(root, 'dist-release');
const stageDir = path.join(releaseDir, 'stage');
const desktopStage = path.join(stageDir, 'desktop');

const run = (cmd) => execSync(cmd, { cwd: root, stdio: 'inherit' });

console.log('1/5 Building minfigma-cli release binary...');
run('cargo build --release -p minfigma-cli');

console.log('2/5 Building native N-API addon...');
run('npm run build:native');

console.log('3/5 Building desktop app...');
run('npm run build:desktop');

const electronDist = path.join(root, 'node_modules', 'electron', 'dist');
if (!fs.existsSync(path.join(electronDist, 'electron'))) {
  console.log('Downloading Electron runtime binary...');
  run('node node_modules/electron/install.js');
}

console.log('4/5 Staging self-contained bundle...');
fs.rmSync(stageDir, { recursive: true, force: true });
fs.mkdirSync(desktopStage, { recursive: true });

fs.copyFileSync(
  path.join(root, 'target', 'release', 'min-figma'),
  path.join(stageDir, 'min-figma'),
);
fs.chmodSync(path.join(stageDir, 'min-figma'), 0o755);

const desktopPkg = JSON.parse(
  fs.readFileSync(path.join(root, 'apps', 'desktop', 'package.json'), 'utf8'),
);
fs.writeFileSync(
  path.join(desktopStage, 'package.json'),
  JSON.stringify(
    {
      name: desktopPkg.name,
      version: desktopPkg.version,
      private: true,
      type: desktopPkg.type,
      main: desktopPkg.main,
    },
    null,
    2,
  ) + '\n',
);

fs.cpSync(path.join(root, 'apps', 'desktop', 'dist'), path.join(desktopStage, 'dist'), {
  recursive: true,
});
fs.cpSync(
  path.join(root, 'apps', 'desktop', 'dist-electron'),
  path.join(desktopStage, 'dist-electron'),
  { recursive: true },
);
fs.cpSync(path.join(root, 'apps', 'desktop', 'native'), path.join(desktopStage, 'native'), {
  recursive: true,
});
fs.cpSync(electronDist, path.join(desktopStage, 'runtime'), {
  recursive: true,
  verbatimSymlinks: true,
});

console.log(`5/5 Creating ${archiveName} and SHA-256 checksum...`);
const archivePath = path.join(releaseDir, archiveName);
fs.rmSync(archivePath, { force: true });
execSync(`tar -czf "${archivePath}" -C "${stageDir}" .`, { stdio: 'inherit' });

const hash = crypto.createHash('sha256').update(fs.readFileSync(archivePath)).digest('hex');
fs.writeFileSync(`${archivePath}.sha256`, `${hash}  ${archiveName}\n`);

fs.rmSync(stageDir, { recursive: true, force: true });
console.log(`Created ${path.relative(root, archivePath)} (${hash})`);
