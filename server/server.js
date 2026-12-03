// Dead Dumb - server LAN / online (tanpa dependensi, cukup Node.js 16+)
//   node server.js            -> port 8080
//   PORT=9000 node server.js  -> port lain
// Server ini: (1) menyajikan game lewat HTTP, (2) menjadi relay WebSocket untuk lobi & match.
// Pemain lain di WiFi/hotspot yang sama cukup membuka  http://<IP-perangkat-ini>:8080
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const PORT = +process.env.PORT || +process.argv[2] || 8080;
// Server ini TIDAK menyajikan game. Satu-satunya tampilan: terminal web terkunci sandi di "/".
// (Opsional, untuk LAN/uji: GAME_DIR=/path/ke/client/game agar game ikut disajikan; terminal pindah ke /term.)
const ROOT = process.env.GAME_DIR ? path.resolve(process.env.GAME_DIR) : null;
const MAXP = 1 << 20, MAX_ROOM = 30, GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav' };

// ---------- HTTP statis (hanya file game) ----------
function allowed(rel) {
  return rel === 'index.html' || rel === 'manifest.webmanifest' || rel === 'sw.js' ||
    /^(icons|lib)\/[\w.\-]+$/.test(rel) || /^music\/lobby\/[\w.\-]+$/.test(rel);
}
// ---------- API dompet / spin / gift (lihat store.js) ----------
const store = require('./store'), topup = require('./topup'), auth = require('./auth'), term = require('./term'), friends = require('./friends');
const ADMIN_KEY = store.initAdmin();
const TRUST_PROXY = process.env.TRUST_PROXY === '1';   // set 1 bila di belakang Nginx / Cloudflare / hosting dengan reverse proxy
const clientIp = req => (TRUST_PROXY && String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()) || req.socket.remoteAddress || '?';
const rl = new Map(); // batas laju per IP
function limited(ip, key, max) {
  const now = Date.now(), k = ip + key; let b = rl.get(k);
  if (!b || now - b.t > 60000) { b = { t: now, n: 0 }; rl.set(k, b); }
  return ++b.n > max;
}
setInterval(() => { const now = Date.now(); for (const [k, b] of rl) if (now - b.t > 60000) rl.delete(k); }, 60000);
function jsonOut(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' });
  res.end(JSON.stringify(obj));
}
function api(req, res, name) {
  if (req.method === 'OPTIONS') return jsonOut(res, 204, {});
  if (req.method !== 'POST') return jsonOut(res, 405, { err: 'Gunakan POST' });
  const ip = clientIp(req), hook = name === 'pay/midtrans', pic = name === 'profile/photo';
  if (!hook && limited(ip, 'all', 120)) return jsonOut(res, 429, { err: 'Terlalu banyak permintaan, tunggu sebentar' });
  let body = '', big = false; const LIM = hook ? 65536 : pic ? 61440 : 4096;
  req.on('data', d => { body += d; if (body.length > LIM) { big = true; req.destroy(); } });
  req.on('end', () => {
    if (big) return;
    let m; try { m = JSON.parse(body || '{}'); } catch (e) { return jsonOut(res, 400, { err: 'JSON tidak valid' }); }
    if (!m || typeof m !== 'object') return jsonOut(res, 400, { err: 'JSON tidak valid' });
    const adm = fn => { if (limited(ip, 'adm', 20)) return { err: 'Terlalu banyak percobaan' }; return store.checkKey(m.key) ? fn() : { err: 'Kunci admin salah' }; };
    let r;
    try {
      if (name === 'me') { r = store.me(m.tok, m.name); if (r.ok) r.cfg.auth = auth.config(); }
      // ---- login email (OTP) / Google ----
      else if (name === 'login/email/start') r = limited(ip, 'ls', 6) ? { err: 'Terlalu banyak permintaan kode, tunggu sebentar' } : auth.emailStart(m.email);
      else if (name === 'login/email/verify') r = limited(ip, 'lv', 12) ? { err: 'Terlalu banyak percobaan, tunggu sebentar' } : auth.emailVerify(m.tok, m.email, m.code);
      else if (name === 'login/google') r = limited(ip, 'lg', 12) ? { err: 'Terlalu banyak percobaan, tunggu sebentar' } : auth.googleLogin(m.tok, m.credential);
      else if (name === 'login/google/start') r = limited(ip, 'gs', 10) ? { err: 'Terlalu banyak percobaan, tunggu sebentar' } : auth.googleStart(m.tok);
      else if (name === 'login/google/complete') r = limited(ip, 'gc', 12) ? { err: 'Terlalu banyak percobaan, tunggu sebentar' } : auth.googleComplete(m.sid, m.credential);
      else if (name === 'login/google/poll') r = limited(ip, 'gq', 90) ? { err: 'Terlalu cepat' } : auth.googlePoll(m.sid, m.tok);
      else if (name === 'logout') r = store.logout(m.tok);
      else if (name === 'spin') r = limited(ip, 'spin', 40) ? { err: 'Spin terlalu cepat' } : store.spin(m.tok, m.box);
      else if (name === 'equip') r = store.equip(m.tok, m.skin);
      else if (name === 'profile/photo') r = limited(ip, 'ph', 10) ? { err: 'Terlalu cepat, tunggu sebentar' } : store.setPhoto(m.tok, m.img);
      else if (name === 'profile/googlephoto') r = limited(ip, 'gp', 6) ? { err: 'Terlalu cepat, tunggu sebentar' } : (async () => {
        const u = store.googlePic(m.tok); if (!u) return { err: 'Foto Google belum tersedia. Masuk dengan Google dulu.' };
        const buf = await auth.fetchGooglePhoto(u); if (!buf) return { err: 'Gagal mengambil foto Google. Coba lagi.' };
        return store.setPhoto(m.tok, buf.toString('base64'));
      })();
      else if (name === 'profile/avatar') r = limited(ip, 'av', 30) ? { err: 'Terlalu cepat, tunggu sebentar' } : store.setAvatar(m.tok, m.av);
      // ---- teman ----
      else if (name === 'friends') r = limited(ip, 'fp', 90) ? { err: 'Terlalu cepat' } : friends.poll(m.tok, allConns);
      else if (name === 'friend/add') r = limited(ip, 'fa', 20) ? { err: 'Terlalu banyak permintaan, tunggu sebentar' } : friends.add(m.tok, m.id);
      else if (name === 'friend/accept') r = friends.accept(m.tok, m.id);
      else if (name === 'friend/reject') r = friends.reject(m.tok, m.id);
      else if (name === 'friend/remove') r = friends.remove(m.tok, m.id);
      else if (name === 'friend/invite') r = limited(ip, 'fi', 40) ? { err: 'Terlalu cepat' } : friends.invite(m.tok, m.id, allConns);
      else if (name === 'friend/decline') r = friends.declineInvite(m.tok, m.from);
      // ---- top up Baut Emas ----
      else if (name === 'shop') r = topup.shop(m.tok);
      else if (name === 'topup/create') r = limited(ip, 'tu', 10) ? { err: 'Terlalu cepat, tunggu sebentar' } : topup.create(m.tok, String(m.pack || ''), m.method);
      else if (name === 'topup/cancel') r = topup.cancel(m.tok, m.id);
      else if (name === 'voucher/redeem') r = limited(ip, 'vc', 12) ? { err: 'Terlalu banyak percobaan voucher' } : topup.redeem(m.tok, m.code);
      else if (name === 'pay/midtrans') r = topup.midtransHook(m);
      // ---- admin ----
      else if (name === 'admin/gift') r = adm(() => store.gift(m));
      else if (name === 'admin/list') r = adm(() => ({ ok: 1, players: store.listAll() }));
      else if (name === 'admin/orders') r = adm(() => ({ ok: 1, orders: topup.pending() }));
      else if (name === 'admin/confirm') r = adm(() => topup.confirm(m.id, !!m.force));
      else if (name === 'admin/cancel') r = adm(() => topup.adminCancel(m.id));
      else if (name === 'admin/voucher') r = adm(() => topup.makeVouchers(m.gold, m.bolts, m.count, m.note));
      else if (name === 'admin/vouchers') r = adm(() => ({ ok: 1, vouchers: topup.listVouchers(!m.all) }));
      else return jsonOut(res, 404, { err: 'Tidak ada' });
    } catch (e) { console.error('[api ' + name + ']', e); return jsonOut(res, 500, { err: 'Kesalahan server' }); }
    const done = o => jsonOut(res, o && o.err ? 400 : 200, o);
    if (r && typeof r.then === 'function') r.then(done, e => { console.error('[api ' + name + ']', e); done({ err: 'Kesalahan server' }); }); else done(r);
  });
}

const server = http.createServer((req, res) => {
  let u; try { u = decodeURIComponent((req.url || '/').split('?')[0]); } catch (e) { res.writeHead(400); return res.end('400'); }
  if (u.startsWith('/api/')) return api(req, res, u.slice(5));
  const pm = /^\/avatar\/([A-Z0-9]{6})(?:\/\d+)?\.jpg$/.exec(u);     // foto profil unggahan (versi di path agar cache selalu segar)
  if (pm) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (limited(clientIp(req), 'avget', 600)) { res.writeHead(429); return res.end(); }
    const buf = store.photoOf(pm[1]);
    if (!buf) { res.writeHead(404, { 'access-control-allow-origin': '*' }); return res.end('404'); }
    res.writeHead(200, { 'content-type': 'image/jpeg', 'content-length': buf.length, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff', 'access-control-allow-origin': '*', 'cross-origin-resource-policy': 'cross-origin' });
    return res.end(req.method === 'HEAD' ? undefined : buf);
  }
  if (u === '/auth/google') {   // halaman jembatan login Google (dibuka dari APK/EXE di browser)
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return fs.readFile(path.join(__dirname, 'google-auth.html'), (e, b) => { if (e) { res.writeHead(404); return res.end('404'); } res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }); res.end(req.method === 'HEAD' ? undefined : b); });
  }
  if (u === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok'); }
  if (term.http(req, res, u === '/' && !ROOT ? '/term' : u, clientIp(req), runner)) return;
  if (!ROOT) { res.writeHead(404); return res.end('404'); }
  if (u === '/') u = '/index.html';
  const rel = path.posix.normalize(u).replace(/^\/+/, '');
  if (rel.includes('..') || !allowed(rel)) { res.writeHead(404); return res.end('404'); }
  const fp = path.join(ROOT, rel);
  fs.stat(fp, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end('404'); }
    const hd = { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'cache-control': /\.(html|js|webmanifest|json)$/.test(rel) ? 'no-cache' : 'public, max-age=3600', 'accept-ranges': 'bytes' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');   // Range: dibutuhkan <audio> untuk seek/stream
    if (m && (m[1] || m[2])) {
      let a = m[1] ? +m[1] : Math.max(0, st.size - +m[2]), b = m[1] && m[2] ? Math.min(+m[2], st.size - 1) : st.size - 1;
      if (a > b || a >= st.size) { res.writeHead(416, { 'content-range': 'bytes */' + st.size }); return res.end(); }
      res.writeHead(206, Object.assign(hd, { 'content-range': 'bytes ' + a + '-' + b + '/' + st.size, 'content-length': b - a + 1 }));
      return fs.createReadStream(fp, { start: a, end: b }).pipe(res);
    }
    res.writeHead(200, Object.assign(hd, { 'content-length': st.size }));
    fs.createReadStream(fp).pipe(res);
  });
});

// ---------- WebSocket minimal (RFC 6455) ----------
function frame(op, payload) {
  const n = payload.length; let h;
  if (n < 126) h = Buffer.from([0x80 | op, n]);
  else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, payload]);
}
function wsSend(c, obj) { if (c.dead) return; try { c.sock.write(frame(1, Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj)))); } catch (e) { } }
function kill(c) { if (c.dead) return; c.dead = true; try { c.sock.destroy(); } catch (e) { } onClose(c); }
server.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if (!key || (req.headers.upgrade || '').toLowerCase() !== 'websocket') { sock.destroy(); return; }
  const acc = crypto.createHash('sha1').update(key + GUID).digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
  sock.setNoDelay(true);
  const c = { sock, buf: Buffer.alloc(0), frag: null, alive: true, dead: false, id: null, room: null };
  sock.on('data', d => { try { onData(c, d); } catch (e) { kill(c); } });
  sock.on('close', () => kill(c)); sock.on('error', () => kill(c));
});
function onData(c, chunk) {
  c.buf = Buffer.concat([c.buf, chunk]);
  for (;;) {
    const b = c.buf; if (b.length < 2) return;
    const fin = b[0] & 128, op = b[0] & 15, masked = b[1] & 128; let len = b[1] & 127, off = 2;
    if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
    if (len > MAXP) return kill(c);
    const ml = masked ? 4 : 0; if (b.length < off + ml + len) return;
    let pl = Buffer.from(b.subarray(off + ml, off + ml + len));
    if (masked) { const mk = b.subarray(off, off + 4); for (let i = 0; i < pl.length; i++) pl[i] ^= mk[i & 3]; }
    c.buf = b.subarray(off + ml + len);
    if (op === 8) { try { c.sock.write(frame(8, Buffer.alloc(0))); } catch (e) { } return kill(c); }
    if (op === 9) { try { c.sock.write(frame(10, pl)); } catch (e) { } continue; }
    if (op === 10) { c.alive = true; continue; }
    if (op === 1 || op === 2) c.frag = { parts: [pl], op }; else if (op === 0 && c.frag) c.frag.parts.push(pl); else continue;
    if (fin) { const m = Buffer.concat(c.frag.parts); c.frag = null; onMsg(c, m.toString()); }
  }
}
setInterval(() => { const all = []; for (const r of rooms.values()) for (const c of r.players.values()) all.push(c); for (const q of queues.values()) for (const c of q.list) all.push(c); for (const c of all) { if (!c.alive) { kill(c); continue; } c.alive = false; try { c.sock.write(frame(9, Buffer.alloc(0))); } catch (e) { } } }, 25000);

// ---------- lobi & relay ----------
const rooms = new Map(); let uid = 0;
const list = r => [...r.players.values()].map(p => ({ id: p.id, name: p.name, cols: p.cols }));
const bcast = (r, o, except) => { for (const p of r.players.values()) if (p !== except) wsSend(p, o); };
// ---------- MATCHMAKING otomatis (tanpa room) ----------
// Pemain masuk antrean per (mode, tim, map). Match mulai bila antrean penuh, atau setelah MM_WAIT ms
// sejak pemain terlama menunggu: kekurangan pemain diisi BOT (dijalankan host, lihat client).
const MM_WAIT = 10000, MM_BR_TOTAL = 84, queues = new Map(); let mmN = 0;
function mmCap(g) { return /^c[1-4]$/.test(g) ? (+g[1]) * 2 : MM_BR_TOTAL; }
function mmLeave(c) {
  const q = c.q; if (!q) return; c.q = null;
  const i = q.list.indexOf(c); if (i >= 0) q.list.splice(i, 1);
  if (!q.list.length) queues.delete(q.key);
}
function mmStart(q, take) {
  for (const c of take) { const i = q.list.indexOf(c); if (i >= 0) q.list.splice(i, 1); c.q = null; }
  if (!q.list.length) queues.delete(q.key);
  const r = { name: 'MM' + (++mmN), players: new Map(), host: null, started: false, t0: 0, mm: 1 };
  rooms.set(r.name, r);
  for (const c of take) { c.id = 'p' + (++uid); c.room = r; c.back = false; r.players.set(c.id, c); if (!r.host) r.host = c.id; }
  const pls = list(r);
  for (const c of take) wsSend(c, { t: 'joined', id: c.id, room: r.name, host: r.host, players: pls });
  const cl = /^c[1-4]$/.test(q.g), mode = cl ? +q.g[1] : q.tm, total = cl ? q.cap : MM_BR_TOTAL;
  r.started = true; r.t0 = Date.now(); r.mid = 1; r.total = total; r.humans = pls.length;
  bcast(r, { t: 'start', players: pls, total, host: r.host, seed: (Math.random() * 2147483647) | 0 || 1, mode, map: cl ? 'green' : q.map, cl: cl ? 1 : 0 });
}
function mmTick() {
  const now = Date.now();
  for (const q of [...queues.values()]) {
    if (!q.list.length) { queues.delete(q.key); continue; }
    const el = now - q.list[0].qt;
    if (q.list.length >= q.cap) { mmStart(q, q.list.slice(0, q.cap)); continue; }
    if (el >= MM_WAIT) { mmStart(q, q.list.slice()); continue; }
    const est = Math.max(1, Math.ceil((MM_WAIT - el) / 1000)), msg = { t: 'mmq', n: q.list.length, cap: q.cap, est, el: Math.floor(el / 1000) };
    for (const c of q.list) wsSend(c, msg);
  }
}
setInterval(mmTick, 500);
function onMsg(c, txt) {
  let m; try { m = JSON.parse(txt); } catch (e) { return; }
  if (!m || typeof m !== 'object') return;
  if (m.t === 'ping') { wsSend(c, { t: 'pong', c: m.c }); return; }
  if (m.t === 'join') {
    if (c.id) return;
    const name = String(m.name || 'Pemain').replace(/[<>&"]/g, '').slice(0, 14) || 'Pemain';
    const rn = String(m.room || 'UMUM').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12) || 'UMUM';
    let r = rooms.get(rn);
    if (r && r.started) return wsSend(c, { t: 'err', m: 'Match di room ini sedang berjalan. Tunggu selesai.' });
    if (r && r.players.size >= MAX_ROOM) return wsSend(c, { t: 'err', m: 'Room penuh.' });
    if (!r) { r = { name: rn, players: new Map(), host: null, started: false, t0: 0 }; rooms.set(rn, r); }
    c.id = 'p' + (++uid); c.tok = typeof m.tok === 'string' ? m.tok : ''; c.acc = (store.get(c.tok, null, false) || {}).id || null; c.name = name; c.cols = (m.cols && typeof m.cols === 'object' && JSON.stringify(m.cols).length < 6000) ? m.cols : {}; c.room = r; c.back = false;
    // Skin eksklusif: abaikan apa pun yang dikirim klien; hanya skin yang benar-benar dimiliki (dicek di server) yang dipakai.
    c.cols = Object.assign({}, c.cols); delete c.cols.ex;
    const ex = store.equippedFor(m.tok);
    if (ex) { c.cols.ex = ex; delete c.cols.acc; }
    r.players.set(c.id, c); if (!r.host) r.host = c.id;
    wsSend(c, { t: 'joined', id: c.id, room: rn, host: r.host, players: list(r) });
    bcast(r, { t: 'lobby', players: list(r), host: r.host }, c);
    return;
  }
  if (m.t === 'mm') {
    if (c.id || c.q) return;
    const g = ['br', 'c1', 'c2', 'c3', 'c4'].includes(m.g) ? m.g : 'br', tm = [1, 2, 3, 4].includes(+m.tm) ? +m.tm : 1, map = m.map === 'vivid' ? 'vivid' : 'green';
    c.name = String(m.name || 'Pemain').replace(/[<>&"]/g, '').slice(0, 14) || 'Pemain'; c.tok = typeof m.tok === 'string' ? m.tok : ''; c.acc = (store.get(c.tok, null, false) || {}).id || null;
    c.cols = (m.cols && typeof m.cols === 'object' && JSON.stringify(m.cols).length < 6000) ? Object.assign({}, m.cols) : {}; delete c.cols.ex;
    const ex = store.equippedFor(m.tok); if (ex) { c.cols.ex = ex; delete c.cols.acc; }
    const key = g + '|' + (g === 'br' ? tm : 0) + '|' + (g === 'br' ? map : 'green');
    let q = queues.get(key); if (!q) { q = { key, g, tm, map: g === 'br' ? map : 'green', cap: mmCap(g), list: [] }; queues.set(key, q); }
    c.q = q; c.qt = Date.now(); c.alive = true; q.list.push(c);
    wsSend(c, { t: 'mmq', n: q.list.length, cap: q.cap, est: MM_WAIT / 1000, el: 0 });
    return;
  }
  if (m.t === 'mmc') { mmLeave(c); return; }
  const r = c.room; if (!r) return;
  if (m.t === 'start') {
    if (c.id !== r.host || r.started) return;
    r.started = true; r.t0 = Date.now(); r.mid = (r.mid | 0) + 1; for (const p of r.players.values()) p.back = false;
    const mode = [1, 2, 3, 4].includes(+m.mode) ? +m.mode : 1, pls = list(r), total = Math.max(pls.length, Math.min(100, +m.total || 16));
    r.total = total; r.humans = pls.length;
    bcast(r, { t: 'start', players: pls, total, host: r.host, seed: (Math.random() * 2147483647) | 0 || 1, mode, map: m.map === 'vivid' ? 'vivid' : 'green' });
  } else if (m.t === 'm') {
    const o = { t: 'm', from: c.id, d: m.d };
    if (m.to) { const p = r.players.get(m.to); if (p && p !== c) wsSend(p, o); } else bcast(r, o, c);
  } else if (m.t === 'back') {
    c.back = true; checkReset(r);
  } else if (m.t === 'res') {
    // Hasil match dari pemain -> hadiah Baut. Waktu, jumlah pemain manusia & sekali-per-match dihitung/diperiksa DI SERVER.
    if (!r.started || c.rw === r.mid || !c.tok) return;
    c.rw = r.mid;
    const kind = m.kind === 'clash' ? 'clash' : 'br';
    const out = store.matchReward(c.tok, { kind, kills: m.kills, win: !!m.win, draw: !!m.draw, rank: m.rank, total: r.total, humans: r.humans, elapsed: (Date.now() - r.t0) / 1000 });
    wsSend(c, Object.assign({ t: 'reward' }, out));
  }
}
function checkReset(r) {
  if (!r.started) return;
  const over = Date.now() - r.t0 > 30 * 60 * 1000;
  if (over || [...r.players.values()].every(p => p.back)) {
    r.started = false; for (const p of r.players.values()) p.back = false;
    bcast(r, { t: 'lobby', players: list(r), host: r.host });
  }
}
function onClose(c) {
  mmLeave(c);
  const r = c.room; if (!r || !c.id) return; c.room = null;
  r.players.delete(c.id);
  if (!r.players.size) { rooms.delete(r.name); return; }
  bcast(r, { t: 'left', id: c.id });
  if (r.host === c.id) { r.host = r.players.keys().next().value; bcast(r, { t: 'host', id: r.host }); }
  if (r.started) checkReset(r); else bcast(r, { t: 'lobby', players: list(r), host: r.host });
}

function* allConns() { for (const r of rooms.values()) for (const c of r.players.values()) yield c; for (const q of queues.values()) for (const c of q.list) yield c; }
function statusText() {
  let humans = 0, live = 0; for (const r of rooms.values()) { humans += r.players.size; if (r.started) live++; }
  let queued = 0; for (const q of queues.values()) queued += q.list.length;
  const m = process.memoryUsage();
  return ['Room: ' + rooms.size + ' (berjalan ' + live + ')  |  Pemain di room: ' + humans + '  |  Antre matchmaking: ' + queued,
    'Akun: ' + store.listAll().length + '  |  Uptime: ' + Math.floor(process.uptime() / 60) + ' menit  |  RAM: ' + Math.round(m.rss / 1048576) + ' MB',
    'Pembayaran manual: ' + (topup.CFG.manual.enabled ? (topup.CFG.manual.info ? 'AKTIF' : 'AKTIF tapi PAY_INFO belum diisi') : 'mati') + '  |  Midtrans: ' + (topup.midOn() ? 'AKTIF (' + (topup.CFG.midtrans.prod ? 'PRODUCTION' : 'sandbox') + ')' : 'mati') + '  |  Email OTP: ' + (process.env.SMTP_HOST ? 'SMTP' : 'mode uji') + '  |  Google: ' + (process.env.GOOGLE_CLIENT_ID ? 'aktif' : 'mati')].join('\n');
}
var runner = term.makeRunner({ store, topup, status: statusText });

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n=== Dead Dumb server (port ' + PORT + ') ===');
  console.log('Terminal admin (terkunci sandi): http://localhost:' + PORT + (ROOT ? '/term' : '/'));
  console.log('Game: ' + (ROOT ? 'disajikan dari ' + ROOT : 'tidak disajikan (pakai aplikasi APK / EXE / Linux)'));
  console.log('Data: ' + (process.env.DATA_DIR || path.join(__dirname, 'data')));
  console.log('Sandi terminal: ' + (process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD_HASH ? 'dari environment' : 'bawaan (hash di term.js); ganti lewat ADMIN_PASSWORD'));
  console.log('Tekan Ctrl+C untuk berhenti.\n');
});

// ---------- konsol TTY lokal (terkunci sandi) ----------
term.startTTY(runner);

// simpan data saat dihentikan (Ctrl+C / kill)
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { store.flush(); process.exit(0); });
