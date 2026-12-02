// Relay LAN Mini Royale 3D (tanpa dependensi). Dipakai oleh:
//   - aplikasi EXE / Linux (tombol "JADI HOST" di game) lewat electron/main.js
//   - PC tanpa aplikasi:  node lan/lan-relay.js [port]
// Protokol sama dengan server online (join / lobby / start / m / back / left / host / ping), tanpa matchmaking, dompet & hadiah.
const net = require('net'), crypto = require('crypto'), os = require('os');
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11', MAXP = 1 << 20, MAX_ROOM = 12;

function frame(op, payload) {
  const n = payload.length; let h;
  if (n < 126) h = Buffer.from([0x80 | op, n]);
  else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, payload]);
}
function ips() {
  const r = [];
  for (const [n, L] of Object.entries(os.networkInterfaces())) for (const a of L || []) if (a.family === 'IPv4' && !a.internal) r.push(a.address);
  return r;
}
function startRelay(port) {
  const rooms = new Map(), conns = new Set(); let uid = 0;
  const send = (c, o) => { if (c.dead) return; try { c.sock.write(frame(1, Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)))); } catch (e) { } };
  const list = r => [...r.players.values()].map(p => ({ id: p.id, name: p.name, cols: p.cols }));
  const bcast = (r, o, ex) => { for (const p of r.players.values()) if (p !== ex) send(p, o); };
  function checkReset(r) {
    if (!r.started) return;
    if (Date.now() - r.t0 > 30 * 60 * 1000 || [...r.players.values()].every(p => p.back)) { r.started = false; for (const p of r.players.values()) p.back = false; bcast(r, { t: 'lobby', players: list(r), host: r.host }); }
  }
  function onClose(c) {
    conns.delete(c);
    const r = c.room; if (!r || !c.id) return; c.room = null; r.players.delete(c.id);
    if (!r.players.size) { rooms.delete(r.name); return; }
    bcast(r, { t: 'left', id: c.id });
    if (r.host === c.id) { r.host = r.players.keys().next().value; bcast(r, { t: 'host', id: r.host }); }
    if (r.started) checkReset(r); else bcast(r, { t: 'lobby', players: list(r), host: r.host });
  }
  function kill(c) { if (c.dead) return; c.dead = true; try { c.sock.destroy(); } catch (e) { } onClose(c); }
  function onMsg(c, txt) {
    let m; try { m = JSON.parse(txt); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping') return send(c, { t: 'pong', c: m.c });
    if (m.t === 'join') {
      if (c.id) return;
      const name = String(m.name || 'Pemain').replace(/[<>&"]/g, '').slice(0, 14) || 'Pemain';
      const rn = String(m.room || 'LAN').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12) || 'LAN';
      let r = rooms.get(rn);
      if (r && r.started) return send(c, { t: 'err', m: 'Match sedang berjalan. Tunggu selesai.' });
      if (r && r.players.size >= MAX_ROOM) return send(c, { t: 'err', m: 'Room penuh.' });
      if (!r) { r = { name: rn, players: new Map(), host: null, started: false, t0: 0 }; rooms.set(rn, r); }
      c.id = 'p' + (++uid); c.name = name; c.room = r; c.back = false;
      c.cols = (m.cols && typeof m.cols === 'object' && JSON.stringify(m.cols).length < 6000) ? Object.assign({}, m.cols) : {};
      delete c.cols.ex;   // skin eksklusif hanya diverifikasi server online
      r.players.set(c.id, c); if (!r.host) r.host = c.id;
      send(c, { t: 'joined', id: c.id, room: rn, host: r.host, players: list(r) });
      bcast(r, { t: 'lobby', players: list(r), host: r.host }, c);
      return;
    }
    const r = c.room; if (!r) return;
    if (m.t === 'start') {
      if (c.id !== r.host || r.started) return;
      r.started = true; r.t0 = Date.now(); for (const p of r.players.values()) p.back = false;
      const mode = [1, 2, 3, 4].includes(+m.mode) ? +m.mode : 1, pls = list(r), total = Math.max(pls.length, Math.min(100, +m.total || 16));
      bcast(r, { t: 'start', players: pls, total, host: r.host, seed: (Math.random() * 2147483647) | 0 || 1, mode, map: m.map === 'vivid' ? 'vivid' : 'green' });
    } else if (m.t === 'm') {
      const o = { t: 'm', from: c.id, d: m.d };
      if (m.to) { const p = r.players.get(m.to); if (p && p !== c) send(p, o); } else bcast(r, o, c);
    } else if (m.t === 'back') { c.back = true; checkReset(r); }
  }
  function onData(c, chunk) {
    c.buf = Buffer.concat([c.buf, chunk]);
    for (;;) {
      const b = c.buf; if (b.length < 2) return;
      const fin = b[0] & 128, op = b[0] & 15, masked = b[1] & 128; let len = b[1] & 127, off = 2;
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
      if (len > MAXP) return kill(c);
      const ml = masked ? 4 : 0; if (b.length < off + ml + len) return;
      const pl = Buffer.from(b.subarray(off + ml, off + ml + len));
      if (masked) { const mk = b.subarray(off, off + 4); for (let i = 0; i < pl.length; i++) pl[i] ^= mk[i & 3]; }
      c.buf = b.subarray(off + ml + len);
      if (op === 8) { try { c.sock.write(frame(8, Buffer.alloc(0))); } catch (e) { } return kill(c); }
      if (op === 9) { try { c.sock.write(frame(10, pl)); } catch (e) { } continue; }
      if (op === 10) continue;
      if (op === 1 || op === 2) c.frag = { parts: [pl] }; else if (op === 0 && c.frag) c.frag.parts.push(pl); else continue;
      if (fin) { const t = Buffer.concat(c.frag.parts).toString(); c.frag = null; onMsg(c, t); }
    }
  }
  const server = net.createServer(sock => {
    const c = { sock, buf: Buffer.alloc(0), hs: false, dead: false, id: null, room: null };
    conns.add(c); sock.setNoDelay(true);
    let head = Buffer.alloc(0);
    sock.on('data', d => {
      try {
        if (c.hs) return onData(c, d);
        head = Buffer.concat([head, d]); if (head.length > 8192) return kill(c);
        const e = head.indexOf('\r\n\r\n'); if (e < 0) return;
        const txt = head.subarray(0, e).toString(), rest = head.subarray(e + 4);
        const key = /sec-websocket-key:\s*(.+)/i.exec(txt);
        if (!key || !/upgrade:\s*websocket/i.test(txt)) {   // bukan WebSocket: balas teks sederhana (uji koneksi)
          sock.end('HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\nMini Royale LAN host\r\n'); return kill(c);
        }
        const acc = crypto.createHash('sha1').update(key[1].trim() + GUID).digest('base64');
        sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
        c.hs = true; if (rest.length) onData(c, rest);
      } catch (e) { kill(c); }
    });
    sock.on('close', () => kill(c)); sock.on('error', () => kill(c));
  });
  return new Promise((ok, no) => {
    server.once('error', no);
    server.listen(port, '0.0.0.0', () => ok({
      port: server.address().port, ips: ips,
      stop() { for (const c of [...conns]) kill(c); try { server.close(); } catch (e) { } }
    }));
  });
}
module.exports = { startRelay, ips };

if (require.main === module) {
  const port = +process.env.PORT || +process.argv[2] || 8080;
  startRelay(port).then(r => {
    console.log('Host LAN Mini Royale aktif di port ' + r.port + '. Teman memasukkan salah satu IP ini di game (MODE LAN):');
    const l = ips(); if (!l.length) console.log('  (tidak ada jaringan: nyalakan hotspot / WiFi)'); l.forEach(a => console.log('  ' + a));
  }, e => { console.error('Gagal: ' + e.message); process.exit(1); });
}
