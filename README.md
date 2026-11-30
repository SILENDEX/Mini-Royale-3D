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

Deploy otomatis lewat GitHub Actions (Fly.io atau VPS Docker): lihat `server/DEPLOY-GITHUB.md`.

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
## 3. Teman (butuh server online)

Di lobi: **TEMAN** → ID kamu ada di atas (bagikan ke teman). Isi ID teman → TAMBAH; dia menerima di layar TEMAN. Daftar teman menampilkan status;
**GABUNG** masuk ke room teman, **UNDANG** mengirim undangan (muncul sebagai notifikasi di TEMAN-nya). **BUAT ROOM** / kode room juga di sini, terpisah dari PLAY (PLAY = langsung matchmaking).
Daftar teman tersimpan di `DATA_DIR` bersama data akun. **Foto profil** (24 logo atau foto unggahan sendiri) diganti lewat **Pengaturan Akun**: ketuk foto di pojok kanan atas lobi atau di layar TEMAN; tampil di daftar teman & undangan. Status online diperbarui tiap ±8 detik saat pemain di lobi/room.

## 4. Mode LAN (tanpa server, tanpa WebRTC)

1. Satu pemain (host) menyalakan **hotspot** (atau semua perangkat satu WiFi).
2. Host: di lobi tekan **LAN** → **JADI HOST**. IP tampil di layar (ketuk untuk memperbarui setelah hotspot menyala).
3. Teman: **LAN** → isi IP host → **GABUNG**. Host menekan MULAI; kekurangan pemain diisi bot.

JADI HOST hanya ada di aplikasi (APK, EXE, Linux). PC tanpa aplikasi bisa jadi host dengan `node client/lan/lan-relay.js`.
HP lain yang hanya GABUNG cukup memakai aplikasi yang sama. Relay LAN tidak mengurus Baut/hadiah (itu hanya server online).
Tidak diuji di perangkat nyata: plugin Android dan Electron (relay Node & Java diuji dengan klien WebSocket yang sama, dan alur host/gabung diuji di Chrome).

Riwayat versi game ada di `client/GAME-CHANGELOG.md`.
