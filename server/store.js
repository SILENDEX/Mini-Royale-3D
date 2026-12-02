// Dead Dumb - dompet (Baut & Baut Emas), spin skin eksklusif, hadiah match, gift & top up.
// Semua dihitung & disimpan DI SERVER (data/players.json). Klien hanya menampilkan hasil,
// jadi saldo / skin tidak bisa dipalsukan lewat DevTools.
//   BAUT       : didapat dari main (Battle Royale / Clash) di server -> hadiah match (lihat CFG.reward)
//   BAUT EMAS  : HANYA dari server -> top up (topup.js), voucher, atau gift admin. Tidak bisa didapat dari main.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = process.env.DATA_DIR || path.join(__dirname, 'data'), FILE = path.join(DIR, 'players.json'), KEYF = path.join(DIR, 'admin.key');

// ================= PENGATURAN (ubah sesuka hati) =================
const CFG = {
  goldSpinCost: 5,          // harga 1x Spin Emas (dalam Baut Emas) — satu-satunya jalan mendapat skin Samurai Merah
  goldPity: 10,             // Spin Emas ke-N tanpa skin -> skin pasti
  starter: { bolts: 0, gold: 0 },   // saldo awal akun baru (0 = hanya dari gift server)
  maxAccounts: 50000,
  // skin ganda otomatis ditukar jadi saldo. Spin BAUT hanya mengembalikan Baut (Baut Emas tidak boleh "dicetak" dari main).
  dupRefund: {
    gold: { legend: { bolts: 200, gold: 4 } }
  },
  // ===== HADIAH BAUT DARI MATCH (hanya match lewat server; offline vs bot & HP=HOST tidak dihitung) =====
  reward: {
    dailyCap: 1500,          // maksimum Baut dari match per akun per hari (reset 00:00 WITA)
    botOnlyMul: 0.5,         // pengali bila di room hanya ada 1 pemain manusia (sisanya bot) -> cegah farming
    br: { minSec: 60, minWinSec: 150, base: 10, perKill: 8, maxKills: 25, surviveEvery: 30, survivePer: 2, surviveMax: 30, win: 80, top3: 40, top10: 15, cap: 250 },
    clash: { minSec: 120, base: 15, perKill: 5, maxKills: 20, win: 60, draw: 25, cap: 200 }
  }
};
// Katalog skin eksklusif. Tampilan 3D-nya ada di index.html (kunci SKINS dengan id yang sama).
const SKINS = [
  { id: 'samurai', n: 'Samurai Merah', r: 'legend', d: 'Katana di punggung, aura emas, animasi jalan & lari sendiri.' }
];
const SK = Object.fromEntries(SKINS.map(s => [s.id, s]));
const byRar = r => SKINS.filter(s => s.r === r);
// Tabel hadiah (bobot, total tidak harus 100). type: bolts{min,max} | gold{min,max} | skin{rar}
const TABLE = {
  gold: [
    { w: 45, type: 'bolts', min: 100, max: 300 },
    { w: 30, type: 'gold', min: 2, max: 4 },
    { w: 25, type: 'skin', rar: 'legend' }
  ]
};
const PITY_RAR = { gold: [['legend', 100]] };

// ================= penyimpanan =================
let db = { v: 2, acc: {}, orders: {}, vouchers: {}, ledger: [], alias: {} }, idIdx = new Map(), emailIdx = new Map(), dirty = false, timer = null;
function load() {
  try { fs.mkdirSync(DIR, { recursive: true }); } catch (e) { }
  try { const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (j && j.acc && typeof j.acc === 'object') db = j; } catch (e) { }
  db.alias = db.alias || {}; db.orders = db.orders || {}; db.vouchers = db.vouchers || {}; db.ledger = db.ledger || [];
  for (const [k, a] of Object.entries(db.acc)) {
    idIdx.set(a.id, k); if (a.email) emailIdx.set(a.email, k);
    if (a.skins) for (const id of Object.keys(a.skins)) if (!SK[id]) delete a.skins[id];   // skin eksklusif lama sudah dihapus
    if (a.equip && !SK[a.equip]) a.equip = null;
  }
}
function flush() {
  if (!dirty) return; dirty = false; clearTimeout(timer); timer = null;
  try { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(db)); fs.renameSync(FILE + '.tmp', FILE); } catch (e) { console.error('Gagal menyimpan data:', e.message); }
}
function save() { dirty = true; if (!timer) timer = setTimeout(flush, 400); }
process.on('exit', flush);

// ================= util =================
const hashTok = t => crypto.createHash('sha256').update(String(t)).digest('hex');
// satu akun bisa dipakai banyak perangkat: token perangkat -> kunci akun (lewat login email / Google)
const keyOf = tok => { const k = hashTok(tok), t = db.alias[k]; return t && db.acc[t] ? t : k; };
const okTok = t => typeof t === 'string' && /^[a-f0-9]{32,64}$/.test(t);
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function newId() { for (; ;) { let s = ''; for (let i = 0; i < 6; i++) s += ALPHA[crypto.randomInt(ALPHA.length)]; if (!idIdx.has(s)) return s; } }
const cleanName = n => String(n || 'Pemain').replace(/[<>&"]/g, '').trim().slice(0, 14) || 'Pemain';
const int = (v, lo, hi, d) => { v = Math.trunc(+v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
function pick(list) { // list: [{w,...}]
  const tot = list.reduce((s, q) => s + q.w, 0); let r = crypto.randomInt(1e9) / 1e9 * tot;
  for (const q of list) { if ((r -= q.w) < 0) return q; } return list[list.length - 1];
}
const rnd = (a, b) => a + crypto.randomInt(b - a + 1);

function get(tok, name, create) {
  if (!okTok(tok)) return null;
  const k = keyOf(tok); let a = db.acc[k];
  if (!a) {
    if (!create || Object.keys(db.acc).length >= CFG.maxAccounts) return null;
    a = db.acc[k] = { id: newId(), name: cleanName(name), bolts: CFG.starter.bolts, gold: CFG.starter.gold, skins: {}, equip: null, pityB: 0, pityG: 0, spins: 0, inbox: [], created: Date.now(), seen: Date.now() };
    idIdx.set(a.id, k); save();
  }
  return a;
}
function view(a, drain) {
  const o = { id: a.id, av: avOf(a), pic: a.pic | 0, email: maskEmail(a.email), name: a.name, bolts: a.bolts, gold: a.gold, skins: Object.keys(a.skins), equip: a.equip, pityB: a.pityB, pityG: a.pityG, inbox: a.inbox.slice(), earnToday: earnToday(a), earnCap: CFG.reward.dailyCap,
    g: a.gid ? 1 : 0, gm: a.gid ? a.email : '', gp: a.gid && a.gpic ? 1 : 0 };   // g/gm/gp: terhubung Google, email lengkap (hanya untuk pemilik akun), foto Google tersedia
  if (drain && a.inbox.length) { a.inbox = []; save(); }
  return o;
}
function maskEmail(e) { if (!e) return ''; const [u, d] = e.split('@'); return u.slice(0, 2) + '***@' + d; }
// ---- foto profil (logo): nomor 0..AVN-1; default ditentukan dari ID akun agar tiap pemain langsung punya logo ----
const AVN = 24;   // harus sama dengan jumlah logo di index.html (AVE)
const avOf = a => Number.isInteger(a.av) && a.av >= 0 && a.av < AVN ? a.av : [...String(a.id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % AVN;
function setAvatar(tok, av) {
  const a = get(tok, null, false); if (!a) return { err: 'Akun belum terdaftar' };
  av = Number(av); if (!Number.isInteger(av) || av < 0 || av >= AVN) return { err: 'Foto profil tidak valid' };
  a.av = av; save(); return { ok: 1, me: view(a, false) };
}
// ---- foto profil unggahan: JPEG kecil (klien memotong & mengecilkan ke 160x160), disimpan sebagai berkas di DATA_DIR/avatars ----
const PIC_DIR = path.join(DIR, 'avatars'), PIC_MAX = 40 * 1024;
const picFile = id => /^[A-Z0-9]{6}$/.test(String(id)) ? path.join(PIC_DIR, id + '.jpg') : null;
function setPhoto(tok, b64) {
  const a = get(tok, null, false); if (!a) return { err: 'Akun belum terdaftar' };
  const f = picFile(a.id);
  if (b64 === null || b64 === '' || b64 === undefined) {                       // hapus foto unggahan -> kembali ke logo
    try { fs.unlinkSync(f); } catch (e) { }
    a.pic = 0; save(); return { ok: 1, me: view(a, false) };
  }
  if (typeof b64 !== 'string' || b64.length > PIC_MAX * 1.4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) return { err: 'Gambar tidak valid atau terlalu besar' };
  const buf = Buffer.from(b64, 'base64');
  if (buf.length < 200 || buf.length > PIC_MAX) return { err: 'Ukuran gambar harus di bawah ' + (PIC_MAX >> 10) + ' KB' };
  if (!(buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) || !(buf[buf.length - 2] === 0xFF && buf[buf.length - 1] === 0xD9)) return { err: 'Hanya gambar JPEG yang diterima' };
  try { fs.mkdirSync(PIC_DIR, { recursive: true }); fs.writeFileSync(f + '.tmp', buf); fs.renameSync(f + '.tmp', f); }
  catch (e) { console.error('Gagal menyimpan foto:', e.message); return { err: 'Gagal menyimpan foto' }; }
  a.pic = (Date.now() % 2000000000) + 1; save(); return { ok: 1, me: view(a, false) };
}
// dipakai GET /avatar/<ID>/<versi>.jpg di server.js
function photoOf(id) { const k = idIdx.get(String(id || '').toUpperCase()); const a = k && db.acc[k]; if (!a || !a.pic) return null; const f = picFile(a.id); try { return fs.readFileSync(f); } catch (e) { return null; } }
function clearPhotoById(id) { const k = idIdx.get(String(id || '').toUpperCase()); const a = k && db.acc[k]; if (!a) return false; try { fs.unlinkSync(picFile(a.id)); } catch (e) { } a.pic = 0; save(); return true; }
const catalog = () => SKINS.map(s => ({ id: s.id, n: s.n, r: s.r, d: s.d }));
// peluang ditampilkan ke pemain (transparan) — dihitung dari TABLE
function odds(box) {
  const tot = TABLE[box].reduce((q, x) => q + x.w, 0);
  return TABLE[box].map(x => ({ k: x.type, rar: x.rar || null, min: x.min || 0, max: x.max || 0, p: Math.round(x.w / tot * 1000) / 10 }));
}
const config = () => ({ goldCost: CFG.goldSpinCost, goldPity: CFG.goldPity, odds: { gold: odds('gold') }, pityRar: { gold: PITY_RAR.gold }, dailyCap: CFG.reward.dailyCap });
const note = (a, m) => { a.inbox.push({ m, t: Date.now() }); if (a.inbox.length > 20) a.inbox.shift(); };

// ================= API pemain =================
function me(tok, name) {
  const a = get(tok, name, true); if (!a) return { err: 'Token tidak valid / server penuh' };
  a.seen = Date.now(); if (name) { const n = cleanName(name); if (n !== a.name) { a.name = n; save(); } }
  return { ok: 1, me: view(a, true), cat: catalog(), cfg: config() };
}
function spin(tok, box) {
  const a = get(tok, null, false); if (!a) return { err: 'Akun belum terdaftar' };
  if (box !== 'gold') return { err: 'Hanya Spin Emas (' + CFG.goldSpinCost + ' Baut Emas) yang tersedia' };
  if (a.skins.samurai) return { err: 'Kamu sudah memiliki skin Samurai Merah' };
  const cost = CFG.goldSpinCost, cur = 'gold';
  if (a[cur] < cost) return { err: 'Baut Emas tidak cukup' };
  a[cur] -= cost; a.spins++;
  const pk = 'pityG', limit = CFG.goldPity;
  let hit = ++a[pk] >= limit ? { type: 'skin', rar: pick(PITY_RAR[box].map(([r, w]) => ({ w, rar: r }))).rar, pity: 1 } : pick(TABLE[box]);
  const res = { type: hit.type };
  if (hit.type === 'bolts') { res.amount = rnd(hit.min, hit.max); a.bolts += res.amount; }
  else if (hit.type === 'gold') { res.amount = rnd(hit.min, hit.max); a.gold += res.amount; }
  else {
    const pool = byRar(hit.rar), s = pool[crypto.randomInt(pool.length)];
    res.skin = s.id; res.rar = s.r; a[pk] = 0; if (hit.pity) res.pity = 1;
    if (a.skins[s.id]) { const rf = CFG.dupRefund[box][s.r] || { bolts: 0, gold: 0 }; res.dup = 1; res.refund = { bolts: rf.bolts, gold: rf.gold }; a.bolts += rf.bolts; a.gold += rf.gold; }
    else a.skins[s.id] = 1;
  }
  save();
  return { ok: 1, res, me: view(a, false) };
}
function equip(tok, skin) {
  const a = get(tok, null, false); if (!a) return { err: 'Akun belum terdaftar' };
  if (skin === null || skin === '' || skin === undefined) a.equip = null;
  else if (SK[skin] && a.skins[skin]) a.equip = skin;
  else return { err: 'Kamu belum memiliki skin ini' };
  save(); return { ok: 1, me: view(a, false) };
}
// skin yang dipakai (tervalidasi) untuk token — dipakai server saat pemain masuk room
function equippedFor(tok) { const a = get(tok, null, false); return a && a.equip && a.skins[a.equip] && SK[a.equip] ? a.equip : null; }

// ================= login email / Google (server.js -> auth.js memverifikasi dulu, baru memanggil login) =================
const normEmail = e => { e = String(e || '').trim().toLowerCase(); return e.length <= 120 && /^[^\s@<>\"]{1,64}@[a-z0-9.-]{1,60}\.[a-z]{2,24}$/.test(e) ? e : ''; };
// Email sudah punya akun -> perangkat ini pindah ke akun itu (saldo akun perangkat ini TIDAK digabung: mencegah lompat batas harian lewat banyak akun).
// Email baru -> ditautkan ke akun perangkat ini (saldo & skin tetap).
// foto akun Google: hanya URL https dari lh<N>.googleusercontent.com (mencegah SSRF), diambil server saat pemain menekan PAKAI FOTO GOOGLE
const GPIC_RE = /^https:\/\/lh[0-9]\.googleusercontent\.com\/[A-Za-z0-9_\-\/.%]{1,400}(=[A-Za-z0-9\-]{1,30})?$/;
const gpicOk = u => typeof u === 'string' && u.length <= 500 && GPIC_RE.test(u);
const gpicSized = u => u.replace(/=[A-Za-z0-9\-]{1,30}$/, '') + '=s160-c';
function googlePic(tok) { const a = get(tok, null, false); return a && a.gid && a.gpic && gpicOk(a.gpic) ? gpicSized(a.gpic) : ''; }
function login(tok, email, gid, gpic) {
  if (!okTok(tok)) return { err: 'Token tidak valid' };
  email = normEmail(email); if (!email) return { err: 'Email tidak valid' };
  const own = hashTok(tok), cur = keyOf(tok), ek = emailIdx.get(email); let a, moved = 0;
  if (ek && db.acc[ek]) { if (cur !== ek) { db.alias[own] = ek; moved = 1; } a = db.acc[ek]; }
  else {
    a = db.acc[cur] || get(tok, null, true); if (!a) return { err: 'Server penuh' };
    if (a.email && a.email !== email) return { err: 'Akun ini sudah terhubung ke ' + maskEmail(a.email) + '. Keluar dulu untuk memakai email lain.' };
    a.email = email; emailIdx.set(email, keyOf(tok));
  }
  if (gid && !a.gid) a.gid = String(gid).slice(0, 40);
  if (gid && gpicOk(gpic)) a.gpic = String(gpic);   // URL foto akun Google (diperbarui tiap login Google)
  a.seen = Date.now(); logL(a, 0, 0, 'login'); save();
  return { ok: 1, moved, me: view(a, true), cat: catalog(), cfg: config() };
}
function logout(tok) { if (!okTok(tok)) return { err: 'Token tidak valid' }; delete db.alias[hashTok(tok)]; save(); return { ok: 1 }; }

// ================= saldo, catatan (ledger) & hadiah match =================
function logL(a, b, g, why) { db.ledger.push({ t: Date.now(), id: a.id, b, g, why }); if (db.ledger.length > 3000) db.ledger.splice(0, db.ledger.length - 3000); }
// satu-satunya pintu penambahan saldo dari luar (top up, voucher, gift, hadiah match)
function credit(a, b, g, why, msg) {
  b = int(b, 0, 1e9, 0); g = int(g, 0, 1e9, 0); if (!b && !g) return;
  a.bolts += b; a.gold += g; logL(a, b, g, why);
  if (msg) note(a, msg);
  save();
}
const dayKey = () => Math.floor((Date.now() + 8 * 3600e3) / 864e5);   // hari WITA (UTC+8)
function earnToday(a) { return a.earn && a.earn.d === dayKey() ? a.earn.n : 0; }

// Dipanggil server.js saat pemain mengirim hasil match lewat WebSocket. info.elapsed & info.humans dihitung SERVER, bukan klien.
function matchReward(tok, info) {
  const a = get(tok, null, false); if (!a) return { none: 1, why: 'Akun belum terdaftar' };
  const R = CFG.reward, kind = info.kind === 'clash' ? 'clash' : 'br', Q = R[kind], el = Math.max(0, +info.elapsed || 0);
  if (el < Q.minSec) return { none: 1, why: 'Match terlalu singkat untuk mendapat Baut' };
  const total = int(info.total, 1, 100, 16), parts = []; let amt = 0;
  const kmax = Math.min(Q.maxKills, Math.floor(el / 5), kind === 'br' ? total - 1 : 99), kills = Math.min(int(info.kills, 0, 999, 0), Math.max(0, kmax));
  const add = (lab, n) => { if (n > 0) { parts.push([lab, n]); amt += n; } };
  add(kind === 'br' ? 'Ikut Battle Royale' : 'Ikut Clash', Q.base);
  add('Kill ×' + kills, kills * Q.perKill);
  if (kind === 'br') {
    add('Bertahan ' + Math.floor(el / 60) + ' mnt', Math.min(Q.surviveMax, Math.floor(el / Q.surviveEvery) * Q.survivePer));
    const rank = int(info.rank, 1, total, total);
    if (info.win && el >= Q.minWinSec) add('Juara 1', Q.win); else if (rank <= 3) add('Top 3', Q.top3); else if (rank <= 10) add('Top 10', Q.top10);
  } else {
    if (info.win) add('Menang Clash', Q.win); else if (info.draw) add('Seri', Q.draw);
  }
  amt = Math.min(amt, Q.cap);
  if (int(info.humans, 1, 100, 1) <= 1) { const m = Math.floor(amt * R.botOnlyMul); parts.push(['Lawan bot saja ×' + R.botOnlyMul, m - amt]); amt = m; }
  const left = R.dailyCap - earnToday(a); let capped = 0;
  if (left <= 0) return { none: 1, why: 'Batas Baut harian (' + R.dailyCap + ') sudah tercapai — kembali lagi besok' };
  if (amt > left) { amt = left; capped = 1; }
  if (amt <= 0) return { none: 1, why: 'Tidak ada Baut dari match ini' };
  a.earn = { d: dayKey(), n: earnToday(a) + amt }; a.matches = (a.matches | 0) + 1;
  credit(a, amt, 0, 'match:' + kind);
  return { ok: 1, amount: amt, parts, capped, bolts: a.bolts, gold: a.gold, today: a.earn.n, cap: R.dailyCap };
}

// ================= admin / gift =================
let adminKey = process.env.ADMIN_KEY || '';
function initAdmin() {
  if (!adminKey) { try { adminKey = fs.readFileSync(KEYF, 'utf8').trim(); } catch (e) { } }
  if (!adminKey) { adminKey = crypto.randomBytes(12).toString('hex'); try { fs.writeFileSync(KEYF, adminKey + '\n', { mode: 0o600 }); } catch (e) { } }
  return adminKey;
}
function checkKey(k) {
  const x = Buffer.from(String(k || '')), y = Buffer.from(adminKey);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function find(q) { // q: id pemain / nama (harus unik) / '*' semua
  q = String(q || '').trim(); if (!q) return { err: 'Tujuan kosong' };
  if (q === '*' || q.toLowerCase() === 'all' || q.toLowerCase() === 'semua') return { list: Object.values(db.acc) };
  const k = idIdx.get(q.toUpperCase()); if (k) return { list: [db.acc[k]] };
  const l = Object.values(db.acc).filter(a => a.name.toLowerCase() === q.toLowerCase());
  if (!l.length) return { err: 'Pemain "' + q + '" tidak ditemukan (pakai ID 6 huruf dari layar SKIN)' };
  if (l.length > 1) return { err: l.length + ' pemain bernama "' + q + '" — pakai ID: ' + l.map(a => a.id).join(', ') };
  return { list: l };
}
function gift(o) {
  const f = find(o.to); if (f.err) return f;
  const b = int(o.bolts, -1e9, 1e9, 0), g = int(o.gold, -1e9, 1e9, 0), sk = o.skin ? String(o.skin) : '';
  if (sk && !SK[sk]) return { err: 'Skin "' + sk + '" tidak ada. Pilihan: ' + SKINS.map(s => s.id).join(', ') };
  if (!b && !g && !sk) return { err: 'Isi bolts / gold / skin' };
  const msg = String(o.msg || '').replace(/[<>&"]/g, '').slice(0, 60);
  for (const a of f.list) {
    a.bolts = Math.max(0, a.bolts + b); a.gold = Math.max(0, a.gold + g); logL(a, b, g, 'gift');
    const parts = []; if (b > 0) parts.push('+' + b + ' Baut'); if (g > 0) parts.push('+' + g + ' Baut Emas');
    if (sk && !a.skins[sk]) { a.skins[sk] = 1; parts.push('skin ' + SK[sk].n); }
    if (parts.length) note(a, 'Hadiah dari server: ' + parts.join(', ') + (msg ? ' — ' + msg : ''));
  }
  save(); return { ok: 1, n: f.list.length, to: f.list.length === 1 ? f.list[0].id + ' (' + f.list[0].name + ')' : 'semua pemain' };
}
const listAll = () => Object.values(db.acc).map(a => ({ id: a.id, name: a.name, bolts: a.bolts, gold: a.gold, skins: Object.keys(a.skins), equip: a.equip, spins: a.spins, seen: a.seen }));

load();
const byId = id => { const k = idIdx.get(String(id || '').trim().toUpperCase()); return k ? db.acc[k] : null; };
module.exports = { googlePic, gpicOk, gpicSized, avOf, setAvatar, setPhoto, photoOf, clearPhotoById, AVN, byId, CFG, SKINS, login, logout, normEmail, me, spin, equip, equippedFor, gift, listAll, initAdmin, checkKey, flush, matchReward, credit, get, find, save, note, int, db, logL };
