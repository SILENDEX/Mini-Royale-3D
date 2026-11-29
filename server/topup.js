// Mini Royale 3D - TOP UP Baut Emas (hanya server yang boleh menambah Baut Emas).
// Tiga jalur, semua berujung ke store.credit() dan bersifat idempoten (satu order tidak bisa dikreditkan dua kali):
//   1. MANUAL   : pemain buat order -> transfer (QRIS / e-wallet / bank) sesuai nominal -> admin konfirmasi (`paid <ORDER>`).
//   2. MIDTRANS : (opsional) pembayaran otomatis lewat Midtrans Snap + webhook. Butuh akun merchant & server HTTPS publik.
//   3. VOUCHER  : admin membuat kode (`voucher 60`), dijual lewat WA / marketplace, pemain menukar di dalam game.
'use strict';
const https = require('https'), crypto = require('crypto');
const st = require('./store');
const E = process.env;

// ================= PENGATURAN (ubah sesuka hati) =================
const CFG = {
  // Paket top up. price = Rupiah. bonus = Baut Emas tambahan. Ganti harga/jumlah sesuai kebijakanmu.
  packs: [
    { id: 'g25', gold: 25, bonus: 0, price: 5000 },
    { id: 'g60', gold: 60, bonus: 5, price: 10000 },
    { id: 'g130', gold: 130, bonus: 15, price: 20000 },
    { id: 'g350', gold: 350, bonus: 50, price: 50000 },
    { id: 'g750', gold: 750, bonus: 150, price: 100000 }
  ],
  maxPending: 3,            // maksimum order belum dibayar per akun
  expireHours: 24,          // order belum dibayar kedaluwarsa setelah N jam
  manual: {
    enabled: E.PAY_MANUAL !== '0',
    // Tulis cara bayar yang tampil di game (nomor QRIS/DANA/rekening a.n. siapa). Bisa juga lewat env PAY_INFO.
    info: E.PAY_INFO || '',
    contact: E.PAY_CONTACT || '',   // mis. "WA 08xx-xxxx-xxxx" untuk kirim bukti bayar (opsional)
    uniqueCode: true                // tambah 1-499 rupiah unik ke nominal agar transfer mudah dicocokkan
  },
  midtrans: { serverKey: E.MIDTRANS_SERVER_KEY || '', prod: E.MIDTRANS_PROD === '1' }
};
const midOn = () => !!CFG.midtrans.serverKey;
const PACK = Object.fromEntries(CFG.packs.map(p => [p.id, p]));
const db = st.db, ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rid = (n) => { let s = ''; for (let i = 0; i < n; i++) s += ALPHA[crypto.randomInt(ALPHA.length)]; return s; };
const safeEq = (x, y) => { x = Buffer.from(String(x || '')); y = Buffer.from(String(y || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const total = p => p.gold + p.bonus;

// ================= order =================
function sweep() {
  const lim = Date.now() - CFG.expireHours * 3600e3; let n = 0;
  for (const o of Object.values(db.orders)) if (o.status === 'pending' && o.created < lim) { o.status = 'expired'; n++; }
  // buang order lama yang sudah selesai (>120 hari) supaya file tidak membengkak
  const old = Date.now() - 120 * 864e5;
  for (const [k, o] of Object.entries(db.orders)) if (o.status !== 'pending' && o.created < old) delete db.orders[k];
  if (n) st.save();
}
setInterval(sweep, 10 * 60 * 1000).unref();

function pubOrder(o) {
  return { id: o.id, gold: o.gold, price: o.price, status: o.status, method: o.method, created: o.created, paid: o.paid || 0, url: o.url || '' };
}
function myOrders(a) { return Object.values(db.orders).filter(o => o.pid === a.id).sort((x, y) => y.created - x.created).slice(0, 8).map(pubOrder); }

function shop(tok) {
  const a = st.get(tok, null, false); if (!a) return { err: 'Akun belum terdaftar' };
  sweep();
  return {
    ok: 1, cur: 'Rp',
    packs: CFG.packs.map(p => ({ id: p.id, gold: p.gold, bonus: p.bonus, price: p.price })),
    methods: { manual: CFG.manual.enabled, midtrans: midOn() },
    manual: { info: CFG.manual.info, contact: CFG.manual.contact },
    orders: myOrders(a), gold: a.gold
  };
}

function uniqueAmount(base) {
  const used = new Set(Object.values(db.orders).filter(o => o.status === 'pending' && o.method === 'manual').map(o => o.price));
  for (let i = 0; i < 60; i++) { const n = base + 1 + crypto.randomInt(499); if (!used.has(n)) return n; }
  return base;
}

function snap(o, a) {
  return new Promise((res, rej) => {
    const body = JSON.stringify({
      transaction_details: { order_id: o.id, gross_amount: o.price },
      item_details: [{ id: o.pack, price: o.price, quantity: 1, name: (o.gold + ' Baut Emas').slice(0, 50) }],
      customer_details: { first_name: String(a.name).slice(0, 20) },
      expiry: { unit: 'hours', duration: CFG.expireHours }
    });
    const rq = https.request({
      host: CFG.midtrans.prod ? 'app.midtrans.com' : 'app.sandbox.midtrans.com', path: '/snap/v1/transactions', method: 'POST', timeout: 12000,
      headers: { 'content-type': 'application/json', accept: 'application/json', authorization: 'Basic ' + Buffer.from(CFG.midtrans.serverKey + ':').toString('base64'), 'content-length': Buffer.byteLength(body) }
    }, r => {
      let d = ''; r.on('data', c => { d += c; if (d.length > 20000) r.destroy(); });
      r.on('end', () => { try { const j = JSON.parse(d); j.redirect_url ? res(j) : rej(new Error(String(j.error_messages || j.status_message || 'Midtrans menolak'))); } catch (e) { rej(e); } });
    });
    rq.on('error', rej); rq.on('timeout', () => rq.destroy(new Error('Midtrans timeout')));
    rq.end(body);
  });
}

// method: 'manual' | 'midtrans'. Mengembalikan objek atau Promise.
function create(tok, packId, method) {
  const a = st.get(tok, null, false); if (!a) return { err: 'Akun belum terdaftar' };
  const p = PACK[packId]; if (!p) return { err: 'Paket tidak dikenal' };
  method = method === 'midtrans' ? 'midtrans' : 'manual';
  if (method === 'manual' && !CFG.manual.enabled) return { err: 'Top up manual dimatikan' };
  if (method === 'midtrans' && !midOn()) return { err: 'Pembayaran online belum diaktifkan' };
  sweep();
  if (Object.values(db.orders).filter(o => o.pid === a.id && o.status === 'pending').length >= CFG.maxPending) return { err: 'Masih ada ' + CFG.maxPending + ' order belum dibayar. Bayar atau batalkan dulu.' };
  let id; do { id = 'TU' + rid(8); } while (db.orders[id]);
  const o = db.orders[id] = { id, pid: a.id, name: a.name, pack: p.id, gold: total(p), price: method === 'manual' && CFG.manual.uniqueCode ? uniqueAmount(p.price) : p.price, method, status: 'pending', created: Date.now() };
  st.save();
  if (method === 'manual') return { ok: 1, order: pubOrder(o) };
  return snap(o, a).then(j => { o.url = j.redirect_url; o.ref = j.token; st.save(); return { ok: 1, order: pubOrder(o) }; })
    .catch(e => { delete db.orders[id]; st.save(); console.error('[topup] Snap gagal:', e.message); return { err: 'Gagal membuat pembayaran online: ' + e.message }; });
}

function cancel(tok, id) {
  const a = st.get(tok, null, false); if (!a) return { err: 'Akun belum terdaftar' };
  const o = db.orders[String(id)]; if (!o || o.pid !== a.id) return { err: 'Order tidak ditemukan' };
  if (o.status !== 'pending') return { err: 'Order sudah ' + o.status };
  o.status = 'cancelled'; st.save(); return { ok: 1, orders: myOrders(a) };
}

// satu-satunya tempat Baut Emas dari top up dikreditkan. Idempoten.
function markPaid(o, how) {
  if (o.status === 'paid') return { err: 'Order ' + o.id + ' sudah dibayar sebelumnya' };
  const k = st.find(o.pid); if (k.err) return { err: 'Akun order tidak ditemukan' };
  const a = k.list[0];
  o.status = 'paid'; o.paid = Date.now(); o.how = how;
  st.credit(a, 0, o.gold, 'topup:' + o.id, 'Top up berhasil: +' + o.gold + ' Baut Emas');
  console.log('[topup] ' + o.id + ' LUNAS (' + how + ') +' + o.gold + ' Emas -> ' + a.id + ' (' + a.name + ')');
  return { ok: 1, order: o.id, to: a.id + ' (' + a.name + ')', gold: o.gold };
}

// ================= Midtrans webhook =================
// Midtrans mengirim POST JSON ke  https://DOMAINMU/api/pay/midtrans  (isi di Dashboard Midtrans > Settings > Payment > Notification URL)
function midtransHook(m) {
  if (!midOn()) return { err: 'Midtrans tidak aktif' };
  const need = ['order_id', 'status_code', 'gross_amount', 'signature_key', 'transaction_status'];
  for (const k of need) if (typeof m[k] !== 'string') return { err: 'Payload tidak lengkap' };
  const sig = crypto.createHash('sha512').update(m.order_id + m.status_code + m.gross_amount + CFG.midtrans.serverKey).digest('hex');
  if (!safeEq(m.signature_key, sig)) return { err: 'Tanda tangan tidak valid' };
  const o = db.orders[m.order_id]; if (!o || o.method !== 'midtrans') return { ok: 1, ignored: 1 };
  if (Math.round(parseFloat(m.gross_amount)) !== o.price) { console.error('[topup] nominal tidak cocok untuk', o.id, m.gross_amount, 'vs', o.price); return { err: 'Nominal tidak cocok' }; }
  const ts = m.transaction_status, fr = m.fraud_status;
  if (ts === 'settlement' || (ts === 'capture' && (!fr || fr === 'accept'))) { const r = markPaid(o, 'midtrans:' + String(m.transaction_id || '').slice(0, 40)); return r.err ? { ok: 1, dup: 1 } : { ok: 1 }; }
  if (['expire', 'cancel', 'deny', 'failure'].includes(ts) && o.status === 'pending') { o.status = ts === 'expire' ? 'expired' : 'cancelled'; st.save(); }
  return { ok: 1 };
}

// ================= voucher =================
function normCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20); }
const fmtCode = c => c.match(/.{1,4}/g).join('-');
function makeVouchers(gold, bolts, count, noteTxt) {
  gold = st.int(gold, 0, 1e6, 0); bolts = st.int(bolts, 0, 1e7, 0); count = st.int(count, 1, 500, 1);
  if (!gold && !bolts) return { err: 'Isi jumlah emas dan/atau baut' };
  const out = [];
  for (let i = 0; i < count; i++) {
    let c; do { c = rid(12); } while (db.vouchers[c]);
    db.vouchers[c] = { gold, bolts, note: String(noteTxt || '').replace(/[<>&"]/g, '').slice(0, 40), created: Date.now(), used: 0 };
    out.push(fmtCode(c));
  }
  st.save(); return { ok: 1, codes: out, gold, bolts };
}
function redeem(tok, code) {
  const a = st.get(tok, null, false); if (!a) return { err: 'Akun belum terdaftar' };
  const now = Date.now(); a.vt = a.vt && now - a.vt.t < 10 * 60e3 ? a.vt : { n: 0, t: now };
  if (a.vt.n >= 8) return { err: 'Terlalu banyak kode salah. Coba lagi dalam beberapa menit.' };
  const c = normCode(code), v = db.vouchers[c];
  if (!v) { a.vt.n++; return { err: 'Kode voucher tidak valid' }; }
  if (v.used) return { err: 'Kode voucher sudah dipakai' };
  v.used = now; v.by = a.id;
  const parts = []; if (v.gold) parts.push('+' + v.gold + ' Baut Emas'); if (v.bolts) parts.push('+' + v.bolts + ' Baut');
  st.credit(a, v.bolts, v.gold, 'voucher:' + c.slice(0, 4), 'Voucher berhasil: ' + parts.join(', '));
  return { ok: 1, gold: v.gold, bolts: v.bolts, balance: { gold: a.gold, bolts: a.bolts } };
}
const listVouchers = (onlyFree) => Object.entries(db.vouchers).filter(([, v]) => !onlyFree || !v.used).map(([c, v]) => ({ code: fmtCode(c), gold: v.gold, bolts: v.bolts, note: v.note, used: v.used, by: v.by || '' }));

// ================= admin =================
function pending() { sweep(); return Object.values(db.orders).filter(o => o.status === 'pending').sort((x, y) => x.created - y.created).map(o => Object.assign(pubOrder(o), { pid: o.pid, name: o.name })); }
function confirm(id, force) {
  const o = db.orders[String(id || '').toUpperCase()]; if (!o) return { err: 'Order "' + id + '" tidak ada' };
  if (o.status === 'paid') return { err: 'Order sudah LUNAS' };
  if (o.status === 'cancelled' && !force) return { err: 'Order sudah dibatalkan (pakai force bila memang sudah menerima uangnya)' };
  return markPaid(o, 'admin');
}
function adminCancel(id) {
  const o = db.orders[String(id || '').toUpperCase()]; if (!o) return { err: 'Order tidak ada' };
  if (o.status === 'paid') return { err: 'Order sudah LUNAS, tidak bisa dibatalkan' };
  o.status = 'cancelled'; st.save(); return { ok: 1 };
}

module.exports = { CFG, shop, create, cancel, redeem, midtransHook, makeVouchers, listVouchers, pending, confirm, adminCancel, midOn };
