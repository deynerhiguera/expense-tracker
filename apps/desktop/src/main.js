// Electron shell for the expense tracker.
//
// Boots the real NestJS backend (apps/backend/dist/main.js) as a child
// process against the real .env (Atlas URI, real admin account), serves the
// already-built frontend (apps/frontend/dist) over a local static server, and
// shows both in a single window. No demo mode, no mocked data — this is the
// same app you run with `npm run dev`, just packaged.
const { app, BrowserWindow, Menu } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const http = require('node:http');
const { spawn } = require('node:child_process');

const FRONTEND_PORT = 61939;
const BACKEND_PORT = 47821;

const isPackaged = app.isPackaged;
// Packaged: resources/backend and resources/frontend-dist (see electron-builder.yml extraResources).
// Dev (`npm run dev` from apps/desktop): reach the sibling workspace folders directly.
const backendDir = isPackaged
  ? path.join(process.resourcesPath, 'backend')
  : path.join(__dirname, '..', '..', 'backend');
const frontendDistDir = isPackaged
  ? path.join(process.resourcesPath, 'frontend-dist')
  : path.join(__dirname, '..', '..', 'frontend', 'dist');

// Written by scripts/prepare-resources.js. apiUrl set = remote mode: the
// frontend already talks to that URL, so no local backend is started.
const appConfigPath = isPackaged
  ? path.join(process.resourcesPath, 'app-config.json')
  : path.join(__dirname, '..', 'resources', 'app-config.json');
const remoteApiUrl = fs.existsSync(appConfigPath)
  ? JSON.parse(fs.readFileSync(appConfigPath, 'utf8')).apiUrl
  : null;

let backendProcess = null;
let staticServer = null;
let mainWindow = null;

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function startStaticServer() {
  return new Promise((resolve, reject) => {
    staticServer = http.createServer((req, res) => {
      const urlPath = decodeURIComponent(req.url.split('?')[0]);
      let filePath = path.join(frontendDistDir, urlPath);

      // React Router: anything that isn't a real file falls back to index.html.
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(frontendDistDir, 'index.html');
      }

      fs.readFile(filePath, (err, data) => {
        if (err) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(filePath);
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });

    staticServer.on('error', reject);
    staticServer.listen(FRONTEND_PORT, '127.0.0.1', () => resolve());
  });
}

function waitForBackend(timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get({ host: '127.0.0.1', port: BACKEND_PORT, path: '/health' }, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() > deadline) {
          reject(new Error('Backend did not become ready in time'));
          return;
        }
        setTimeout(attempt, 300);
      });
    };
    attempt();
  });
}

function startBackend() {
  const entry = isPackaged
    ? path.join(backendDir, 'main.js')
    : path.join(backendDir, 'dist', 'main.js');
  const env = {
    ...process.env,
    PORT: String(BACKEND_PORT),
    FRONTEND_URL: `http://localhost:${FRONTEND_PORT}`,
    // process.execPath is the Electron binary itself, not a plain Node
    // executable. This flag makes Electron run `entry` as a Node script
    // instead of launching another Electron/Chromium instance.
    ELECTRON_RUN_AS_NODE: '1',
  };
  if (isPackaged) {
    // bcrypt (a native addon, so it can't be bundled by esbuild) is staged
    // under native-deps/node_modules instead of a plain node_modules, because
    // electron-builder's extraResources drops any dir literally named that.
    env.NODE_PATH = path.join(backendDir, 'native-deps', 'node_modules');
  }

  // The packaged backend still reads apps/backend/.env (dotenv.config()'s
  // default cwd-relative lookup), so run with that directory as cwd.
  backendProcess = spawn(process.execPath, [entry], {
    cwd: backendDir,
    env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  backendProcess.stdout.on('data', (d) => process.stdout.write(`[backend] ${d}`));
  backendProcess.stderr.on('data', (d) => process.stderr.write(`[backend] ${d}`));

  return waitForBackend();
}

function stopBackend() {
  if (backendProcess && !backendProcess.killed) {
    backendProcess.kill('SIGTERM');
    backendProcess = null;
  }
  if (staticServer) {
    staticServer.close();
    staticServer = null;
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Expense Tracker',
    backgroundColor: '#09090b',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadURL(`http://localhost:${FRONTEND_PORT}`);
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  try {
    await startStaticServer();
    if (!remoteApiUrl) await startBackend();
    createWindow();
  } catch (err) {
    console.error('Failed to start Expense Tracker:', err);
    app.quit();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  stopBackend();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', stopBackend);
