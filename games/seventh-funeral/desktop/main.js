// 第七次葬禮：桌面版主程式（Electron）
// - 開一個視窗載入 app/index.html（由 build-app.mjs 從 prototype 產生，完全離線）
// - 存檔放在 %APPDATA%\SeventhFuneral\saves（給 Steam Auto-Cloud 同步）
// - 錯誤紀錄在 %APPDATA%\SeventhFuneral\logs\game.log
const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

app.setPath('userData', path.join(app.getPath('appData'), 'SeventhFuneral'));
const DEV = process.argv.includes('--dev');
const SAVES = path.join(app.getPath('userData'), 'saves');
const LOGS = path.join(app.getPath('userData'), 'logs');
const LOG = path.join(LOGS, 'game.log');

function log(msg) {
  try {
    fs.mkdirSync(LOGS, { recursive: true });
    if (fs.existsSync(LOG) && fs.statSync(LOG).size > 1024 * 1024) fs.renameSync(LOG, LOG + '.old');
    fs.appendFileSync(LOG, `${new Date().toISOString()} ${msg}\n`);
  } catch (e) { /* 寫不了就算了 */ }
}
process.on('uncaughtException', (e) => log(`[main] ${e.stack || e}`));

// Steam 介面（overlay）在 Electron 上需要這兩個參數才比較穩
if (process.platform === 'win32') {
  app.commandLine.appendSwitch('in-process-gpu');
  app.commandLine.appendSwitch('disable-direct-composition');
}
app.commandLine.appendSwitch('disable-renderer-backgrounding');
// 舊顯卡被 Chromium 列入黑名單時，WebGL 會開不起來、整個黑屏：忽略黑名單，真的不行再退回軟體繪圖
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-unsafe-swiftshader');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (!app.requestSingleInstanceLock()) { app.quit(); }

function wantFullscreen() {
  try {
    const s = JSON.parse(fs.readFileSync(path.join(SAVES, 'seventh-funeral-settings-v1.json'), 'utf8'));
    return s.fs !== false;
  } catch (e) { return true; }
}

let win = null;
function createWindow() {
  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 960, minHeight: 540,
    fullscreen: wantFullscreen(),
    backgroundColor: '#000000',
    title: '第七次葬禮',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false, // preload 要用 fs 讀寫存檔
      backgroundThrottling: false,
      devTools: DEV,
      spellcheck: false,
    },
  });
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('render-process-gone', (e, d) => { log(`[renderer gone] ${d.reason} ${d.exitCode}`); if (d.reason !== 'clean-exit') setTimeout(() => win && !win.isDestroyed() && win.reload(), 500); });
  win.webContents.on('unresponsive', () => log('[renderer] unresponsive'));
  win.webContents.on('console-message', (e, level, message, line, src) => { if (level >= 3) log(`[console] ${message} @ ${src}:${line}`); });
  if (DEV) win.webContents.openDevTools({ mode: 'detach' });
}

ipcMain.on('sf:fullscreen', (e, on) => { if (win && !win.isDestroyed() && win.isFullScreen() !== !!on) win.setFullScreen(!!on); });
ipcMain.on('sf:quit', () => app.quit());
ipcMain.on('sf:log', (e, msg) => log(String(msg).slice(0, 4000)));

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => { log(`[start] ${app.getVersion()} electron ${process.versions.electron} ${process.platform}`); createWindow(); });
app.on('window-all-closed', () => app.quit());
