// 第七次葬禮：preload。把存檔接到檔案上，並給遊戲一個 window.sfNative。
const { contextBridge, ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');
const os = require('os');

function appData() {
  if (process.platform === 'win32') return process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support');
  return process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
}
let BUILD = {}; try { BUILD = JSON.parse(fs.readFileSync(path.join(__dirname, 'app', 'build.json'), 'utf8')); } catch (e) {}
const SAVES = path.join(appData(), BUILD.demo ? 'SeventhFuneralDemo' : 'SeventhFuneral', 'saves');
const PREFIX = /^(seventh-funeral|sf_)/;
const fileOf = (k) => path.join(SAVES, k.replace(/[^a-zA-Z0-9_.-]/g, '_') + '.json');

// 開遊戲前：檔案為準，蓋進 localStorage（Steam Cloud 從別台電腦帶回來的存檔也會用到）
try {
  if (fs.existsSync(SAVES)) {
    const have = new Set();
    for (const f of fs.readdirSync(SAVES)) {
      if (!f.endsWith('.json')) continue;
      const k = f.slice(0, -5); if (!PREFIX.test(k)) continue;
      try { localStorage.setItem(k, fs.readFileSync(path.join(SAVES, f), 'utf8')); have.add(k); } catch (e) {}
    }
    for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && PREFIX.test(k) && !k.startsWith('sf_') && !have.has(k)) localStorage.removeItem(k); }
  } else {
    // 第一次開：把舊的 localStorage（如果有）寫成檔案
    fs.mkdirSync(SAVES, { recursive: true });
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && PREFIX.test(k)) fs.writeFileSync(fileOf(k), localStorage.getItem(k)); }
  }
} catch (e) { ipcRenderer.send('sf:log', `[preload] ${e.stack || e}`); }

function writeAtomic(k, v) {
  fs.mkdirSync(SAVES, { recursive: true });
  const f = fileOf(k), tmp = f + '.tmp';
  fs.writeFileSync(tmp, v); fs.renameSync(tmp, f);
}

contextBridge.exposeInMainWorld('sfNative', {
  platform: process.platform,
  save: (k, v) => { try { if (PREFIX.test(k)) writeAtomic(String(k), String(v)); } catch (e) { ipcRenderer.send('sf:log', `[save] ${k} ${e.message}`); } },
  remove: (k) => { try { if (PREFIX.test(k)) fs.rmSync(fileOf(String(k)), { force: true }); } catch (e) {} },
  log: (m) => ipcRenderer.send('sf:log', String(m)),
  setFullscreen: (on) => ipcRenderer.send('sf:fullscreen', !!on),
  quit: () => ipcRenderer.send('sf:quit'),
  openStore: (id) => ipcRenderer.send('sf:store', String(id)),
});
