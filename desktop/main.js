// StreamSim desktop wrapper (Electron). Starts the local server, opens the
// app in its own window, and lives in the system tray.
const { app, BrowserWindow, Tray, Menu, shell } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const http = require('http');

const PORT = process.env.STREAMSIM_WEB_PORT || '8787';
let serverProc = null;
let win = null;
let tray = null;

function startServer() {
  const serverPath = app.isPackaged
    ? path.join(process.resourcesPath, 'server', 'server.js')
    : path.join(__dirname, '..', 'server.js');
  serverProc = spawn(process.execPath, [serverPath], {
    // The installed app folder is read-only, so stream files go in the user's data folder
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', STREAMSIM_DATA_DIR: app.getPath('userData') },
    stdio: 'inherit',
  });
  serverProc.on('exit', () => { serverProc = null; });
}
function waitForServer(cb, tries = 0) {
  http.get(`http://127.0.0.1:${PORT}/api/status`, (res) => {
    res.resume();
    cb();
  }).on('error', () => {
    if (tries < 60) setTimeout(() => waitForServer(cb, tries + 1), 500);
    else cb();
  });
}
function createWindow() {
  win = new BrowserWindow({
    width: 1400, height: 900, autoHideMenuBar: true,
    title: 'StreamSim',
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });
  win.loadURL(`http://127.0.0.1:${PORT}/`);
  // GitHub, Ollama etc. open in the real browser; our own pages stay in the app
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(`http://127.0.0.1:${PORT}/`)) return { action: 'allow' };
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.on('close', (e) => {
    if (!app.isQuitting) { e.preventDefault(); win.hide(); }
  });
}
// A second launch brings the running window forward instead of fighting over the port
if (!app.requestSingleInstanceLock()) app.quit();
else app.on('second-instance', () => { if (win) { win.show(); win.focus(); } });
app.whenReady().then(() => {
  if (!app.hasSingleInstanceLock()) return;
  startServer();
  waitForServer(createWindow);
  try {
    tray = new Tray(path.join(__dirname, 'icon.png'));
    tray.setToolTip('StreamSim');
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: 'Open StreamSim', click: () => { if (win) { win.show(); win.focus(); } } },
      { label: 'Open channel page', click: () => shell.openExternal(`http://127.0.0.1:${PORT}/channel.html`) },
      { type: 'separator' },
      { label: 'Quit', click: () => { app.isQuitting = true; app.quit(); } },
    ]));
    tray.on('click', () => { if (win) { win.show(); win.focus(); } });
  } catch {}
});
app.on('before-quit', () => { if (serverProc) serverProc.kill(); });
app.on('window-all-closed', () => {});
