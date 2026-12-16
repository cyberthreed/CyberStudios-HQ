'use strict';
// CyberStudios HQ: one window for everything, a tiny quick-dump popup on Ctrl+Space, and a tray icon so the hotkey
// keeps working after the window is closed. Everything is saved in one JSON file on this computer, never online.
const { app, BrowserWindow, ipcMain, globalShortcut, Tray, Menu, Notification, nativeImage, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

app.setPath('userData', process.env.HQ_TEST_DATA || path.join(app.getPath('appData'), 'CyberStudios', 'CyberStudios HQ'));
if (!app.requestSingleInstanceLock()) app.quit();
if (process.platform === 'win32') app.setAppUserModelId('com.cyberstudios.hq');

const dev = process.env.HQ_DEV_URL; // e.g. http://localhost:5321 while designing
const dataFile = () => path.join(app.getPath('userData'), 'hq-data.json');
const icon = nativeImage.createFromPath(path.join(__dirname, '..', 'build', 'icon.png'));
let win = null, quick = null, tray = null, quitting = false, hotkey = '';

function load(page, hash) {
  if (dev) return page.loadURL(dev + (hash ? '#' + hash : ''));
  return page.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), hash ? { hash } : undefined);
}
function lockDown(page) {
  page.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) void shell.openExternal(url); return { action: 'deny' }; });
  page.webContents.on('will-navigate', e => e.preventDefault());
}
const prefs = { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false };

function showMain() {
  if (!win) createMain();
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
}

function createMain() {
  win = new BrowserWindow({ width: 1360, height: 900, minWidth: 760, minHeight: 560, title: 'CyberStudios HQ', icon, backgroundColor: '#f3e6fb', show: false, autoHideMenuBar: true,
    webPreferences: prefs });
  win.setMenu(null);
  lockDown(win);
  load(win);
  win.once('ready-to-show', () => { if (!process.argv.includes('--hidden')) win.show(); });
  // Closing hides to the tray so Ctrl+Space and reminders keep working. Quit from the tray menu.
  win.on('close', e => { if (!quitting) { e.preventDefault(); win.hide(); } });
  win.on('closed', () => { win = null; });
}

function toggleQuick() {
  if (quick && quick.isVisible()) { quick.hide(); return; }
  if (!quick) {
    quick = new BrowserWindow({ width: 520, height: 176, frame: false, resizable: false, alwaysOnTop: true, skipTaskbar: true, show: false, transparent: true, icon,
      webPreferences: prefs });
    lockDown(quick);
    load(quick, 'quick');
    quick.on('blur', () => quick?.hide());
    quick.on('closed', () => { quick = null; });
    quick.once('ready-to-show', () => { quick.center(); quick.show(); quick.focus(); });
    return;
  }
  quick.center(); quick.show(); quick.focus();
  quick.webContents.send('hq:quick-open');
}

function registerHotkey() {
  globalShortcut.unregisterAll();
  hotkey = '';
  for (const key of ['Control+Space', 'Control+Shift+Space']) {
    try { if (globalShortcut.register(key, toggleQuick)) { hotkey = key; break; } } catch { /* try the next one */ }
  }
}

function broadcast(sender, channel, payload) {
  for (const w of BrowserWindow.getAllWindows()) if (w.webContents !== sender) w.webContents.send(channel, payload);
}

app.on('second-instance', showMain);
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('activate', showMain);
app.on('window-all-closed', () => { /* stays in the tray */ });

app.whenReady().then(() => {
  ipcMain.handle('hq:load', () => {
    try { return JSON.parse(fs.readFileSync(dataFile(), 'utf8')); } catch {
      try { return JSON.parse(fs.readFileSync(dataFile() + '.bak', 'utf8')); } catch { return null; }
    }
  });
  // Pictures for your own themes live in their own file so the main save stays small and fast.
  const imagesFile = () => path.join(app.getPath('userData'), 'hq-images.json');
  ipcMain.handle('hq:images-load', () => { try { return JSON.parse(fs.readFileSync(imagesFile(), 'utf8')); } catch { return null; } });
  ipcMain.handle('hq:images-save', (_e, map) => {
    if (!map || typeof map !== 'object') throw new Error('Nothing to save');
    for (const v of Object.values(map)) if (typeof v !== 'string' || !v.startsWith('data:image/')) throw new Error('Not a picture');
    const file = imagesFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + '.tmp', JSON.stringify(map));
    fs.renameSync(file + '.tmp', file);
    return true;
  });
  ipcMain.handle('hq:save', (event, data) => {
    if (!data || typeof data !== 'object') throw new Error('Nothing to save');
    const file = dataFile(), text = JSON.stringify(data);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    if (fs.existsSync(file)) fs.copyFileSync(file, file + '.bak');
    fs.writeFileSync(file + '.tmp', text);
    fs.renameSync(file + '.tmp', file);
    broadcast(event.sender, 'hq:changed', data);
    return true;
  });
  ipcMain.handle('hq:notify', (_e, title, body) => {
    if (typeof title !== 'string' || !Notification.isSupported()) return;
    const n = new Notification({ title, body: String(body || ''), icon });
    n.on('click', showMain);
    n.show();
  });
  ipcMain.handle('hq:info', () => ({ version: app.getVersion(), hotkey, dataFolder: app.getPath('userData'), platform: process.platform }));
  ipcMain.handle('hq:open-data-folder', () => shell.openPath(app.getPath('userData')));
  ipcMain.handle('hq:hide-quick', () => quick?.hide());
  ipcMain.handle('hq:show-main', (_e, page) => { showMain(); if (typeof page === 'string') win.webContents.send('hq:go', page); });
  ipcMain.handle('hq:start-with-windows', (_e, on) => {
    if (typeof on === 'boolean') app.setLoginItemSettings({ openAtLogin: on, args: ['--hidden'] });
    return app.getLoginItemSettings({ args: ['--hidden'] }).openAtLogin;
  });

  createMain();
  registerHotkey();
  tray = new Tray(icon.resize({ width: 16, height: 16 }));
  tray.setToolTip('CyberStudios HQ');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open HQ', click: showMain },
    { label: 'Quick brain dump', click: toggleQuick },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showMain);
});
