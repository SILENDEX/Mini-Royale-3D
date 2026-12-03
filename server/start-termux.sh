#!/data/data/com.termux/files/usr/bin/sh
# Jalankan server dengan setelan dari .env (ADMIN_PASSWORD, SMTP_*). Pakai: sh start-termux.sh
cd "$(dirname "$0")" || exit 1
[ -f .env ] || { echo "Belum ada .env. Jalankan: cp .env.example .env lalu isi."; exit 1; }
set -a; . ./.env; set +a
export TRUST_PROXY=1
termux-wake-lock 2>/dev/null
exec node server.js
