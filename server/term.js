// Terminal admin terkunci sandi: dipakai oleh (a) terminal web di "/" dan (b) konsol TTY lokal.
// Sandi TIDAK disimpan sebagai teks biasa: hanya hash scrypt. Untuk mengganti sandi:
//   - env ADMIN_PASSWORD="sandi baru"            (dihash saat server start), atau
//   - env ADMIN_PASSWORD_HASH="$(node term.js hash 'sandi baru')"
const crypto = require('crypto');
const DEFAULT_HASH = 'scrypt$16384$5c20ad34ec9a5c24f376fcc95bd3c685$002cf6f01aa23dde7e8e06c92746b321549e1962ee31be7e0e13ed24708c2461';

function hashPassword(pw) {
  const salt = crypto.randomBytes(16), N = 16384;
  return 'scrypt$' + N + '$' + salt.toString('hex') + '$' + crypto.scryptSync(String(pw), salt, 32, { N, r: 8, p: 1 }).toString('hex');
}
function verifyHash(pw, stored) {
  const p = String(stored).split('$');
  if (p.length !== 4 || p[0] !== 'scrypt') return false;
  const N = +p[1], salt = Buffer.from(p[2], 'hex'), want = Buffer.from(p[3], 'hex');
  if (!N || !salt.length || !want.length) return false;
  let got; try { got = crypto.scryptSync(String(pw), salt, want.length, { N, r: 8, p: 1 }); } catch (e) { return false; }
  return got.length === want.length && crypto.timingSafeEqual(got, want);
}
const PW_HASH = process.env.ADMIN_PASSWORD ? hashPassword(process.env.ADMIN_PASSWORD) : (process.env.ADMIN_PASSWORD_HASH || DEFAULT_HASH);
const checkPassword = pw => typeof pw === 'string' && pw.length > 0 && pw.length < 256 && verifyHash(pw, PW_HASH);

// ---------- batas percobaan salah per IP ----------
const MAX_FAIL = 5, LOCK_MS = 15 * 60 * 1000, fails = new Map();
function lockLeft(ip) { const f = fails.get(ip); if (!f) return 0; if (f.until && f.until > Date.now()) return f.until - Date.now(); if (f.until) fails.delete(ip); return 0; }
function noteFail(ip) {
  const f = fails.get(ip) || { n: 0, until: 0 }; f.n++; f.last = Date.now();
  if (f.n >= MAX_FAIL) { f.until = Date.now() + LOCK_MS; f.n = 0; }
  fails.set(ip, f);
}
setInterval(() => { const now = Date.now(); for (const [k, f] of fails) if (!f.until && now - f.last > LOCK_MS) fails.delete(k); }, 60000).unref();

// ---------- sesi (token acak, hanya di memori, hangus bila diam 20 menit) ----------
const IDLE = 20 * 60 * 1000, sessions = new Map();
function newSession() {
  if (sessions.size >= 8) { const o = [...sessions.entries()].sort((a, b) => a[1] - b[1])[0]; sessions.delete(o[0]); }
  const t = crypto.randomBytes(32).toString('hex'); sessions.set(t, Date.now()); return t;
}
function validSession(t) {
  if (typeof t !== 'string') return false;
  const at = sessions.get(t); if (!at) return false;
  if (Date.now() - at > IDLE) { sessions.delete(t); return false; }
  sessions.set(t, Date.now()); return true;
}
const endSession = t => { sessions.delete(t); };
setInterval(() => { const now = Date.now(); for (const [t, a] of sessions) if (now - a > IDLE) sessions.delete(t); }, 60000).unref();

// ---------- perintah ----------
// ctx: { store, topup, status() }
function makeRunner(ctx) {
  const { store, topup } = ctx;
  const HELP = [
    'Perintah:',
    '  status                                   ringkasan server (room, pemain online, antrean)',
    '  list                                     semua akun pemain',
    '  gift <ID|nama|*> <baut> <emas> [pesan]   kirim hadiah',
    '  skin <ID|nama|*> <' + store.SKINS.map(s => s.id).join('|') + '>   beri skin',
    '  orders | paid <ORDER> | cancel <ORDER>   top up manual',
    '  voucher <emas> [baut] [jumlah] [catatan] | vouchers [all]',
    '  avatar-reset <ID>                        hapus foto profil unggahan pemain (kembali ke logo)',
    '  key                                      tampilkan kunci admin API HTTP',
    '  clear | logout | help'
  ].join('\n');
  return function run(line) {
    const p = String(line || '').trim().split(/\s+/), c = (p[0] || '').toLowerCase(), o = [];
    const out = s => o.push(s);
    if (!c) return '';
    if (c === 'help' || c === '?') out(HELP);
    else if (c === 'status') out(ctx.status());
    else if (c === 'avatar-reset') out(store.clearPhotoById(p[1]) ? 'OK: foto profil ' + String(p[1]).toUpperCase() + ' dihapus' : '! ID tidak ditemukan');
    else if (c === 'key') out('Kunci admin: ' + store.initAdmin());
    else if (c === 'gift') {
      const r = store.gift({ to: p[1], bolts: p[2], gold: p[3], msg: p.slice(4).join(' ') });
      out(r.err ? '! ' + r.err : 'OK: gift terkirim ke ' + r.to + ' (' + r.n + ' akun)');
    } else if (c === 'skin') {
      const r = store.gift({ to: p[1], skin: p[2] });
      out(r.err ? '! ' + r.err : 'OK: skin diberikan ke ' + r.to);
    } else if (c === 'list') {
      const l = store.listAll(); if (!l.length) out('(belum ada akun)');
      for (const a of l) out(a.id + '  ' + a.name.padEnd(14) + ' baut ' + a.bolts + ' | emas ' + a.gold + ' | skin [' + a.skins.join(',') + '] | pakai ' + (a.equip || 'default'));
    } else if (c === 'orders') {
      const l = topup.pending(); if (!l.length) out('(tidak ada order yang menunggu pembayaran)');
      for (const x of l) out(x.id + '  Rp ' + x.price.toLocaleString('id-ID') + '  ' + x.gold + ' Emas  ' + x.method + '  ' + x.pid + ' (' + x.name + ')  ' + new Date(x.created).toLocaleString('id-ID'));
    } else if (c === 'paid' || c === 'confirm') {
      const r = topup.confirm(p[1], p[2] === 'force'); out(r.err ? '! ' + r.err : 'OK: ' + r.order + ' LUNAS, +' + r.gold + ' Baut Emas -> ' + r.to);
    } else if (c === 'cancel') {
      const r = topup.adminCancel(p[1]); out(r.err ? '! ' + r.err : 'OK: order dibatalkan');
    } else if (c === 'voucher') {
      const r = topup.makeVouchers(p[1], p[2] || 0, p[3] || 1, p.slice(4).join(' '));
      if (r.err) out('! ' + r.err); else { out('OK: ' + r.codes.length + ' voucher (' + r.gold + ' Emas, ' + r.bolts + ' Baut), satu kode hanya sekali pakai:'); r.codes.forEach(x => out('  ' + x)); }
    } else if (c === 'vouchers') {
      const l = topup.listVouchers(p[1] !== 'all'); if (!l.length) out('(tidak ada voucher aktif; "vouchers all" untuk semua)');
      for (const v of l) out(v.code + '  ' + v.gold + ' Emas, ' + v.bolts + ' Baut  ' + (v.used ? 'DIPAKAI ' + v.by : 'belum dipakai') + (v.note ? '  # ' + v.note : ''));
    } else out('Perintah tidak dikenal: ' + c + '. Ketik "help".');
    return o.join('\n');
  };
}

// ---------- HTTP: terminal web ----------
const PAGE = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>terminal</title>
<style>html,body{margin:0;height:100%;background:#000;color:#33ff66;font:14px/1.45 ui-monospace,Menlo,Consolas,"DejaVu Sans Mono",monospace}
#t{box-sizing:border-box;height:100%;overflow-y:auto;padding:12px;white-space:pre-wrap;word-break:break-word}
.row{display:flex;gap:.6ch}#i{flex:1;background:transparent;border:0;outline:0;color:inherit;font:inherit;caret-color:#33ff66;padding:0}
.err{color:#ff5f56}.dim{color:#2a9d4a}</style></head><body><div id="t"></div>
<script>
const T=document.getElementById('t');let tok=sessionStorage.getItem('tt')||'',mode=tok?'cmd':'pw',hist=[],hi=0,busy=false;
function line(s,c){const d=document.createElement('div');if(c)d.className=c;d.textContent=s;T.appendChild(d);return d}
function prompt(){const r=document.createElement('div');r.className='row';const l=document.createElement('span');l.textContent=mode==='pw'?'sandi:':'admin>';
const i=document.createElement('input');i.id='i';i.type=mode==='pw'?'password':'text';i.autocomplete='off';i.autocapitalize='off';i.spellcheck=false;
r.append(l,i);T.appendChild(r);i.focus();T.scrollTop=T.scrollHeight;
i.addEventListener('keydown',e=>{
 if(e.key==='Enter'){const v=i.value;i.disabled=true;if(mode==='cmd'&&v.trim()){hist.push(v);hi=hist.length}l.textContent=mode==='pw'?'sandi:':'admin>';if(mode==='pw')i.value='';else i.type='text';
  if(mode==='cmd'){const s=document.createElement('span');s.textContent=v;r.replaceChild(s,i)}else{r.removeChild(i);r.append(document.createTextNode(' ********'))}submit(v)}
 else if(mode==='cmd'&&e.key==='ArrowUp'){if(hi>0){hi--;i.value=hist[hi];e.preventDefault()}}
 else if(mode==='cmd'&&e.key==='ArrowDown'){if(hi<hist.length){hi++;i.value=hist[hi]||'';e.preventDefault()}}
 else if(e.ctrlKey&&e.key==='l'){e.preventDefault();T.textContent='';prompt()}})}
async function post(p,b){try{const r=await fetch(p,{method:'POST',headers:{'content-type':'application/json'+'','x-tt':tok},body:JSON.stringify(b)});return{s:r.status,j:await r.json().catch(()=>({}))}}catch(e){return{s:0,j:{err:'Tidak bisa terhubung ke server'}}}}
async function submit(v){
 if(mode==='pw'){const r=await post('/term/login',{password:v});
  if(r.j&&r.j.ok){tok=r.j.tok;sessionStorage.setItem('tt',tok);mode='cmd';line('Masuk. Ketik "help".','dim')}else line(r.j.err||'Sandi salah','err')}
 else{const c=v.trim();
  if(c==='clear'){T.textContent=''}
  else if(c==='logout'){await post('/term/logout',{});tok='';sessionStorage.removeItem('tt');mode='pw';T.textContent='';line('Keluar.','dim')}
  else if(c){const r=await post('/term/exec',{cmd:c});
   if(r.s===401){tok='';sessionStorage.removeItem('tt');mode='pw';line('Sesi habis. Masukkan sandi lagi.','err')}
   else line(r.j.out!==undefined?r.j.out:(r.j.err||'Kesalahan'),r.j.err?'err':'')}}
 prompt()}
line('Mini Royale server','dim');if(mode==='cmd')line('Sesi dilanjutkan. Ketik "help".','dim');prompt();
T.addEventListener('click',()=>{const i=document.getElementById('i');if(i&&!i.disabled&&!getSelection().toString())i.focus()});
</script></body></html>`;

const SEC = { 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };

// Mengembalikan true bila permintaan ini ditangani.
function http(req, res, u, ip, runner) {
  const J = (code, obj) => { res.writeHead(code, Object.assign({ 'content-type': 'application/json; charset=utf-8' }, SEC)); res.end(JSON.stringify(obj)); };
  if (req.method === 'GET' && (u === '/term' || u === '/term/')) { res.writeHead(200, Object.assign({ 'content-type': 'text/html; charset=utf-8' }, SEC)); res.end(PAGE); return true; }
  if (!u.startsWith('/term/')) return false;
  if (req.method !== 'POST') { J(405, { err: 'POST saja' }); return true; }
  const org = req.headers.origin;   // tolak permintaan lintas-situs
  if (org) { let ok = false; try { ok = new URL(org).host === req.headers.host; } catch (e) { } if (!ok) { J(403, { err: 'Origin ditolak' }); return true; } }
  let body = '', big = false;
  req.on('data', d => { body += d; if (body.length > 4096) { big = true; req.destroy(); } });
  req.on('end', () => {
    if (big) return;
    let m; try { m = JSON.parse(body || '{}'); } catch (e) { return J(400, { err: 'JSON tidak valid' }); }
    if (!m || typeof m !== 'object') return J(400, { err: 'JSON tidak valid' });
    const name = u.slice(6), tok = req.headers['x-tt'];
    if (name === 'login') {
      const left = lockLeft(ip);
      if (left) return J(429, { err: 'Terkunci karena terlalu banyak salah. Coba lagi dalam ' + Math.ceil(left / 60000) + ' menit.' });
      if (checkPassword(m.password)) { fails.delete(ip); return J(200, { ok: 1, tok: newSession() }); }
      noteFail(ip);
      return setTimeout(() => J(401, { err: 'Sandi salah' }), 700);
    }
    if (!validSession(tok)) return J(401, { err: 'Belum masuk' });
    if (name === 'logout') { endSession(tok); return J(200, { ok: 1 }); }
    if (name === 'exec') {
      let out; try { out = runner(String(m.cmd || '').slice(0, 500)); } catch (e) { console.error('[term]', e); return J(500, { err: 'Kesalahan server' }); }
      return J(200, { out });
    }
    J(404, { err: 'Tidak ada' });
  });
  return true;
}

// ---------- konsol TTY lokal (juga dikunci sandi) ----------
function startTTY(runner) {
  if (!process.stdin.isTTY) return;
  const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  let muted = false, authed = false, tries = 0;
  const w = rl._writeToOutput; rl._writeToOutput = function (s) { if (muted) { if (/[\r\n]/.test(s)) process.stdout.write('\n'); } else w.call(rl, s); };
  const ask = () => { muted = false; rl.setPrompt(authed ? 'admin> ' : 'sandi: '); process.stdout.write(authed ? '' : ''); rl.prompt(); muted = !authed; };
  console.log('\nKonsol admin terkunci. Masukkan sandi.');
  ask();
  rl.on('line', ln => {
    const ip = 'tty';
    if (!authed) {
      const left = lockLeft(ip);
      if (left) { console.log('Terkunci, coba lagi dalam ' + Math.ceil(left / 60000) + ' menit.'); return ask(); }
      if (checkPassword(ln)) { authed = true; fails.delete(ip); muted = false; console.log('Masuk. Ketik "help".'); }
      else { noteFail(ip); console.log('Sandi salah'); if (++tries >= 5) console.log('Terlalu banyak salah.'); }
      return ask();
    }
    const c = ln.trim().toLowerCase();
    if (c === 'logout') { authed = false; console.log('Keluar.'); return ask(); }
    if (c === 'clear') { console.clear(); return ask(); }
    const o = runner(ln); if (o) console.log(o);
    ask();
  });
}

module.exports = { http, startTTY, makeRunner, hashPassword, checkPassword };

if (require.main === module && process.argv[2] === 'hash') {
  if (!process.argv[3]) { console.error("Pakai: node term.js hash 'sandi baru'"); process.exit(1); }
  console.log(hashPassword(process.argv[3]));
}
