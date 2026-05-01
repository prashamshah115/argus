import 'dotenv/config';
import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DataPlatClient } from '@dataplat/sdk';
import { registerIpcHandlers } from './ipc-handlers.js';
import { registerAgentIpc } from './agent/ipc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── ClickHouse connection ──────────────────────────────────────────
// Reads from env vars; falls back to ClickHouse Cloud defaults
const chPort = Number(process.env['CLICKHOUSE_PORT'] ?? 8443);
const client = new DataPlatClient({
  host: process.env['CLICKHOUSE_HOST'] ?? 'w8zmahtlxj.us-west-2.aws.clickhouse.cloud',
  port: chPort,
  user: process.env['CLICKHOUSE_USER'] ?? 'default',
  password: process.env['CLICKHOUSE_PASSWORD'] ?? '',
  database: process.env['CLICKHOUSE_DATABASE'] ?? 'dataplat',
  secure: chPort === 8443,
});

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1024,
    minHeight: 700,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0a0b0e',
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      webviewTag: false,
      preload: path.join(__dirname, 'preload.mjs'),
    },
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Security: restrict navigation
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const allowed = ['http://localhost:', 'file://'];
    if (!allowed.some((prefix) => url.startsWith(prefix))) {
      event.preventDefault();
    }
  });

  // Security: block new windows
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Register IPC handlers once on app ready — handlers persist across window
  // recreations (e.g. macOS dock-click reopen).
  registerIpcHandlers(ipcMain, client);
  registerAgentIpc(ipcMain, () => mainWindow, client);
  createWindow();
});

// macOS: keep running when all windows closed
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// macOS: re-create window on dock click
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
