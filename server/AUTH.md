# Login Email (OTP) & Google — v10.86

Dua cara masuk, bisa dipakai bersamaan. Verifikasi **selalu di server** (`auth.js`); klien hanya mengirim email/kode/token.
Tanpa dependensi baru (tidak perlu `npm install`).

## Cara kerja akun
- Tanpa login: akun = kode rahasia di perangkat (seperti sebelumnya).
- Login pertama dengan email baru: akun perangkat ini **ditautkan** ke email (saldo & skin tetap).
- Login dengan email yang sudah punya akun: perangkat ini **pindah** ke akun itu (saldo & skin ikut). Saldo akun anonim lama di perangkat ini tidak digabung (mencegah lompat batas Baut harian lewat banyak akun); kembali lagi bila **KELUAR AKUN**.
- Satu akun bisa dipakai di banyak perangkat. Satu akun hanya boleh punya satu email.

## 1) Login Email (OTP 6 digit) — variabel lingkungan
| Variabel | Contoh |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` (TLS langsung) atau `587` (STARTTLS) |
| `SMTP_USER` | `emailkamu@gmail.com` |
| `SMTP_PASS` | **App Password** Gmail (16 huruf) |
| `SMTP_FROM` | opsional: `Dead Dumb <emailkamu@gmail.com>` |

Membuat App Password Gmail: akun Google → Keamanan → aktifkan **Verifikasi 2 Langkah** → "Sandi aplikasi" → buat → salin 16 huruf (spasi boleh).

```bash
SMTP_HOST=smtp.gmail.com SMTP_PORT=465 SMTP_USER=emailkamu@gmail.com SMTP_PASS="abcd efgh ijkl mnop" node server.js
```
- Kode berlaku 10 menit, maks 5 kali salah, jeda kirim ulang 60 dtk, maks 5 permintaan/jam/email; hanya hash kode yang disimpan (di memori).
- **Tanpa SMTP** = mode uji: kode dicetak di konsol server saja.
- Server butuh internet keluar untuk mengirim email. Jika hosting memblokir port 465/587, pakai layanan SMTP lain (Brevo, dll.) dengan host/port/user/pass dari layanan itu.

## 2) Login Google
1. Buka https://console.cloud.google.com → buat project → **APIs & Services → OAuth consent screen** (External, isi nama aplikasi & email).
2. **Credentials → Create credentials → OAuth client ID → Web application**.
3. **Authorized JavaScript origins**: isi alamat game persis, mis. `https://game.domainmu.com` (dan `http://localhost:8080` untuk uji). **Alamat IP LAN (192.168.x.x) ditolak Google**, jadi Google Login butuh domain HTTPS.
4. Salin **Client ID** (berakhiran `.apps.googleusercontent.com`) lalu jalankan:
```bash
GOOGLE_CLIENT_ID=123-abc.apps.googleusercontent.com node server.js
```
Tombol "Sign in with Google" otomatis muncul di layar SKIN → AKUN. Server memverifikasi ID token ke Google (`aud` harus sama dengan Client ID, email harus terverifikasi, belum kedaluwarsa).
- Di game versi APK (Capacitor), tombol web Google sering tidak jalan; pakai login email di APK, atau tambahkan plugin Google Sign-In native.
- Saat consent screen masih "Testing", hanya email yang kamu daftarkan sebagai test user yang bisa masuk; klik **Publish app** agar semua orang bisa.

## Google Login — jawaban singkat: URL apa yang dimasukkan?
**Alamat server (API) TIDAK dimasukkan ke Google.** Yang dimasukkan ke Google Cloud Console adalah alamat **halaman game** tempat tombol Google ditampilkan (*Authorized JavaScript origins*), tanpa path dan tanpa `/` di akhir.

| Situasi | Isi di "Authorized JavaScript origins" |
|---|---|
| Game dihosting terpisah (Netlify / GitHub Pages / Cloudflare Pages, build dengan `SERVER_URL=https://server-kamu npm run build:www`) | alamat hosting game itu, mis. `https://game.domainmu.com` |
| Game disajikan server sendiri (`GAME_DIR=...` diisi) | alamat server itu, mis. `https://mr-server.fly.dev` |
| Uji di komputer sendiri | `http://localhost:8080` |

- **Authorized redirect URIs: kosongkan.** Tombol ini memakai Google Identity Services (ID token), tidak memakai redirect.
- **Client ID** (bukan Client Secret) cukup dipasang **di server** sebagai env `GOOGLE_CLIENT_ID`; klien mengambilnya otomatis dari server. Tidak perlu diubah di `index.html`.
- Langkah di server: Fly `fly secrets set GOOGLE_CLIENT_ID=123-abc.apps.googleusercontent.com`; Docker/VPS tambahkan di `.env`; Render di tab Environment. Restart server, lalu cek terminal admin `status` → `Google: aktif`.
- Perubahan di Google Console bisa butuh beberapa menit sampai ±1 jam untuk berlaku.

## Login Google di APK / EXE
Di APK/EXE tombol Google membuka dialog OTP sendiri (lihat di bawah). Tombol Google web memakai skrip web Google (GSI) dan hanya jalan bila halaman game dibuka dari alamat `https://domain-kamu` yang terdaftar di **Authorized JavaScript origins**. Artinya: **versi web / PWA** (hosting statis di domain HTTPS) berjalan normal. Di **APK** (Capacitor) dan **EXE/Linux** (Electron) halaman dimuat dari `https://localhost` / `file://`, jadi tombol Google biasanya tidak muncul; tombol tetap bernama **Masuk dengan Google**, tetapi (sejak v10.144) caranya lewat **kode OTP**: pemain mengetik Gmail akun Google-nya, server mengirim kode 6 digit ke email itu, lalu pemain memasukkannya. Email yang sama = akun yang sama dengan login Google di web. **Wajib mengatur SMTP** di server (bagian 1); tanpa SMTP kode hanya tampil di konsol server. Foto akun Google (PAKAI FOTO GOOGLE) hanya tersedia bila pernah masuk lewat Google di web.

## Foto profil
- Pilih salah satu dari 24 logo: `profile/avatar {tok, av}` (av 0..23).
- **Unggah foto sendiri** (v10.93): klien memotong persegi (geser + zoom) dan mengecilkan ke JPEG 160×160, lalu mengirim `profile/photo {tok, img}` (`img` = base64 JPEG, maks 40 KB; `null` = hapus). Server hanya menerima JPEG, menyimpannya di `DATA_DIR/avatars/<ID>.jpg` (ikut volume persisten), dan menyajikannya di `GET /avatar/<ID>/<versi>.jpg`.
- Foto tampil di lobi, pengaturan akun, daftar teman, permintaan & undangan.
- Moderasi: di terminal admin ketik `avatar-reset <ID>` untuk menghapus foto pemain.
- Mengetuk foto di pojok kanan atas lobi membuka **Pengaturan Akun** (foto, nama, ID, login email/Google, keluar akun).

## Di belakang proxy (Nginx / Cloudflare)
Set `TRUST_PROXY=1` agar batas laju per-IP memakai IP asli pemain.

## Endpoint (POST JSON)
`login/email/start {email}` · `login/email/verify {tok,email,code}` · `login/google {tok,credential}` · `logout {tok}`


## Login Google lewat Firebase Authentication (opsional)
**Bisa.** Server **tidak perlu diubah**: `login/google` menerima *Google ID token* dan mencocokkan `aud` dengan `GOOGLE_CLIENT_ID`. Firebase Auth (provider Google) menghasilkan token yang sama:
- Klien web: `signInWithPopup(auth, new GoogleAuthProvider())`, lalu `GoogleAuthProvider.credentialFromResult(hasil).idToken` dikirim ke `login/google {tok, credential}`.
- Isi `GOOGLE_CLIENT_ID` dengan **Web client ID** milik proyek Firebase (Firebase Console → Authentication → Sign-in method → Google → *Web SDK configuration*).
- Domain tempat game dibuka harus ada di Firebase → Authentication → Settings → **Authorized domains** (`localhost` sudah ada; IP LAN tidak bisa).

Per platform:
| Platform | Cara |
|---|---|
| Web / PWA (HTTPS) | `signInWithPopup` berjalan; atau tetap pakai tombol GSI yang sekarang. |
| APK (Capacitor) | Popup WebView tidak andal. Pakai plugin native `@capacitor-firebase/authentication` (`signInWithGoogle({skipNativeAuth:true})` → `credential.idToken`), plus `google-services.json` dan **SHA-1/SHA-256** keystore APK didaftarkan di Firebase. |
| EXE / Linux (Electron) | Asal `file://` tidak diterima Firebase; tetap pakai login email (OTP), atau buka browser sistem untuk alur masuk. |

Yang dibutuhkan untuk mengaktifkan: konfigurasi web Firebase (apiKey, authDomain, projectId, appId), Web client ID, dan (untuk APK) `google-services.json` + SHA-1.


## Foto & status Google (v10.144)
Setelah masuk dengan Google, panel akun menampilkan **Terhubung Google: email** dan tombol **PAKAI FOTO GOOGLE**. Server mengambil foto 160x160 dari `lh*.googleusercontent.com` (hanya host itu, tanpa redirect, maks 60 KB) lalu menyimpannya sebagai foto profil biasa, jadi teman & pemain lain ikut melihatnya.

## Login Google via Firebase — sudah terpasang di klien (v10.143)
Klien memakai Firebase Auth (`signInWithPopup`) dan mengirim Google ID token ke `login/google`. Server tidak berubah.
1. Firebase Console → buat proyek → **Authentication → Sign-in method → Google → Enable**.
2. **Project settings → Your apps → Web** → salin `apiKey`, `authDomain`, `projectId`, `appId`, lalu isi `FB_CFG` di `client/game/index.html` (cari `const FB_CFG`). Kosong = tombol Google lama (GSI).
3. Di tab Google (langkah 1) salin **Web client ID**, jalankan server dengan `GOOGLE_CLIENT_ID=<Web client ID>` (Fly: `fly secrets set GOOGLE_CLIENT_ID=...`).
4. **Authentication → Settings → Authorized domains**: tambahkan domain tempat game dibuka (HTTPS). IP LAN & `file://` tidak bisa.
5. Hanya web/PWA. APK/EXE: pakai login email, atau plugin `@capacitor-firebase/authentication`.


## Login Google lewat BROWSER di APK/EXE (v10.149)
Di APK/EXE tombol **Masuk dengan Google** membuka **browser** (Chrome Custom Tab di Android, browser bawaan di EXE/Linux), pemain memilih akun Google seperti biasa, lalu kembali ke game dan login selesai otomatis. Cara kerja: server memberi `sid` sekali pakai → game membuka halaman `google-auth.html` di browser → halaman login Google (Firebase) lalu mengirim token ke server → game menunggu (polling) sampai selesai.

Pengaturan (sekali saja):
1. Pilih tempat halaman `server/google-auth.html`:
   - **Server sendiri** (butuh alamat server tetap, mis. `https://dead-dumb-server.fly.dev`): set env `GOOGLE_AUTH_PAGE=self` (halaman tersedia di `/auth/google`).
   - **Hosting statis tetap** (GitHub Pages / Netlify / Firebase Hosting, **cocok untuk uji dengan Cloudflare Tunnel yang alamatnya berubah-ubah**): unggah `google-auth.html` (ganti nama jadi `index.html` bila perlu), lalu set env `GOOGLE_AUTH_PAGE=https://domain-halaman-kamu/`.
2. Firebase Console → Authentication → Settings → **Authorized domains** → tambahkan domain halaman itu (tanpa https://). Firebase tidak mendukung wildcard, jadi domainnya harus tetap.
3. Pastikan provider **Google** aktif di Firebase Authentication, dan `GOOGLE_CLIENT_ID` server = Web client ID proyek Firebase (bawaan sudah benar).
4. Restart server. Di terminal admin `status` / saat `me` terbaca, game otomatis memakai alur browser.

Tanpa `GOOGLE_AUTH_PAGE`, APK/EXE memakai dialog **kode OTP** ke Gmail (lihat atas). Tombol bisa dipakai juga bila layar menunggu menampilkan "PAKAI KODE OTP".
Build APK: `@capacitor/browser` sudah ditambahkan ke `client/package.json`; jalankan lagi `npm install` + `npm run android:sync`.
