#!/usr/bin/env node
// `npm run dev:demo` — runs the app with fake data for screen recordings.
//
// Starts the demo backend (in-memory MongoDB, see apps/backend/src/demo) and
// the frontend in Vite "demo" mode, on their own ports so the real app can
// stay open. Both children get a minimal environment: nothing from your shell
// (e.g. an exported MONGODB_URI) leaks into them.
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const configPath = join(root, 'demo.config.local.json');
const examplePath = join(root, 'demo.config.example.json');

if (!existsSync(configPath)) {
  copyFileSync(examplePath, configPath);
  console.log(
    '[demo] created demo.config.local.json from the example — edit it with your values.',
  );
}
const config = JSON.parse(readFileSync(configPath, 'utf8'));
const { frontend: frontendPort, backend: backendPort } = config.ports;
const apiUrl = `http://localhost:${backendPort}`;

// Only what the toolchain needs to run. No app secrets, no DB settings.
const baseEnv = Object.fromEntries(
  ['PATH', 'HOME', 'USER', 'SHELL', 'TMPDIR', 'LANG', 'TERM', 'TZ']
    .filter((k) => process.env[k] !== undefined)
    .map((k) => [k, process.env[k]]),
);
for (const [k, v] of Object.entries(process.env)) {
  if (k.startsWith('MONGOMS_')) baseEnv[k] = v; // mongodb-memory-server tuning
}

const require = createRequire(import.meta.url);
const children = [];

const run = (name, args, cwd, env) => {
  const child = spawn(process.execPath, args, {
    cwd,
    env: { ...baseEnv, ...env },
    stdio: 'inherit',
  });
  child.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[demo] ${name} exited with code ${code}`);
    }
    shutdown(code ?? 0);
  });
  children.push(child);
};

let stopping = false;
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const c of children) if (c.exitCode === null) c.kill('SIGTERM');
  setTimeout(() => process.exit(code), 500);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

run(
  'backend',
  [
    '-r',
    require.resolve('ts-node/register/transpile-only'),
    'src/demo/main.demo.ts',
  ],
  join(root, 'apps/backend'),
  { DEMO_MODE: 'true', DEMO_CONFIG_PATH: configPath, NODE_ENV: 'development' },
);

run(
  'frontend',
  [
    join(dirname(require.resolve('vite/package.json')), 'bin/vite.js'),
    '--mode',
    'demo',
    '--port',
    String(frontendPort),
    '--strictPort',
  ],
  join(root, 'apps/frontend'),
  {
    VITE_API_URL: apiUrl,
    VITE_PROFILE_NAME: config.profile.displayName,
    VITE_PROFILE_GITHUB: config.profile.github,
    VITE_COP_PER_USD: String(config.currency.copPerUsd),
    VITE_DEMO_EMAIL: config.profile.email,
    VITE_DEMO_PASSWORD: config.login.password,
  },
);

console.log(`[demo] open http://localhost:${frontendPort}  (API ${apiUrl})`);
