# Deploy server lewat GitHub Actions

Dua workflow di `.github/workflows/`:

| File | Tujuan | Pemicu |
|---|---|---|
| `deploy-server-fly.yml` | Fly.io (HTTPS otomatis, volume data persisten) | push ke `main` yang mengubah `server/**`, atau manual |
| `deploy-server-vps.yml` | VPS sendiri (Docker, image di GHCR) | manual saja |

Pilih salah satu. Alamat server akhir dipakai sebagai variabel repo `SERVER_URL` untuk build klien (lihat README).

## A. Fly.io (disarankan)
1. Pasang flyctl lokal sekali, lalu `fly auth login` dan buat token: `fly tokens create org` (dipakai untuk membuat app pertama kali).
   Setelah app ada, boleh diganti token yang lebih sempit: `fly tokens create deploy -a <nama-app>`.
   Nama app diatur di `server/fly.toml` (`app = "..."`); ganti bila nama itu sudah dipakai orang lain.
2. Di repo GitHub: **Settings → Secrets and variables → Actions → Secrets**, tambahkan:
   - `FLY_API_TOKEN` (wajib), `ADMIN_PASSWORD` (wajib: sandi terminal admin)
   - opsional: `GOOGLE_CLIENT_ID`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `PAY_INFO`, `PAY_CONTACT`, `MIDTRANS_SERVER_KEY`
3. Tab **Actions → Deploy server ke Fly.io → Run workflow**, centang **first_time** (membuat app + volume `mr_data`).
4. Selesai: server hidup di `https://<nama-app>.fly.dev`. Push berikutnya otomatis redeploy tanpa centang apa pun.
- Mengubah secret di GitHub lalu menjalankan workflow lagi akan menyinkronkannya ke Fly. Secret yang dikosongkan tidak dihapus dari Fly.
- Data pemain (saldo, skin, foto profil) ada di volume `mr_data`, jadi aman saat redeploy.

## B. VPS + Docker
1. Di VPS: pasang Docker dan reverse proxy HTTPS ke `127.0.0.1:8080` (contoh Caddy ada di `deploy/Caddyfile`).
2. Buat key SSH khusus deploy (`ssh-keygen -t ed25519`), taruh public key di `~/.ssh/authorized_keys` VPS.
   User deploy harus bisa `sudo docker` tanpa password.
3. Secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY` (isi private key), `ADMIN_PASSWORD`, opsional `VPS_PORT` dan secret lain seperti di atas.
   Bila image GHCR berstatus private, tambah `GHCR_PAT` (token dengan scope `read:packages`); atau jadikan package public.
4. **Actions → Deploy server ke VPS (Docker) → Run workflow**. Data ada di volume Docker `mr-data`.

## Keamanan
- Jangan pernah menaruh sandi / kunci di file repo; hanya di Secrets.
- Setelah login Google aktif, ingat `GOOGLE_CLIENT_ID` dipasang di server, bukan di klien.
