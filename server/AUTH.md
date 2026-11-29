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
| `SMTP_FROM` | opsional: `Mini Royale <emailkamu@gmail.com>` |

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

## Di belakang proxy (Nginx / Cloudflare)
Set `TRUST_PROXY=1` agar batas laju per-IP memakai IP asli pemain.

## Endpoint (POST JSON)
`login/email/start {email}` · `login/email/verify {tok,email,code}` · `login/google {tok,credential}` · `logout {tok}`
