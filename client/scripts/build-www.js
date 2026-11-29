// Menyalin game ke www/ dan mengisi alamat server online (SERVER_DEFAULT) untuk APK / EXE / Linux.
// Alamat server: env SERVER_URL, atau "serverUrl" di server.config.json. Contoh: https://mr-server.fly.dev
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), G = path.join(R, 'game'), W = path.join(R, 'www');
let url = (process.env.SERVER_URL || '').trim();
if (!url) { try { url = String(JSON.parse(fs.readFileSync(path.join(R, 'server.config.json'), 'utf8')).serverUrl || '').trim(); } catch (e) { } }
if (url && !/^(wss?|https?):\/\/[\w.\-]+(:\d+)?\/?$/i.test(url)) { console.error('! SERVER_URL tidak valid: ' + url + '  (contoh: https://mr-server.fly.dev)'); process.exit(1); }
url = url.replace(/\/$/, '');
fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(W, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js']) fs.copyFileSync(path.join(G, f), path.join(W, f));
for (const d of ['icons', 'lib', 'music']) if (fs.existsSync(path.join(G, d))) fs.cpSync(path.join(G, d), path.join(W, d), { recursive: true });
const ix = path.join(W, 'index.html'); let h = fs.readFileSync(ix, 'utf8');
const re = /const SERVER_DEFAULT='[^']*';/;
if (!re.test(h)) { console.error('! SERVER_DEFAULT tidak ditemukan di index.html'); process.exit(1); }
if (url) h = h.replace(re, () => "const SERVER_DEFAULT='" + url + "';");
fs.writeFileSync(ix, h);
if (!fs.existsSync(path.join(W, 'lib', 'three.min.js'))) console.warn('! lib/three.min.js belum ada -> jalankan: npm run get-three');
console.log('www/ siap. Server online bawaan: ' + (url || '(kosong: "auto" -> ws://localhost:8080; pemain harus mengetik alamat server sendiri)'));
