// Dead Dumb - login Email (kode OTP 6 digit) & Google. Tanpa dependensi (hanya modul bawaan Node).
// Diatur lewat variabel lingkungan (lihat AUTH.md):
//   GOOGLE_CLIENT_ID                       -> mengaktifkan tombol "Masuk dengan Google"
//   SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASS [SMTP_FROM]   -> mengirim kode OTP lewat email (Gmail: smtp.gmail.com, 465, App Password)
// Tanpa SMTP, kode OTP dicetak di KONSOL server (mode uji) dan tidak dikirim ke mana pun.
'use strict';
const crypto = require('crypto'), tls = require('tls'), net = require('net'), https = require('https');
const store = require('./store');

const GOOGLE = (process.env.GOOGLE_CLIENT_ID || '313557034548-hscru167bakcp4clfafrve5nvc9s675l.apps.googleusercontent.com').trim();   // Web client ID proyek Firebase 'dead-dumb' (bukan rahasia); env GOOGLE_CLIENT_ID menimpa
const SMTP = { host: process.env.SMTP_HOST || '', port: +process.env.SMTP_PORT || 465, user: process.env.SMTP_USER || '', pass: (process.env.SMTP_PASS || '').replace(/\s+/g, ''), from: process.env.SMTP_FROM || '' };
const SMTP_OK = !!(SMTP.host && SMTP.user && SMTP.pass);
const APP = process.env.APP_NAME || 'Dead Dumb';
const OTP_TTL = 10 * 60e3, OTP_TRIES = 5, RESEND_MS = 60e3, HOURLY = 5;

// Halaman jembatan login Google di browser (APK/EXE): URL halaman, atau 'self' = /auth/google di server ini. Kosong = APK/EXE memakai kode OTP.
const PAGE = (process.env.GOOGLE_AUTH_PAGE || '').trim();
const config = () => ({ google: GOOGLE, mail: SMTP_OK, page: PAGE });

// ---------------- kirim email (SMTP minimal: implicit TLS 465 / STARTTLS 587) ----------------
function smtpSend(to, subject, text) {
  return new Promise((resolve, reject) => {
    const { host, port, user, pass } = SMTP, local = /^(localhost|127\.0\.0\.1)$/.test(host);
    const fromRaw = SMTP.from || user, fromAddr = (fromRaw.match(/<([^>]+)>/) || [, fromRaw])[1].trim();
    let sock, buf = '', waiter = null, done = false;
    const fail = e => { if (done) return; done = true; try { sock.destroy(); } catch (_) { } reject(e instanceof Error ? e : new Error(String(e))); };
    const onData = d => {
      buf += d.toString();
      for (; ;) {
        const m = buf.match(/^(?:\d{3}-[^\n]*\n)*(\d{3}) [^\n]*\n/); if (!m) break;
        buf = buf.slice(m[0].length); const w = waiter; waiter = null; if (w) w(+m[1], m[0]);
      }
    };
    const expect = ok => new Promise((res, rej) => { waiter = (c, t) => ok.includes(c) ? res(t) : rej(new Error('SMTP ' + c + ': ' + t.trim().slice(0, 140))); });
    const send = l => sock.write(l + '\r\n');
    const attach = () => { sock.setTimeout(20000, () => fail(new Error('SMTP timeout'))); sock.on('error', fail); sock.on('data', onData); };
    (async () => {
      sock = port === 465 ? tls.connect({ host, port, servername: host }) : net.connect({ host, port });
      attach(); await expect([220]);
      send('EHLO dead-dumb'); let cap = await expect([250]);
      if (port !== 465 && /STARTTLS/i.test(cap)) {
        send('STARTTLS'); await expect([220]); sock.removeListener('data', onData); sock.removeAllListeners('timeout');
        sock = tls.connect({ socket: sock, servername: host }); buf = ''; attach();
        send('EHLO dead-dumb'); cap = await expect([250]);
      } else if (port !== 465 && !local) throw new Error('Server SMTP tidak menawarkan STARTTLS — kata sandi tidak dikirim tanpa enkripsi');
      send('AUTH LOGIN'); await expect([334]); send(Buffer.from(user).toString('base64')); await expect([334]); send(Buffer.from(pass).toString('base64')); await expect([235]);
      send('MAIL FROM:<' + fromAddr + '>'); await expect([250]);
      send('RCPT TO:<' + to + '>'); await expect([250, 251]);
      send('DATA'); await expect([354]);
      const b64 = Buffer.from(text, 'utf8').toString('base64').replace(/.{1,76}/g, '$&\r\n');
      const head = ['From: ' + fromRaw, 'To: <' + to + '>', 'Subject: =?UTF-8?B?' + Buffer.from(subject).toString('base64') + '?=', 'Date: ' + new Date().toUTCString(),
        'Message-ID: <' + crypto.randomBytes(12).toString('hex') + '@dead-dumb>', 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64'].join('\r\n');
      send(head + '\r\n\r\n' + b64 + '.'); await expect([250]);
      send('QUIT'); done = true; try { sock.end(); } catch (_) { } resolve();
    })().catch(fail);
  });
}

// ---------------- OTP email ----------------
const otps = new Map();       // email -> { h, exp, tries, last, sent: [waktu...] }
const hashOtp = (email, code, salt) => crypto.createHash('sha256').update(salt + '|' + email + '|' + code).digest('hex');
setInterval(() => { const n = Date.now(); for (const [k, o] of otps) if (n > o.exp + 3600e3) otps.delete(k); }, 5 * 60e3).unref();

async function emailStart(rawEmail) {
  const email = store.normEmail(rawEmail); if (!email) return { err: 'Format email tidak valid' };
  const now = Date.now(); let o = otps.get(email);
  if (o) {
    o.sent = o.sent.filter(t => now - t < 3600e3);
    if (now - o.last < RESEND_MS) return { err: 'Tunggu ' + Math.ceil((RESEND_MS - (now - o.last)) / 1000) + ' detik sebelum meminta kode lagi' };
    if (o.sent.length >= HOURLY) return { err: 'Terlalu banyak permintaan kode untuk email ini. Coba lagi nanti.' };
  }
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0'), salt = crypto.randomBytes(8).toString('hex');
  o = { h: hashOtp(email, code, salt), salt, exp: now + OTP_TTL, tries: 0, last: now, sent: (o ? o.sent : []).concat(now) };
  otps.set(email, o);
  if (SMTP_OK) {
    try { await smtpSend(email, 'Kode masuk ' + APP + ': ' + code, 'Kode masuk ' + APP + ' kamu: ' + code + '\n\nBerlaku 10 menit. Jangan berikan kode ini kepada siapa pun.\nAbaikan email ini bila kamu tidak memintanya.'); }
    catch (e) { otps.delete(email); console.error('[auth] gagal kirim email:', e.message); return { err: 'Gagal mengirim email. Hubungi admin server.' }; }
  } else console.log('[auth] (mode uji, SMTP belum diatur) kode masuk untuk ' + email + ' = ' + code);
  return { ok: 1, ttl: OTP_TTL / 1000, dev: SMTP_OK ? 0 : 1 };
}
function emailVerify(tok, rawEmail, code) {
  const email = store.normEmail(rawEmail); code = String(code || '').trim();
  if (!email || !/^\d{6}$/.test(code)) return { err: 'Kode harus 6 digit' };
  const o = otps.get(email); if (!o || Date.now() > o.exp) return { err: 'Kode kedaluwarsa / belum diminta. Minta kode baru.' };
  if (++o.tries > OTP_TRIES) { otps.delete(email); return { err: 'Terlalu banyak salah. Minta kode baru.' }; }
  const a = Buffer.from(o.h), b = Buffer.from(hashOtp(email, code, o.salt));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { err: 'Kode salah (' + (OTP_TRIES - o.tries) + ' percobaan lagi)' };
  otps.delete(email);
  return store.login(tok, email, '');
}

// ---------------- Google ----------------
function tokenInfo(idToken) {
  return new Promise(res => {
    const rq = https.get('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), r => {
      let b = ''; r.on('data', d => { b += d; if (b.length > 8192) r.destroy(); });
      r.on('end', () => { try { res(JSON.parse(b)); } catch (_) { res(null); } }); r.on('error', () => res(null));
    });
    rq.setTimeout(8000, () => { rq.destroy(); res(null); }); rq.on('error', () => res(null));
  });
}
async function verifyGoogle(credential) {
  if (!GOOGLE) return { err: 'Login Google belum diaktifkan oleh admin server' };
  credential = String(credential || ''); if (credential.length < 100 || credential.length > 4000) return { err: 'Token Google tidak valid' };
  const j = await tokenInfo(credential);
  if (!j || j.error) return { err: 'Token Google ditolak' };
  const iss = j.iss === 'accounts.google.com' || j.iss === 'https://accounts.google.com';
  if (j.aud !== GOOGLE || !iss || !(+j.exp * 1000 > Date.now()) || !(j.email_verified === true || j.email_verified === 'true') || !j.email || !j.sub) return { err: 'Token Google tidak sah' };
  return { email: j.email, sub: j.sub, picture: j.picture };
}
async function googleLogin(tok, credential) {
  const v = await verifyGoogle(credential); if (v.err) return v;
  return store.login(tok, v.email, v.sub, v.picture);
}

// ---------------- Login Google lewat BROWSER (APK/EXE) ----------------
// 1) app: start {tok} -> sid  2) app membuka halaman login Google di browser (sid di URL)  3) halaman: complete {sid, credential}  4) app: poll {sid, tok} sampai selesai.
// sid acak 128-bit, sekali pakai, berlaku 5 menit, terikat ke token akun perangkat yang memulainya.
const pend = new Map(), SID_TTL = 5 * 60e3;
setInterval(() => { const n = Date.now(); for (const [k, e] of pend) if (n > e.exp) pend.delete(k); }, 60e3).unref();
function googleStart(tok) {
  if (!GOOGLE) return { err: 'Login Google belum diaktifkan oleh admin server' };
  if (!/^[a-f0-9]{32,64}$/i.test(String(tok || ''))) return { err: 'Token tidak valid' };
  if (pend.size >= 500) return { err: 'Server sibuk, coba lagi sebentar' };
  const sid = crypto.randomBytes(16).toString('hex'); pend.set(sid, { tok: String(tok), exp: Date.now() + SID_TTL, g: null });
  return { ok: 1, sid, ttl: SID_TTL / 1000 };
}
async function googleComplete(sid, credential) {
  const e = pend.get(String(sid || '')); if (!e || Date.now() > e.exp) return { err: 'Sesi login kedaluwarsa. Ulangi dari game.' };
  if (e.g) return { err: 'Sesi ini sudah dipakai.' };
  const v = await verifyGoogle(credential); if (v.err) return v;
  if (pend.get(String(sid)) !== e || e.g) return { err: 'Sesi ini sudah dipakai.' };
  e.g = v; return { ok: 1 };
}
function googlePoll(sid, tok) {
  const e = pend.get(String(sid || '')); if (!e || Date.now() > e.exp || e.tok !== String(tok || '')) return { err: 'Sesi login tidak ditemukan / kedaluwarsa' };
  if (!e.g) return { wait: 1 };
  pend.delete(String(sid)); return store.login(e.tok, e.g.email, e.g.sub, e.g.picture);
}

// Ambil foto akun Google (JPEG 160x160) untuk dijadikan foto profil. Hanya host googleusercontent.com, tanpa redirect, maks 60 KB.
function fetchGooglePhoto(url) {
  return new Promise(res => {
    if (!store.gpicOk(url)) return res(null);
    const rq = https.get(url, { headers: { accept: 'image/jpeg,image/*;q=0.5' } }, r => {
      if (r.statusCode !== 200 || !/^image\/jpe?g/i.test(r.headers['content-type'] || '')) { r.resume(); return res(null); }
      const ch = []; let n = 0;
      r.on('data', d => { n += d.length; if (n > 60 * 1024) { r.destroy(); return res(null); } ch.push(d); });
      r.on('end', () => res(Buffer.concat(ch))); r.on('error', () => res(null));
    });
    rq.setTimeout(8000, () => { rq.destroy(); res(null); }); rq.on('error', () => res(null));
  });
}

module.exports = { fetchGooglePhoto, config, emailStart, emailVerify, googleLogin, googleStart, googleComplete, googlePoll, smtpSend, SMTP_OK };
