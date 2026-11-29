// Pembungkus desktop (Windows .exe / Linux AppImage & .deb). Game dimuat dari folder www/ lewat skema app://
// (konteks aman: kamera untuk scan QR & pointer lock jalan). Server online diatur saat build (SERVER_URL).
const { app, BrowserWindow, protocol, net, session, Menu, shell } = require('electron');
const path = require('path'), { pathToFileURL } = require('url');
const WWW = path.join(__dirname, '..', 'www');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }]);
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (process.platform === 'linux' && process.env.APPIMAGE) app.commandLine.appendSwitch('no-sandbox');   // AppImage tanpa chrome-sandbox yang setuid
if (!app.requestSingleInstanceLock()) app.quit();

let win;
function create() {
  win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 480, backgroundColor: '#0e131a', autoHideMenuBar: true, fullscreen: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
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
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'media' || perm === 'fullscreen' || perm === 'pointerLock'));
  create();
});
app.on('window-all-closed', () => app.quit());
