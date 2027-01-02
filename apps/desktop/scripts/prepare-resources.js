#!/usr/bin/env node
// Builds the backend into a single CommonJS bundle with esbuild (no
// node_modules copy needed, except for bcrypt which is a native addon
// esbuild can't inline), builds the frontend, and stages both into
// apps/desktop/resources/ so electron-builder can bundle them as
// extraResources (see electron-builder.yml). Run via `npm run package:mac`.
//
// Remote mode: with EXPENSE_TRACKER_API_URL set (e.g. the Render backend), the
// frontend is built against that URL and no backend or .env is packaged; the
// app then skips starting a local backend (see resources/app-config.json).
// The variable can live in apps/desktop/.env (git-ignored); a value in the
// shell wins, and EXPENSE_TRACKER_API_URL=local forces the fully local app.
'use strict';
const { execSync } = require('node:child_process');
const { parseEnv } = require('node:util');
const esbuild = require('esbuild');
const fs = require('node:fs');
const path = require('node:path');

const desktopDir = __dirname.endsWith('scripts') ? path.join(__dirname, '..') : __dirname;
const repoRoot = path.join(desktopDir, '..', '..');
const backendDir = path.join(repoRoot, 'apps', 'backend');
const frontendDir = path.join(repoRoot, 'apps', 'frontend');
const resourcesDir = path.join(desktopDir, 'resources');

const desktopEnvPath = path.join(desktopDir, '.env');
const desktopEnv = fs.existsSync(desktopEnvPath)
  ? parseEnv(fs.readFileSync(desktopEnvPath, 'utf8'))
  : {};
const apiUrlSetting =
  process.env.EXPENSE_TRACKER_API_URL ?? desktopEnv.EXPENSE_TRACKER_API_URL;
const remoteApiUrl = apiUrlSetting && apiUrlSetting !== 'local' ? apiUrlSetting : null;

function run(cmd, cwd, env = process.env) {
  console.log(`$ ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit', env });
}

function rmrf(p) {
  fs.rmSync(p, { recursive: true, force: true });
}

function copyDir(from, to) {
  fs.cpSync(from, to, { recursive: true });
}

console.log('› Staging resources/backend');
rmrf(path.join(resourcesDir, 'backend'));
fs.mkdirSync(path.join(resourcesDir, 'backend'), { recursive: true });
fs.writeFileSync(
  path.join(resourcesDir, 'app-config.json'),
  JSON.stringify({ apiUrl: remoteApiUrl }, null, 2) + '\n',
);

if (remoteApiUrl) {
  console.log(`› Remote mode: building the frontend against ${remoteApiUrl} (no local backend, no .env)`);
  run('npm run build --workspace=apps/frontend', repoRoot, { ...process.env, VITE_API_URL: remoteApiUrl });
  stageFrontend();
  console.log('✓ Resources staged (remote mode)');
  process.exit(0);
}

console.log('› Building backend (nest build / tsc — must run before bundling: esbuild alone');
console.log('  does not support emitDecoratorMetadata, which Nest DI relies on)');
run('npm run build --workspace=apps/backend', repoRoot);

console.log('› Building frontend');
run('npm run build --workspace=apps/frontend', repoRoot);

console.log('› Bundling the compiled backend (dist/main.js) into a single file with esbuild');
// Bundles already-compiled JS, not the .ts sources: esbuild doesn't support
// emitDecoratorMetadata, which Nest's dependency injection relies on, so the
// decorator-aware compile must happen via tsc (nest build) first.
esbuild.buildSync({
  entryPoints: [path.join(backendDir, 'dist', 'main.js')],
  bundle: true,
  platform: 'node',
  target: 'node22',
  format: 'cjs',
  outfile: path.join(resourcesDir, 'backend', 'main.js'),
  external: [
    // Native addon: must stay a real runtime dependency instead of being inlined.
    'bcrypt',
    // Optional Nest peer packages this app never installs or uses; Nest's
    // own code requires them lazily behind feature checks that never run.
    '@nestjs/microservices',
    '@nestjs/microservices/microservices-module',
    '@nestjs/websockets/socket-module',
    'class-transformer/storage',
  ],
  logLevel: 'info',
});

console.log('› Copying bcrypt (native addon, cannot be bundled)');
// electron-builder's extraResources silently drops any directory literally
// named node_modules, so this is staged under a different name; src/main.js
// points NODE_PATH at it (as native-deps/node_modules) so plain `require`
// resolution still finds it at runtime.
const nativeDepsDir = path.join(resourcesDir, 'backend', 'native-deps', 'node_modules');
fs.mkdirSync(nativeDepsDir, { recursive: true });
// bcrypt loads its prebuilt .node binary through node-gyp-build at runtime.
for (const dep of ['bcrypt', 'node-gyp-build']) {
  copyDir(path.join(repoRoot, 'node_modules', dep), path.join(nativeDepsDir, dep));
}

const backendEnvPath = path.join(backendDir, '.env');
if (!fs.existsSync(backendEnvPath)) {
  throw new Error(`Missing ${backendEnvPath} — the packaged app needs your real backend .env`);
}
fs.copyFileSync(backendEnvPath, path.join(resourcesDir, 'backend', '.env'));

stageFrontend();

console.log('✓ Resources staged');

function stageFrontend() {
  console.log('› Staging resources/frontend-dist');
  rmrf(path.join(resourcesDir, 'frontend-dist'));
  copyDir(path.join(frontendDir, 'dist'), path.join(resourcesDir, 'frontend-dist'));
}
