// Pembungkus desktop (Windows .exe / Linux AppImage & .deb). Game dimuat dari folder www/ lewat skema app://
// Skema ini sengaja TIDAK 'secure' agar game boleh tersambung ke ws://IP-LAN (mode LAN / hotspot). Server online diatur saat build (SERVER_URL).
const { app, BrowserWindow, protocol, net, session, Menu, shell, ipcMain } = require('electron');
const path = require('path'), { pathToFileURL } = require('url');
const WWW = path.join(__dirname, '..', 'www');
const { startRelay } = require('../lan/lan-relay.js');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// v10.181: pakai GPU penuh (termasuk GPU diskrit) dan jangan perlambat game saat jendela tertutup sebagian
for (const s of ['ignore-gpu-blocklist', 'enable-gpu-rasterization', 'enable-zero-copy', 'force_high_performance_gpu', 'disable-renderer-backgrounding']) app.commandLine.appendSwitch(s);
if (process.platform === 'linux' && process.env.APPIMAGE) app.commandLine.appendSwitch('no-sandbox');   // AppImage tanpa chrome-sandbox yang setuid
if (!app.requestSingleInstanceLock()) app.quit();

let win;
function create() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 480, backgroundColor: '#ff8f00', icon: path.join(WWW, 'icons', 'icon-512.png'), autoHideMenuBar: true, fullscreen: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  Menu.setApplicationMenu(null);
  win.loadURL('app://game/index.html');
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://game/')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type === 'keyDown' && i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.on('closed', () => { win = null; });
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => {
  protocol.handle('app', req => {
    let p = decodeURIComponent(new URL(req.url).pathname); if (p === '/' || !p) p = '/index.html';
    const fp = path.normalize(path.join(WWW, p));
    if (fp !== WWW && !fp.startsWith(WWW + path.sep)) return new Response('forbidden', { status: 403 });
    return net.fetch(pathToFileURL(fp).toString());
  });
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'fullscreen' || perm === 'pointerLock'));
  create();
});
// ---- host LAN di dalam aplikasi (tombol JADI HOST) ----
let relay = null;
const stopRelay = () => { if (relay) { relay.stop(); relay = null; } };
ipcMain.handle('lan:start', async (e, port) => {
  stopRelay();
  try { relay = await startRelay(+port || 8080); }
  catch (err) { try { relay = await startRelay(0); } catch (e2) { return { err: String(e2 && e2.message || e2) }; } }
  return { port: relay.port, ips: relay.ips() };
});
ipcMain.handle('lan:ips', () => ({ ips: require('../lan/lan-relay.js').ips() }));
ipcMain.handle('lan:stop', () => { stopRelay(); return 1; });
app.on('before-quit', stopRelay);
app.on('window-all-closed', () => app.quit());
