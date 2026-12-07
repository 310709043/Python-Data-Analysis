// 第七次葬禮：桌面版主程式（Electron）
// - 開一個視窗載入 app/index.html（由 build-app.mjs 從 prototype 產生，完全離線）
// - 存檔放在 %APPDATA%\SeventhFuneral\saves（給 Steam Auto-Cloud 同步）
// - 錯誤紀錄在 %APPDATA%\SeventhFuneral\logs\game.log
const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

// app/build.json 由 build-app.mjs 產生：試玩版用另一個存檔資料夾
let BUILD = {}; try { BUILD = JSON.parse(fs.readFileSync(path.join(__dirname, 'app', 'build.json'), 'utf8')); } catch (e) {}
const DEMO = !!BUILD.demo;
app.setPath('userData', path.join(app.getPath('appData'), DEMO ? 'SeventhFuneralDemo' : 'SeventhFuneral'));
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

// 正式版第一次開、還沒有存檔：把試玩版的存檔（香火、圖鑑、遺物、設定）搬過來
function carryOverDemo() {
  if (DEMO) return;
  try {
    const has = fs.existsSync(SAVES) && fs.readdirSync(SAVES).some((f) => f.startsWith('seventh-funeral-save') && f.endsWith('.json'));
    const demo = path.join(app.getPath('appData'), 'SeventhFuneralDemo', 'saves');
    if (has || !fs.existsSync(demo)) return;
    fs.mkdirSync(SAVES, { recursive: true });
    for (const f of fs.readdirSync(demo)) if (/^seventh-funeral.*\.json$/.test(f) && !fs.existsSync(path.join(SAVES, f))) fs.copyFileSync(path.join(demo, f), path.join(SAVES, f));
    log('[carry] 試玩版存檔已搬到正式版');
  } catch (e) { log(`[carry] ${e.message}`); }
}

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
    title: DEMO ? '第七次葬禮 試玩版' : '第七次葬禮',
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
// 加入願望清單：先試 Steam 用戶端（有 Steam 介面會直接開商店頁），不行再用瀏覽器
ipcMain.on('sf:store', (e, id) => {
  id = String(id).replace(/\D/g, ''); if (!id) return;
  shell.openExternal(`steam://store/${id}`).catch(() => shell.openExternal(`https://store.steampowered.com/app/${id}/`));
});
ipcMain.on('sf:log', (e, msg) => log(String(msg).slice(0, 4000)));

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => { log(`[start] ${app.getVersion()} electron ${process.versions.electron} ${process.platform}`); carryOverDemo(); createWindow(); });
app.on('window-all-closed', () => app.quit());
