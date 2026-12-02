# Panduan Top Up Baut Emas — Mini Royale 3D v10.84

**Aturan sistem:** Baut Emas HANYA bertambah dari server: top up, voucher, atau gift admin. Baut biasa didapat dari main di server.
Semua perhitungan ada di `store.js` / `topup.js`; klien (index.html) hanya menampilkan hasil.

## 1. Pilih jalur (boleh dipakai bersamaan)
| Jalur | Cocok untuk | Syarat |
|---|---|---|
| **Voucher** | Mulai paling cepat, jual lewat WA / Tokopedia / Shopee / Trakteer | Tidak butuh payment gateway |
| **Manual** | Transfer QRIS / DANA / GoPay / bank, admin cek lalu konfirmasi | Kamu rutin cek mutasi & ketik `paid` |
| **Midtrans (otomatis)** | Pemain bayar → saldo masuk sendiri | Akun merchant Midtrans terverifikasi + server HTTPS publik |

## 2. Yang WAJIB kamu siapkan (semua jalur)
1. **Server online 24 jam** (VPS / hosting Node.js 16+). Di HP/LAN, top up uang nyata tidak praktis.
2. **Domain + HTTPS.** Server ini bicara `http`/`ws` biasa; pasang reverse proxy TLS (mis. Caddy: `domainmu.com { reverse_proxy localhost:8080 }`, WebSocket otomatis jalan). Jalankan dengan `TRUST_PROXY=1` agar batas laju membaca IP asli pemain.
3. **Simpan data di disk permanen** dan **backup rutin** `data/players.json` + `data/admin.key` (isinya saldo, skin, order). Atur lokasi dengan `DATA_DIR=/var/mr3d`.
4. **Rahasiakan kunci admin** (`ADMIN_KEY` atau `data/admin.key`). Siapa pun yang tahu kunci ini bisa memberi Baut Emas.
5. Ubah **harga & isi paket** di `topup.js` → `CFG.packs` (contoh bawaan hanya contoh).
6. Ubah **hadiah Baut per match** di `store.js` → `CFG.reward` bila terlalu murah / mahal.

## 3. Jalur MANUAL + VOUCHER (tanpa gateway)
Jalankan server dengan cara bayarmu:
```bash
ADMIN_KEY=ganti-rahasia PAY_INFO="QRIS/DANA 0812-xxxx-xxxx a.n. NAMAMU" PAY_CONTACT="WA 0812-xxxx-xxxx" TRUST_PROXY=1 node server.js
```
- Pemain: SKIN → **TOP UP EMAS** → pilih paket → muncul order dengan nominal unik (mis. Rp 10.139). Dia transfer **tepat** nominal itu.
- Kamu cek mutasi, lalu di terminal server: `orders` (lihat yang menunggu) → `paid TUXXXXXXXX` → saldo masuk & pemain mendapat notifikasi.
- Via HTTP (tanpa terminal): `curl -X POST https://domainmu.com/api/admin/confirm -d '{"key":"KUNCI","id":"TUXXXXXXXX"}'`
- **Voucher:** `voucher 65 0 10 promo-wa` → 10 kode @65 Emas. Satu kode hanya bisa ditukar sekali (tab TOP UP → KODE VOUCHER). `vouchers` melihat yang belum terpakai.
- Order belum dibayar kedaluwarsa 24 jam; maks 3 order tertunda per akun.

## 4. Jalur MIDTRANS (otomatis)
1. Daftar merchant di Midtrans, ambil **Server Key** (mulai dari *Sandbox*).
2. Di Dashboard Midtrans → Settings → Payment → **Payment Notification URL**: `https://domainmu.com/api/pay/midtrans`
3. Jalankan server dengan `MIDTRANS_SERVER_KEY=SB-Mid-server-xxxx` (sandbox). Tombol **BAYAR ONLINE** muncul di game.
4. Tes pembayaran sandbox sampai saldo masuk sendiri. Setelah akun production disetujui: ganti ke Server Key production + `MIDTRANS_PROD=1`.
- Webhook memeriksa tanda tangan SHA-512, mencocokkan nominal, dan idempoten. **Catatan:** pembuatan transaksi Snap belum bisa diuji terhadap Midtrans sungguhan di lingkungan pengembangan ini (tanpa internet) — wajib uji di sandbox dulu.
- Gateway lain (Xendit, Duitku, Tripay, iPaymu, dll.) bisa ditambahkan dengan pola yang sama: buat order → bayar → webhook terverifikasi → `markPaid(order)`.

## 5. Hal non-teknis yang perlu kamu cek sendiri
- **Google Play:** bila APK dirilis lewat Play Store, penjualan item digital dalam game umumnya wajib memakai Google Play Billing, bukan gateway sendiri. Baca kebijakan terbaru. Jalur manual/Midtrans aman untuk web/PWA atau APK di luar Play Store.
- **Syarat & kebijakan:** tulis aturan refund, bahwa Baut Emas tidak bisa diuangkan, dan peluang spin (sudah ditampilkan di game).
- **Gacha berbayar & anak di bawah umur:** pertimbangkan batas usia / izin orang tua.
- **Pajak & legalitas usaha / data pribadi:** konsultasikan ke akuntan atau ahli hukum. Dokumen ini bukan nasihat hukum atau pajak.

## 6. Batasan yang perlu kamu tahu
- Akun = **kode rahasia di perangkat** (tombol SALIN KODE AKUN). Pemain yang kehilangan kode kehilangan saldonya. Untuk uang nyata sebaiknya nanti ditambah login (email / Google).
- Baut dari match hanya untuk match lewat server. Match offline vs bot dan HP = HOST tidak memberi Baut.
- Match online dijalankan oleh perangkat host; server membatasi hadiah (waktu, batas per match & harian) tetapi tidak bisa membuktikan setiap kill. Jangan menjadikan Baut bernilai uang.
