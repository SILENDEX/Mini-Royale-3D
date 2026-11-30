// Teman: tambah / terima / hapus, status online & di room, undangan ke room.
// Data permanen (daftar teman & permintaan) disimpan di akun (store); status online & undangan hanya di memori.
'use strict';
const store = require('./store');
const MAX_FRIENDS = 50, MAX_REQ = 30, ONLINE_MS = 30000, INV_MS = 120000;
const invites = new Map();   // idAkunTujuan -> [{from, fname, room, t}]

const acc = tok => store.get(tok, null, false);
const arr = (a, k) => (a[k] = Array.isArray(a[k]) ? a[k] : []);
const nm = a => a ? a.name : '?';

function add(tok, id) {
  const a = acc(tok); if (!a) return { err: 'Akun belum terdaftar' };
  const t = store.byId(id); if (!t) return { err: 'ID teman tidak ditemukan' };
  if (t === a) return { err: 'Itu ID kamu sendiri' };
  if (arr(a, 'friends').includes(t.id)) return { err: 'Sudah berteman' };
  if (arr(a, 'fin').includes(t.id)) return accept(tok, t.id);          // dia sudah mengajak kamu -> langsung berteman
  if (arr(t, 'fin').includes(a.id)) return { err: 'Permintaan sudah terkirim, tunggu dia menerima' };
  if (a.friends.length >= MAX_FRIENDS) return { err: 'Daftar temanmu penuh (' + MAX_FRIENDS + ')' };
  if (t.fin.length >= MAX_REQ) return { err: 'Permintaan teman dia sedang penuh' };
  t.fin.push(a.id); store.note(t, a.name + ' (' + a.id + ') ingin berteman denganmu'); store.save();
  return { ok: 1, name: t.name, sent: 1 };
}
function accept(tok, id) {
  const a = acc(tok); if (!a) return { err: 'Akun belum terdaftar' };
  const t = store.byId(id); if (!t) return { err: 'ID tidak ditemukan' };
  const i = arr(a, 'fin').indexOf(t.id); if (i < 0) return { err: 'Tidak ada permintaan dari dia' };
  a.fin.splice(i, 1);
  if (a.friends === undefined) a.friends = [];
  if (a.friends.length >= MAX_FRIENDS || arr(t, 'friends').length >= MAX_FRIENDS) { store.save(); return { err: 'Daftar teman penuh' }; }
  if (!arr(a, 'friends').includes(t.id)) a.friends.push(t.id);
  if (!arr(t, 'friends').includes(a.id)) t.friends.push(a.id);
  const j = arr(t, 'fin').indexOf(a.id); if (j >= 0) t.fin.splice(j, 1);
  store.note(t, a.name + ' menerima pertemananmu'); store.save();
  return { ok: 1, name: t.name };
}
function reject(tok, id) {
  const a = acc(tok); if (!a) return { err: 'Akun belum terdaftar' };
  const i = arr(a, 'fin').indexOf(String(id || '').toUpperCase()); if (i >= 0) { a.fin.splice(i, 1); store.save(); }
  return { ok: 1 };
}
function remove(tok, id) {
  const a = acc(tok); if (!a) return { err: 'Akun belum terdaftar' };
  id = String(id || '').toUpperCase();
  const i = arr(a, 'friends').indexOf(id); if (i >= 0) a.friends.splice(i, 1);
  const t = store.byId(id); if (t) { const j = arr(t, 'friends').indexOf(a.id); if (j >= 0) t.friends.splice(j, 1); }
  store.save(); return { ok: 1 };
}

// conns: fungsi yang mengembalikan semua koneksi WebSocket aktif {acc, room, q}
function poll(tok, allConns) {
  const a = acc(tok); if (!a) return { err: 'Akun belum terdaftar' };
  a.seen = Date.now();
  const now = Date.now(), where = new Map();   // idAkun -> {st, room, n}
  const want = new Set(arr(a, 'friends'));
  for (const c of allConns()) {
    if (!c.acc || !want.has(c.acc) || c.dead) continue;
    if (c.room) where.set(c.acc, { st: (c.room.mm || c.room.started) ? 'match' : 'room', room: c.room.name, n: c.room.players.size, full: c.room.players.size >= 12, closed: !!(c.room.mm || c.room.started) });
    else if (c.q) where.set(c.acc, { st: 'queue' });
  }
  const friends = [];
  for (const id of a.friends) {
    const f = store.byId(id); if (!f) continue;
    const on = now - (f.seen || 0) < ONLINE_MS, w = where.get(id);
    const o = { id, av: store.avOf(f), pic: f.pic | 0, name: f.name, on: on || !!w, st: w ? w.st : (on ? 'lobby' : 'off') };
    if (w && w.st === 'room' && !w.full) { o.room = w.room; o.n = w.n; }
    friends.push(o);
  }
  const rank = f => !f.on ? 3 : f.st === 'room' ? 0 : f.st === 'lobby' ? 1 : 2;
  friends.sort((x, y) => rank(x) - rank(y) || x.name.localeCompare(y.name));
  const req = arr(a, 'fin').map(id => { const f = store.byId(id); return f ? { id, av: store.avOf(f), pic: f.pic | 0, name: f.name } : null; }).filter(Boolean);
  const list = (invites.get(a.id) || []).filter(v => now - v.t < INV_MS);
  if (list.length) invites.set(a.id, list); else invites.delete(a.id);
  return { ok: 1, me: a.id, friends, req, inv: list.map(v => ({ from: v.from, av: v.fav, pic: v.fpic | 0, name: v.fname, room: v.room, age: Math.floor((now - v.t) / 1000) })) };
}
function invite(tok, id, allConns) {
  const a = acc(tok); if (!a) return { err: 'Akun belum terdaftar' };
  id = String(id || '').toUpperCase();
  if (!arr(a, 'friends').includes(id)) return { err: 'Dia belum jadi temanmu' };
  const mine = [...allConns()].find(c => c.acc === a.id && c.room && !c.dead);
  if (!mine) return { err: 'Kamu belum berada di room' };
  const r = mine.room; if (r.mm || r.started) return { err: 'Room sudah/sedang bermain, tidak bisa mengundang' };
  if (r.players.size >= 12) return { err: 'Room penuh' };
  const l = (invites.get(id) || []).filter(v => v.from !== a.id && Date.now() - v.t < INV_MS);
  l.push({ from: a.id, fname: a.name, fav: store.avOf(a), fpic: a.pic | 0, room: r.name, t: Date.now() }); if (l.length > 5) l.shift();
  invites.set(id, l);
  return { ok: 1 };
}
function declineInvite(tok, from) {
  const a = acc(tok); if (!a) return { err: 'Akun belum terdaftar' };
  const l = (invites.get(a.id) || []).filter(v => v.from !== String(from || '').toUpperCase());
  if (l.length) invites.set(a.id, l); else invites.delete(a.id);
  return { ok: 1 };
}
setInterval(() => { const n = Date.now(); for (const [k, l] of invites) { const f = l.filter(v => n - v.t < INV_MS); if (f.length) invites.set(k, f); else invites.delete(k); } }, 60000).unref();

module.exports = { add, accept, reject, remove, poll, invite, declineInvite };
