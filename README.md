# Mini Royale 3D — server terpisah + klien APK / EXE / Linux

```
server/   server online (Node, tanpa dependensi). Tampilannya HANYA terminal web yang dikunci sandi.
client/   game + pembungkus: Electron (EXE & Linux) dan Capacitor (APK)
.github/  alur build otomatis APK/EXE/Linux (GitHub Actions)
```

## 1. Deploy server

Server tidak menyajikan game. Buka alamat server di browser → muncul terminal hitam yang meminta **sandi**.
Setelah masuk: `help`, `status`, `list`, `gift`, `skin`, `orders`, `paid`, `voucher`, … (perintah yang dulu diketik di konsol server).

**Sandi** disimpan sebagai hash scrypt (`term.js`), bukan teks biasa. Disarankan menimpanya di host dengan env
`ADMIN_PASSWORD='sandi'` (atau `ADMIN_PASSWORD_HASH`, buat dengan `node term.js hash 'sandi'`).
Lima kali salah dari satu IP → terkunci 15 menit. Sesi terminal hangus bila diam 20 menit.

Pilih satu cara (semuanya butuh HTTPS agar klien memakai `wss://`; Fly/Render memberi HTTPS otomatis):

| Cara | Perintah |
|---|---|
| Docker / VPS | `cd server && echo ADMIN_PASSWORD=... > .env && docker compose up -d --build` |
| Fly.io | `cd server && fly launch --no-deploy --copy-config && fly volumes create mr_data --size 1 && fly secrets set ADMIN_PASSWORD='...' && fly deploy` |
| Render | sambungkan repo, pakai `server/render.yaml` (disk persisten butuh plan berbayar) |
| VPS tanpa Docker | `deploy/mini-royale.service` + `deploy/Caddyfile` (HTTPS otomatis) |

Penting:
- **Data pemain (saldo, skin, order)** ada di `DATA_DIR` (`/data`). Wajib di volume/disk persisten, kalau tidak hilang tiap restart.
- Env opsional: `PAY_INFO`, `PAY_CONTACT`, `MIDTRANS_SERVER_KEY`, `SMTP_*`, `GOOGLE_CLIENT_ID` (lihat `server/TOPUP.md`, `server/AUTH.md`).
- `TRUST_PROXY=1` sudah diset di Docker/Fly/Render (agar batas laju & kunci sandi memakai IP asli).
- Kunci admin API HTTP dibuat otomatis saat pertama jalan; lihat lewat perintah `key` di terminal. (`data/admin.key` dari zip lama sengaja tidak disertakan.)
- Uji lokal: `cd server && node server.js` → `http://localhost:8080` (dan konsol TTY di terminal juga minta sandi).

## 2. Build klien (APK, EXE, Linux)

Alamat server dimasukkan saat build (`SERVER_URL`), jadi pemain langsung tersambung tanpa mengetik.

**Cara termudah — GitHub Actions** (tidak perlu Android Studio / Windows):
1. Push folder ini ke repo GitHub.
2. Settings → Secrets and variables → Actions → **Variables** → buat `SERVER_URL` = `https://alamat-server-kamu`.
3. Tab Actions → **Build klien** → Run workflow. Hasil di *Artifacts*: `app-debug.apk`, `*.exe` (installer + portable), `*.AppImage`, `*.deb`.
   Push tag `v10.89.6` untuk otomatis membuat GitHub Release berisi semuanya.

**Lokal** (`cd client && npm install`, set `SERVER_URL=https://...` atau isi `client/server.config.json`):
- Linux: `npm run dist:linux` → `client/dist/`
- Windows (di Windows): `npm run dist:win`
- APK (butuh JDK 21 + Android SDK): `npm run android:add` sekali, lalu `npm run android:apk` → `client/android/app/build/outputs/apk/debug/app-debug.apk`
- Coba cepat di desktop: `npm run start`

APK yang dihasilkan adalah **debug** (bisa dipasang langsung). Untuk Play Store perlu keystore & build release.
Riwayat versi game ada di `client/GAME-CHANGELOG.md`.
