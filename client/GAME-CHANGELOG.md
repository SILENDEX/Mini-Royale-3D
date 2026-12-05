## v10.184 — Dinding bisa hancur (Bom Tempel, Bazooka, Nuke)
- **Bom Tempel & Bazooka**: dinding bangunan pecah jadi balok-balok (susunan bata bergeser). Balok dalam radius ledakan (3,8 m / 3,2 m, tepi lubang bergerigi) terlepas jadi **puing berfisika** (jatuh, memantul, berguling, menumpuk) + serpihan kecil, debu, dan suara runtuhan. Lubang bisa dilewati pemain/bot dan peluru.
- Balok yang kehilangan penopang (menjorok >±3,4 m / lintel di atas jendela tanpa tumpuan) **runtuh bertahap**. Sisa dinding bisa dihancurkan lagi. Ledakan terhalang dinding lain hanya merusak dinding terdekat.
- **Bangunan spesial** (Bhayangkara, Flame Tower, Factory, Andromeda, Borneo Village, Cakra, Market, serta bangunan spesial Vivid) ikut bisa hancur: dinding & pilar pecah jadi balok, pelat lantai/atap jadi ubin, benda padat (patung, tiang antena, meja) pecah jadi puing. Benda di atas yang kehilangan >50% tumpuan ikut jatuh (berantai). Silinder Flame Tower tetap utuh (kolisi tersembunyi).
- **Lantai & atap** (pelat tipis bangunan) bisa dibobol: pecah jadi ubin; ubin di tepi lubang tertopang, ubin yang menggantung runtuh. Pemain bisa jatuh lewat lubang lantai.
- **Jembatan**: jembatan utama runtuh oleh 5 Bom Tempel atau 10 Bazooka (campuran dihitung proporsional: 1 bazooka = ½ bom), jembatan kecil oleh 1 Bom Tempel atau 1 Bazooka. Tiap bom melontarkan serpihan; saat runtuh dek/pagar/tiang pecah jadi puing berfisika yang tenggelam ke sungai.
- **Nuke**: semua dinding + atap/lantai atas bangunan dalam zona (radius 200 m) hancur mengikuti gelombang kejut, puing terlempar jauh; loot di lantai atas jatuh ke tanah.
- **Reset**: kerusakan hanya di dunia match berjalan; `init()` membangun ulang dunia tiap match/babak sehingga semua kembali utuh. Pecahan deterministik (hash posisi ledakan) agar sama di semua pemain online.

## v10.183 — Factory (Green Island) tidak hancur total
- Pabrik kini **utuh**: dinding tinggi penuh (4,7 m), atap hampir menyeluruh, tiang berdiri, **pintu 4 m di tengah tiap dinding**.
- **Hanya satu sudut yang hancur** (dipilih acak per seed): dinding di sudut itu runtuh jadi puing bertingkat, tiang & atap di sekitarnya roboh, ada tumpukan beton, pelat atap jatuh miring (bisa dinaiki) dan besi mencuat.

## v10.182c — Ragdoll langsung saat jatuh dari ketinggian
- Begitu karakter melangkah / terpeleset dari tepi yang tingginya **≥ 6,4 m** (ambang `RG_FALL_H` = `RG_FALL_V`²/40), **ragdoll langsung aktif** dari tepi — tidak lagi animasi jatuh biasa dulu lalu berubah jadi ragdoll di udara.
- Tinggi jatuh diperkirakan dari permukaan di bawah dan di titik jatuh yang diperkirakan (ikut kecepatan mendatar), jadi lompat ke atap/lantai yang lebih rendah tidak memicu ragdoll. Tidak berlaku di air, saat terjun dari pesawat/parasut, atau naik kendaraan. Pemicu kecepatan jatuh lama tetap jadi cadangan.

## v10.182b — Animasi bangun dari ragdoll
- Bangun kini menyesuaikan pose terkapar: **telungkup** = menumpu tangan, lutut ditarik; **telentang** = lutut ditekuk, bangkit duduk; lalu **jongkok** dan berdiri. Durasi 1,35 dtk (`RG_UP`).
- Anggota badan bergerak **bergantian** (tangan dulu, kaki, badan, kepala menyusul), bukan serempak; pinggul turun saat jongkok lalu naik.
- Arah hadap mengikuti badan (telungkup = arah kepala, telentang = arah kaki) lalu berputar halus ke arah bidik. Kaki menapak di tempat, tidak meluncur.

## v10.182 — Ragdoll fisika sungguhan
- **Ragdoll diganti total**: sebelumnya hanya satu badan kaku yang salto lalu pose tangan/kaki diskrip (terasa seperti animasi biasa). Sekarang badan = **15 titik massa + sendi** (simulasi Verlet): kepala, leher, bahu, siku, tangan, pinggul, lutut, kaki.
- Momentum awal (lari, tabrakan mobil, jatuh) + putaran acak diberikan ke tiap titik → badan **berguling, terpental, meluncur**, anggota badan terayun & terseret sendiri. Pose akhir **berbeda tiap kali** (telungkup/telentang/miring).
- Tabrakan dengan **tanah, lereng gunung, atap & dinding bangunan** (badan bisa membentur dinding atau mendarat di atap). Lutut/siku tidak bisa patah ke arah terbalik; tungkai tidak menembus badan.
- Setelah berhenti bergerak badan **diam 1 detik** (`RG_LIE`), lalu bangun halus (`RG_UP`). Maksimal 3,2 dtk berguling setelah menyentuh tanah.
- Posisi pemain/bot mengikuti badan; pemain lain di online dianimasikan lokal & ditarik ke posisi jaringan.

## v10.181 — Mode Aplikasi vs Mode Uji
- Satu `index.html`, dua mode. **Aplikasi** (APK/EXE/Linux, terdeteksi otomatis): resolusi render maks 100% (85% di layar sentuh), batas 60 FPS di layar sentuh, efek blur latar dimatikan. Diterapkan sekali; bisa diubah lagi di Pengaturan > Grafis.
- **Uji** (browser): tidak berubah. Tambahkan `?app=1` di alamat untuk mencoba mode aplikasi.
- Resolusi otomatis tetap default mati.
- EXE/Linux: flag GPU Electron. APK: ditandai sebagai game.

## v10.180 — Ragdoll
- **Pemicu**: (1) jatuh dari ketinggian (kecepatan jatuh ≥ 16 m/dtk ≈ 6,4 m; **tidak** berlaku untuk terjun dari pesawat / parasut), (2) **tertabrak mobil** (≥ 30 km/j), (3) **turun dari kendaraan yang melaju > 30 km/j**, termasuk terlempar saat kendaraan bertabrakan.
- **Ragdoll**: badan berputar bebas di udara dan tangan, siku, paha, betis, tulang belakang & kepala terayun pasif (pendulum + hambatan udara) — bukan lagi animasi salto biasa. Saat mendarat, anggota badan jatuh lemas ke pose terkapar acak (telungkup/telentang).
- **Diam 1 detik** setelah menyentuh tanah (pose benar-benar beku), baru bangun (±0,8 dtk). Berlaku untuk pemain, bot, dan terlihat pemain lain di online.
- Selama ragdoll: tidak bisa menembak, reload, melempar item, atau memakai medkit.
- Atur di kode: `RG_FALL_V` (ambang jatuh), `RG_SETTLE`, `RG_LIE` (lama diam, 1 dtk), `RG_UP` (lama bangun).

## v10.179 — UI premium: Pengaturan & Teman
- **Pengaturan**: panel kaca dengan header (ikon, judul, tombol tutup X), tab LAYOUT/AUDIO/SENSITIVITAS/GRAFIS berbentuk segmented control, tiap opsi berupa baris kartu, **slider berwarna dengan progres** + nilai dalam pill, dropdown bergaya, blok kode CoC rapi, tombol LANJUT MAIN/TUTUP besar di footer, tombol reset berwarna merah.
- **Teman** (aksen cyan): kartu **ID KAMU** (besar, tombol SALIN), kolom tambah teman, kartu undangan & permintaan, daftar teman dengan avatar, **titik status online** bercahaya, tombol GABUNG/TERIMA (hijau), UNDANG (cyan), TOLAK/HAPUS (merah), ringkasan "n online · n teman" di header. Popup undangan party ikut dipercantik.
- Fungsi tidak berubah (semua tombol & aksi sama).

## v10.178 — UI premium: Tas, Lootbox & Airdrop
- **Panel baru**: latar kaca blur, header dengan ikon + judul + jumlah barang, tombol tutup bulat (X), animasi muncul halus. Airdrop bertema **oranye-merah dengan strip hazard**, Lootbox **emas**, Tas **amber**.
- **Lootbox & Airdrop**: item tampil sebagai **kartu** (ikon besar, nama, info, tombol AMBIL), diurutkan dari yang paling langka. Warna **kelangkaan**: abu (biasa) → biru (langka) → ungu (epik) → emas (legendaris) → merah (mitos); item legendaris/mitos berpendar. Tombol besar **AMBIL SEMUA (n)** di footer.
- **Tas**: slot senjata berupa kartu berwarna kelangkaan (senjata dipegang diberi label *DIPEGANG* & glow), jumlah peluru di magasin/cadangan, baris attachment yang rapi, **bar durability** untuk Vest & Helm, peluru/granat berwarna per jenis. Tab TAS/MEDKIT berbentuk segmented control.
- Responsif untuk layar kecil/landscape (panel menyusut, isi bisa di-scroll). Mengikuti pengaturan *reduce motion*.
- Fungsi tidak berubah (semua tombol & aksi sama).

## v10.177 — Airdrop dibuka seperti lootbox (tanpa lootbox jatuh)
- Setelah mendarat, airdrop **tidak lagi menjatuhkan lootbox** di sampingnya. **Peti airdrop itu sendiri** yang bisa dibuka: dekati lalu tekan **AMBIL** → menu **ISI AIRDROP** (sama seperti menu lootbox: ambil satu per satu / **AMBIL SEMUA**, tutup dengan menekan area kosong).
- Sisa barang **tetap di dalam peti** (tidak dijatuhkan sebagai lootbox baru), juga saat bot mengambil sebagian. Peti habis → asap merah hilang.
- Online: isi peti tersinkron antar pemain (flag `ad` pada pesan `dr`).

## v10.176 — Laci HUD & reset 2 langkah
- **Laci HUD**: di mode ATUR HUD & TOMBOL, pilih HUD/tombol/analog/crosshair → **SIMPAN KE LACI** menyembunyikannya dari layar (posisi & ukurannya tetap tersimpan). Tombol **LACI HUD (n)** di bar atas membuka daftar item tersimpan; ketuk item untuk mengembalikannya, atau **KEMBALIKAN SEMUA**. Tersimpan permanen di perangkat. Tombol Pengaturan (ikon gigi) tidak bisa disembunyikan agar menu selalu bisa dibuka.
- **Reset dengan verifikasi 2 langkah** (RESET LAYOUT di Pengaturan & RESET di mode atur): (1) dialog konfirmasi yang menyebut apa yang akan direset dan berapa item laci yang ikut kembali, (2) **tahan tombol merah 2 detik** sampai penuh (dilepas = batal). Reset mengembalikan posisi/ukuran/transparansi dan mengeluarkan item dari laci.
- Catatan: isi laci belum ikut dalam kode layout (CoC) yang dibagikan.

## v10.175 — Semua HUD & kontrol bisa diatur (lobi & dalam game)
- Pengaturan → Layout → **ATUR HUD & TOMBOL** (panel pengaturan yang sama dibuka dari lobi atau dari ikon pengaturan dalam game).
- **HUD**: darah, stamina, info/zona, peta mini, kill feed, slot senjata/medkit/lempar, armor+peluru, amunisi, petunjuk aksi, ban, serta elemen baru yang sebelumnya terkunci — **log damage, lokasi, bar progres, panel lompat** — kini bisa **digeser, diubah ukurannya (50–200%) dan transparansinya**. Sebelumnya HUD hanya bisa digeser.
- **Analog (joystick)**: bisa digeser (posisi diam), diubah ukuran & transparansi; zona gerak jempol ikut menyesuaikan ukuran. Titik lari otomatis mengikuti posisi analog.
- **Crosshair**: ukuran & transparansi lewat lingkaran penanda di tengah layar saat mode atur (tidak bisa digeser agar tetap di titik bidik).
- Tombol Drone (v10.174) ikut dalam kode layout (CoC) tanpa merusak kode lama; elemen baru ditaruh di akhir daftar.
- RESET mengembalikan posisi/ukuran/transparansi HUD & analog ke bawaan.

## v10.174 — Item lempar baru: Drone
- **Drone** (item lempar, ikon drone): slot **maksimal 1**. Bisa ditemukan sebagai loot (tidak dipakai/diambil bot). Pegang lewat slot lempar lalu tombol **TEMBAK** = terbangkan.
- Drone naik ke **ketinggian 30 m** (dari posisi berdirimu) lalu **terbang lurus** ke arah bidikan. **Menabrak apa pun** (bangunan, tanah, gunung, pemain, kendaraan, batas peta) → **meledak: damage 100** untuk semua dalam radius 7 m (tercatat di kill feed dengan ikon drone). Batas waktu terbang 120 dtk (lalu jatuh).
- **Kamera Drone**: selama drone ada, muncul **tombol berlogo drone di HUD** (di PC juga tombol **V**). Ditekan → tampilan kamera drone dengan **efek layar yang sama seperti saat menonton pemain lain** (scanline CRT, noise, glare, REC) + info ketinggian/jarak. HUD disembunyikan.
- **Menutup kamera**: cukup **ketuk area kosong** layar (atau Esc/V di PC). Drone tetap terbang. Bila drone meledak saat ditonton → layar **Connection Lost** (TV noise + tulisan merah, bunyi sama dengan layar mati), ketuk area kosong untuk menutup.
- **Dua drone**: menerbangkan drone kedua saat yang pertama masih terbang → **drone pertama jatuh dan meledak** (damage 100 juga).
- Online: drone tampil di pemain lain (visual); damage dihitung di pihak pemilik, seperti item lempar lain.
- Catatan: posisi tombol Drone tetap (kanan-bawah, di atas tombol lompat) dan belum bisa digeser di ATUR POSISI TOMBOL.

## v10.173 — Bot hemat (logika sederhana untuk bot yang tidak ter-render)
- Bot yang **di luar kamera / jarak pandang** (memakai penentu terlihat yang sama dengan v10.172) kini memakai **logika sederhana**: tanpa melihat, membidik, menembak, melempar. Hanya mencari tujuan (loot / zona aman) dan **menghindari zona Danger, radiasi nuklir & luar zona aman** (tujuan yang berbahaya diganti titik aman di dalam zona).
- **Ketemu musuh** (sesama bot hemat, <45 m, ada garis pandang) → keduanya berhenti saling berhadapan; setelah **10 detik** pemenang **dihitung acak** (condong ke HP + armor; `BLITE.fair=1` = murni 50/50). Yang kalah mati/knock (kill tercatat di feed & kotak loot jatuh), pemenang kehilangan 10–50% HP (tidak sampai mati).
- **Kembali jadi bot biasa** bila: ter-render (jeda 1,5 dtk), ada pemain/bot penuh (bukan hemat, termasuk Mr-Dummy) dalam 110 m, pemain online lain dalam 360 m, teman knock dalam 70 m, kena damage (8 dtk), naik kendaraan / di udara / knock / terlempar. Duel yang sedang berjalan dibatalkan.
- **Syarat hemat: tidak ter-render oleh pemain mana pun di match** — kamera sendiri (kerucut pandang + jarak kabut) dan pemain online lain (dalam 360 m, atau berapa pun jaraknya bila ia di udara / di ketinggian >25 m).
- **Mr-Dummy tidak pernah hemat.** Bot hemat tidak naik kendaraan.
- Refactor: pemilihan tujuan (`botGoal`) dan gerak (`botStep`) dipisah dari `ai()` agar dipakai bersama; perilaku bot biasa tidak berubah. Pengaturan di konstanta `BLITE`.

## v10.172 — Animasi di luar kamera & jarak pandang dinonaktifkan
- Animasi **pemain & bot** (pose jalan/lari, reload, medkit, parasut, mati), **kendaraan** (suspensi, roda, asap, api, percikan), **efek skin**, **asap granat**, **api molotov**, **baling-baling pesawat**, **Drone SJ/UAV**, **Life Statue**, dan asap menara rusak kini hanya diproses bila **terlihat kamera dan dalam jarak pandang (kabut)**.
- Objek dalam **12 m** dari kamera tetap dianimasikan (agar bayangan dekat tidak membeku).
- Tidak berubah: posisi, fisika, damage, AI bot, timer, **suara langkah** musuh di belakang, karakter sendiri/target tontonan, dan pemain yang sedang terlempar.

## v10.171 — Kunci kontrol & "Connection Lost" sama-sama 0–15 m
- Di jarak **0–15 m** dari pusat Drone SJ pemain terkunci dan layar menampilkan **"Connection Lost"** (merah) dengan noise maksimum. Dekat pusat kini 45–15 m.

## v10.170 — Perbaikan bug tembus gunung, terlempar & kena fall damage
- **Penyebab:** saat pemain/bot mendorong ke lereng gunung yang curam, fisika menganggap posisi barunya "di dalam gunung" lalu menganggap tidak ada tanah, sehingga kecepatan jatuh (`vy`) terus bertambah tiap frame walau posisinya ditolak kembali. Akhirnya pemain "terlempar" ke permukaan lereng dengan kecepatan jatuh besar dan terkena **damage jatuh**.
- **Perbaikan:** bila gerakan ditolak lereng, tanah dihitung dari posisi lama yang valid (pemain tetap menapak, tanpa gravitasi menumpuk). Bila benar-benar terbenam di gunung (spawn/teleport/glitch), pemain dikeluarkan ke permukaan dengan kecepatan jatuh 0 sehingga **tidak kena fall damage**. Fall damage asli (jatuh dari tebing/terjun) tidak berubah.

## v10.169 — Kontrol terkunci dari jarak 0–15 m
- Radius kunci kontrol di pusat Drone SJ diperlebar dari 5 m jadi **15 m**. Tulisan "Connection Lost" tetap di 0–5 m.

## v10.168 — Buff SJ: jangkauan 150 m, kecepatan 10 m/s
- **Jangkauan SJ kembali jadi 150 m** (dulu 50 m). Zona (peta NO SIGNAL, UAV jatuh) = 150 m. Tingkatan layar disesuaikan: luar 150–90 m (noise), sedang 90–45 m ("connection timeout"), dekat pusat 45–5 m (noise parah), pusat 0–5 m ("Connection Lost" + kontrol mati).
- **Kecepatan Drone SJ: 10 m/s** (dulu 1 m/s).

## v10.167 — Culling kamera untuk air/laut (lebih lancar)
- Mesh **laut, sungai, dan pantai** dulu satu mesh raksasa tanpa culling, jadi seluruh laut ikut digambar tiap frame termasuk yang **di belakang pemain**. Kini dipecah jadi petak ±250–300 m dengan batas culling per petak: **petak di luar/di belakang pandangan kamera tidak digambar lagi**.
- Tampilan air tidak berubah (material, shader, urutan render sama; atribut GPU dipakai bersama sehingga memori tidak bertambah). Bila pemecahan gagal, otomatis kembali ke mesh utuh.
- Objek lain (pohon, bangunan, rumput per chunk; pemain, bot, kendaraan) sudah di-cull sesuai pandangan kamera dan tidak diubah.

## v10.166 — Panah teman UAV dikembalikan
- Panah teman di dalam zona UAV pada peta tampil lagi (pembatalan v10.165). Ikon drone UAV di peta tetap dihapus.

## v10.165 — Panah teman UAV dihapus
- Panah teman di dalam zona UAV pada peta dihilangkan. Zona UAV dan titik merah musuh di dalam zona tetap tampil.

## v10.164 — Zona UAV kembali di peta, SJ di-nerf 50 m, titik merah SJ
- **Perbaikan bug UAV di peta:** yang tampil lagi adalah **zona UAV** (lingkaran + titik pemain/teman di dalamnya). Yang dihapus dari peta hanya **ikon drone**-nya (dulu seluruh gambar UAV ikut mati).
- **Nerf SJ: jangkauan menyusut jadi 50 m** (dulu efek 520 m, zona 140 m). Zona (peta NO SIGNAL, UAV jatuh) = 50 m. Tingkatan layar ikut diperkecil: luar 50–30 m (noise), sedang 30–15 m ("connection timeout"), dekat pusat 15–5 m (noise parah), pusat 0–5 m ("Connection Lost" + kontrol mati).
- **Lokasi SJ di peta** ditandai **titik merah menyala**: muncul setiap 5 detik dan hilang dalam 1 detik (minimap & peta besar). Saat pemain di dalam zona 50 m peta tetap NO SIGNAL.

## v10.163 — Perbaikan suara kadang hilang
- Sistem audio kini **membuat ulang AudioContext otomatis** bila: statusnya `closed` (tidak bisa dihidupkan lagi), **jam audio beku padahal status "running"** (bug HP setelah telepon/ganti aplikasi/notifikasi), `resume()` gagal berulang, atau pembuatan awal gagal. Dulu suara mati permanen sampai game dimuat ulang.
- Mesin kendaraan, sirene, dan suara panik ikut direset & dibuat ulang di konteks baru. Mode `playback` iOS diaktifkan bila tersedia.

## v10.162 — Layar SJ memakai tampilan noise & teks merah layar mati
- Layar noise dekat Drone SJ kini sama dengan layar noise saat mati (noise abu-abu dengan garis scan bergerak + scanline + vinyet gelap).
- Tulisan **"connection timeout"** (kecil) dan **"Connection Lost"** (pusat) kini **merah** dengan glitch & kedip seperti tulisan Connection Lost saat mati.
- Hanya tampilan noise dan teksnya yang ikut — **bukan** seluruh animasi mati (tanpa slow-motion, CRT mati, Mission Failed, suara/jolt).

## v10.161 — Tulisan pusat SJ = "Connection Lost"
- Di pusat Drone SJ (0–5 m) tulisannya kini **"Connection Lost"** dengan gaya yang sama persis seperti layar saat mati (merah, monospace, glitch & berkedip). Tulisan kecil "connection timeout" di jarak sedang/dekat tidak berubah.

## v10.160 — Warna-warni di layar SJ dihapus
- Bar warna dan noise berwarna pada efek layar dekat Drone SJ dihilangkan; noise kini abu-abu/hitam-putih saja. Tulisan "connection timeout" / "connection", tingkat noise, dan kontrol tetap sama.

## v10.159 — Efek layar bertingkat di dekat Drone SJ, drone 1 m/s
- **Kecepatan Drone SJ: 1 m/s** (dulu 6 m/s).
- Efek layar berdasarkan jarak ke drone:
  - **Luar** (520–260 m): noise bertahap seperti biasa, tanpa warna & tanpa tulisan.
  - **Sedang** (260–90 m): noise + **warna-warni** (bar warna & noise berwarna); tulisan NO SIGNAL diganti tulisan kecil **"connection timeout"**.
  - **Dekat pusat** (90–5 m): masih sama (warna-warni + "connection timeout") tapi **noise jauh lebih parah** (makin pekat, glitch/robekan lebih banyak, makin dekat makin parah).
  - **Pusat** (0–5 m): noise maksimum, tulisan besar **"connection"**.
- Radius **pusat** yang mengunci kontrol disamakan jadi **5 m** (dulu 35 m), supaya sama dengan area tulisan "connection".
- Peta/minimap di zona SJ (≤140 m) tetap NO SIGNAL.

## v10.158 — Pusat Signal Jammer mengunci kontrol
- Pemain yang berada di **pusat Drone SJ** (radius 35 m dari titik tepat di bawah drone) **tidak bisa menginput apa pun ke karakternya**: gerak, lihat/kamera, tembak, lompat, reload, ganti senjata, pakai item, tas, kendaraan, dll. (keyboard, joystick, tombol layar, mouse, scroll semua diblokir).
- Tombol jeda/menu tetap berfungsi. Kontrol pulih otomatis saat keluar dari pusat, atau saat SJ hancur/hilang. Pesan: "PUSAT SIGNAL JAMMER — kontrol karaktermu terputus!".

## v10.157 — Label "SJ" di atas drone dihapus
- Tulisan/label **"SJ · Signal Jammer · jarak"** yang melayang di atas **Drone SJ** dihapus supaya badan drone terlihat jelas dan tampilan tidak norak. Efek jammer (noise layar, NO SIGNAL, UAV jatuh) tidak berubah.

## v10.156 — SJ setinggi UAV, eksekusi knock, kill milik yang knock
- **Drone SJ** kini terbang di **ketinggian yang sama dengan UAV** (45 m, gerak naik-turun sama).
- **UAV di kawasan SJ** kehilangan sinyal: **jatuh ke tanah sambil berputar & berasap lalu meledak**. Siapa pun yang terkena ledakan (radius 12 m) menerima **350 damage**. Tersinkron online (pesan `uvc`); feed: "UAV jatuh & meledak (zona SJ)".
- **Pohon (Sedang/Tinggi/Ultra)**: tidak ada lagi **daun melayang** (kartu isian dulu acak di udara, kini menempel di dahan; sebaran kartu di ujung dahan dirapatkan). Tajuk kini **tersebar dari bawah sampai atas** dengan dahan bawah panjang & mendatar seperti pohon sungguhan, dan tajuk/pinus dipasang lebih rendah di batang.
- **Kill dihitung dari yang membuat knock**, bukan penembak/eksekutor terakhir (juga kalau musuh knock dihabisi rekannya/ dieksekusi). Feed & banner kill ikut pemilik kill.
- **Eksekusi**: musuh yang knock (≤2,6 m) bisa dieksekusi lewat **tombol tengkorak** (PC: tombol **Y**). Karakter menghadap musuh, mengangkat pisau lalu **menusukkannya ke kepala** (1,5 dtk, tidak bisa bergerak/menembak selama itu). Online: pemain lain melihat animasinya.
- **Knock**: saat berhasil membuat musuh knock muncul **gambar knock + tulisan KNOCK** dan **dentuman kecil** (juga untuk knock pada pemain online).
- **Airdrop = lootbox**: isinya kini satu lootbox di samping peti (tidak terhambur lagi), diambil satu per satu atau AMBIL SEMUA.
- **AMBIL SEMUA** (airdrop & lootbox) **tidak menukar senjata** bila slot senjata penuh; senjata itu tetap di lootbox dan harus diambil manual lewat tombol AMBIL biasa.
- **Pendaratan airdrop**: siapa pun yang berdiri di titik pendaratan (±2,4 m) terkena **300 damage** dan **terlempar**.
- **Tutup lootbox/airdrop**: cukup tekan bagian kosong mana pun (di luar tombol dan baris barang).

## v10.155 — SJ lebih progresif & abu-abu
- Efek layar SJ **bertambah bertahap sejak ±520 m**: noise makin pekat saat mendekat → pola batang warna mulai tampak → di dalam zona muncul tulisan **NO SIGNAL** berkedip (bukan baru terasa saat masuk area). Peta/minimap tetap jadi NO SIGNAL di dalam zona.
- Drone SJ kini **abu-abu**. Drone tidak ditandai di peta/minimap sama sekali; hanya penanda "SJ" di dunia 3D.

## v10.153 — Drone SJ (Signal Jammer)
- Penanda **"SJ · Signal Jammer · jarak"** selalu tampil di atas drone (juga dari jauh dan menembus kabut), ukurannya membesar mengikuti jarak.
- Drone baru **SJ** selain UAV (ungu, label "SJ", parabola, cincin gelombang magenta). Terbang melintasi peta (muncul sekitar tiap 2,5–3,5 menit, hanya 1 sekaligus).
- **Makin dekat → layar makin seperti TV tanpa sinyal** (noise + garis, mulai ±330 m, HUD tetap terbaca). **Masuk zonanya (140 m) → minimap & peta besar berubah jadi layar TV bertuliskan NO SIGNAL.**
- **Bisa hancur**: ditembak, ledakan/granat (HP 350). Setelah hancur efek hilang. Feed: "X × SJ". Tersinkron antar pemain online (pesan sj / sjh / sjx).

## v10.151 — TV Tower
- Peta Vivid: **TV Tower** kini berupa menara TV sungguhan: batang beton langsing, kabin observasi bulat dengan pita kaca, **4 layar TV raksasa** (pola batang warna bertuliskan "NO SIGNAL"), parabola, dan antena merah-putih bersinar. Bukan lagi tiang bergaris seperti bangunan radio. Tabrakan tetap (pondasi, batang, kabin).

## v10.150 — Nama rekan tidak gepeng & tidak tertutup
- Label nama rekan kini dipasang di dunia game (bukan menempel di badan), jadi **tidak ikut miring/gepeng saat berenang atau tiarap**, selalu di atas kepala, tidak terpengaruh kabut, dan **tidak tertutup dinding / objek 3D**.

## v10.149 — Login Google lewat browser
- APK/EXE: **Masuk dengan Google** membuka **browser** untuk memilih akun Google (seperti login Google umumnya), lalu login selesai otomatis saat kembali ke game. Server: `login/google/start|complete|poll`, halaman `google-auth.html`. Aktif bila server mengisi `GOOGLE_AUTH_PAGE`; kalau tidak, tetap dialog kode OTP. Tambahan dependensi `@capacitor/browser`. Panduan di `server/AUTH.md`.

## v10.148 — Nama rekan setim
- Di dalam game **hanya nama rekan setim** yang tampil (nama musuh tidak lagi muncul). Label lebih mencolok: bingkai tebal + panah ke bawah, tembus dinding, membesar di kejauhan, dan **warnanya sama dengan warna panah rekan itu di minimap**. Saat rekan knock, nama jadi kuning dengan bar HP.

## v10.145 — Party & Google OTP
- **TEMAN** pindah ke bar atas lobi (dengan ikon). Tombol BUAT ROOM / kode room dihapus dari layar TEMAN.
- **Party** gaya game lain: panel PARTY di kanan lobi (4 slot, mahkota = ketua). Tekan UNDANG di samping teman online (atau tombol + di slot) → party dibuat otomatis, teman menerima popup TERIMA/TOLAK di lobinya dan langsung masuk party tanpa layar room lama. Ketua menekan **MULAI PARTY** (mode/map sesuai pilihan lobi, kekurangan pemain diisi bot); anggota menunggu. Selesai match kembali ke lobi dengan party tetap utuh. Layar room lama hanya dipakai mode LAN.
- Anggota party tampil sebagai karakter (skin masing-masing) + nama di lobi semua anggota.
- **Masuk dengan Google** di APK/EXE membuka dialog sendiri: ketik Gmail → kode OTP dikirim → masuk. Tidak lagi melewati form email biasa.
- `server/start-termux.sh` + `.env.example` untuk mengisi SMTP dan sandi admin dengan mudah.

## v10.144 — Login Google di APK/EXE
- Di APK/EXE tombol **Masuk dengan Google** tetap ada (namanya tidak berubah), tetapi verifikasinya kini lewat **kode OTP 6 digit** yang dikirim ke Gmail pemain, bukan popup Google. Di web tetap popup Google. Server tidak berubah; SMTP wajib diatur agar kode terkirim.

## v10.143 — Dead Dumb
- Nama game kini **Dead Dumb** (judul, lobi, PWA/APK/EXE, server) termasuk nama internal: paket `dead-dumb-*`, service `deploy/dead-dumb.service`, Docker/Fly/Render, appId Android `com.deaddumb.game3d`.
- **Login Google lewat Firebase Auth**: tombol "Masuk dengan Google" aktif bila `FB_CFG` di index.html diisi; token dikirim ke `login/google` (server tidak berubah, `GOOGLE_CLIENT_ID` = Web client ID Firebase). Panduan di `server/AUTH.md`.

## v10.142
- Kamera mati: selama efek MATI, kamera penonton (specCam) tidak lagi menimpa kamera first person (dulu terlempar lalu kembali). FOV dinormalkan, badan tetap terlihat.
- Editor layout dari lobi: tombol AMBIL (`bp`) dan NAIK KENDARAAN (`bv`) kini tampil (dulu tersembunyi) lengkap dengan ikon.
- Penumpang bisa membidik: tombol BIDIK `vb_a` (HUD penumpang, bisa digeser; kode layout lama tetap kompatibel), klik kanan di PC; kamera mendekat ke bahu saat bidik. ADS direset saat turun.
- Pohon (Sedang/Tinggi/Ultra): dahan bawah lebih rendah & tebal, ranting berdaun di sepanjang dahan, sisi dahan lebih banyak, pinus bercabang lebih tebal.

## v10.140
- Trees redone (Medium/High/Ultra only): leaf/needle cards (procedural alpha-tested textures) on recursive branches, whorled pines, tapered trunk with root flare + bark furrows, per-tree random rotation/scale, wind sway. Low/Potato/FPS booster keep old trees.
- Detail follows graphics level; chunks > 70 m away use a simplified tree (chunkVis LOD).

## v10.139
- Auto resolution (dr) now OFF by default (no longer force-enabled on touch devices).

## v10.138
- Spectate cam follows target head (hd world pos) and aim (bav), smoothed.

## v10.137
- Spectate: fixed stale bot dy (plane altitude) putting camera in sky.

## v10.136
- Mr-Dummy targets UAVs (player has priority).

## v10.135
- Mr-Dummy: aim lock on player, 2x damage (hitEnt).

## v10.134
- Mr-Dummy bot (60% per match): black skin, white eyes, AWM, 520 m sight, accurate aim, faster anti-stuck.

## v10.133
- UAV removed from map drawing.
- Aim point accounts for enemies on camera ray (shoulder parallax).
- Knock blur/dark overlay (knView).
- Moto rider pose + lean (0.72 rad) applied to rider.

## v10.132
- Pose duduk di kendaraan, animasi lompat jendela.
- Freefall: g=9.8 + drag, vterm 54-66 m/s.
- ADS/scope transition (ADK ease) for camera, FOV, lens.
- crashOcc: damage + ejection + tumble on fast crash; vehBlow shoves occupants.

## v10.131
- Tombol Isi Bensin (#bfu) bisa diatur di editor layout.
- Scope 3x khusus Bazooka (s3).
- Kamera spectate bot: pitch dari target/status udara.

# Mini Royale 3D v8

## Isi folder
| File | Fungsi |
|---|---|
| `index.html` | Game (satu file). Bisa dibuka langsung / dihosting di mana saja |
| `server.js` | Server LAN/online + penyaji game (tanpa dependensi, cukup Node.js) |
| `manifest.webmanifest`, `sw.js`, `icons/` | PWA: bisa "Install / Tambahkan ke layar utama" & jalan offline |
| `store.js`, `topup.js` | Dompet Baut / Baut Emas, spin, hadiah match, top up & voucher (semua di server, data di `data/players.json`) |
| `TOPUP.md` | Panduan menyalakan sistem top up |
| `lib/three.min.js` | three.js lokal (unduh dengan `npm run get-three`) agar offline |
| `capacitor.config.json`, `package.json`, `scripts/` | Persiapan membuat APK |

## 1. Main di browser (HP & PC)
- Hosting statis apa saja (GitHub Pages, Netlify, dll) → buka `index.html`. Atau `node server.js` lalu buka `http://localhost:8080`.
- HP: tombol sentuh otomatis. PC: tombol sentuh disembunyikan, pakai keyboard + mouse (WASD, klik kiri tembak, klik kanan scope, Tab/B tas, G lempar, X ganti item lempar).
- Pengaturan → **Grafis** (Kentang/Rendah/Sedang/Tinggi) dan **Resolusi layar** (50%–Tajam) diatur terpisah untuk HP lemah.

**Layar penuh & landscape (v10.35):** di browser, game meminta layar penuh + landscape pada ketukan pertama (browser mewajibkan ketukan) dan menampilkan layar "Ketuk untuk layar penuh" bila keluar dari layar penuh. Di Android Chrome kunci landscape hanya berlaku saat layar penuh. iPhone/iPad Safari tidak punya API layar penuh untuk halaman web: gunakan "Tambahkan ke layar utama" (PWA) agar penuh.

**v10.112:** **Suara layar akhir.** Semua lewat bus `ui` (ikut pengaturan volume) dan dibuat dengan WebAudio, tanpa file suara: `fxSndLost()` (TV "Connection Lost": desis statis + nada tes 1 kHz + glitch, ±2,4 dtk; juga dipakai layar "Koneksi terputus" saat jaringan putus), `fxSndOff()` (layar mati CRT, dipakai saat mati & menang: nada turun + dentum), `fxSndEnd(win)` (saat tulisan muncul: **Mission Complete** = fanfare naik C-E-G-C lalu akord; **Mission Failed** = "sad trombone" turun + dentum rendah). Cache SW `mr3d-v10-112`.
**v10.111:** **Perbaikan: sungai & danau tampak di bawah laut.** Sungai dibangkitkan sebagai garis panjang (1,6x peta) yang melewati pantai, dan sebagian danau jatuh di luar pulau, sehingga air + pasir tepinya (y .045) ikut tergambar di dalam laut dan menembus air laut yang transparan. Kini `addWater()` memotong sungai di garis pantai (`onIsl(x,z,-8)`) dan tidak menggambar danau yang pusatnya di luar pulau. Hanya visual: grid air gameplay (`WG`) tidak diubah. Berlaku untuk pulau utama (`ISL`), bukan Vivid/Clash. Cache SW `mr3d-v10-111`.
**v10.110:** **Tekstur dilengkapi (tetap hanya Sedang ke atas).** (1) **Gunung / tanah tinggi** (`rock`): kontras jauh lebih kuat; lereng hijau berumput berserat, bagian curam & tinggi berbatu dengan lapisan miring, jarak tampak sampai ±260 m. (2) **Daun pohon** (pinus & pohon bulat, `leaf`). (3) **Pasir** tepi sungai/laut/danau (`sand`, via `txSand()`). (4) **Tanjakan jembatan** (`asph` untuk permukaan, `wall` untuk sisi). Rendah & Kentang tetap material lama. Cache SW `mr3d-v10-110`.
**v10.109:** **Tekstur dunia (hanya grafis Sedang ke atas).** Tanah, bangunan, dan benda dunia lain kini bertekstur prosedural (tanpa file gambar, jadi ukuran game tidak bertambah). Blok `TX*` di `index.html` (`txMake`, `txReg`, `txApply`, `txOn`): tiap mesh dunia menyimpan material lama dan material bertekstur, lalu `applyGfx()` menukarnya. **Aktif** bila Grafis = Sedang / Tinggi / Ultra dan Peningkat FPS mati; **Rendah & Kentang memakai material lama persis** (tanpa biaya tambahan; ganti grafis saat main langsung berlaku). Jenis tekstur: `ground` (rumput berserat + bercak tanah kering, melanjutkan noise lama), `wall` (dinding bata untuk warna merah-bata, plester halus untuk warna terang, panel beton untuk lainnya; lantai/atap: ubin 1 m atau genteng untuk warna gelap; bawah dinding sedikit lebih gelap), `bark` (batang pohon beralur), `rock` (gunung: bintik batu + lapisan miring), `asph` (aspal Vivid retak halus), `pave` (trotoar & plaza Vivid berpetak 0,8 m), `grass` (taman Vivid). Detail halus memudar menurut jarak agar tidak berkilau/aliasing. Semua obstacle (`obs`) digambar lewat dua chunk: batang pohon (`bark`) dan sisanya (`wall`). Cache SW `mr3d-v10-109`.
**v10.108:** **Awan 3D realistis yang bisa ditembus.** Awan lama hanya lukisan di langit; kini ada awan sungguhan di ketinggian ±430–810 m (pesawat di 1000 m), jadi saat terjun kamu melewatinya. Blok `CLD` / `cldBuild()` / `cldFrame()` di `index.html`: tiap awan = kumpulan gumpalan (alas datar, menara kembang kol) yang digambar satu draw call; shader memberi tepi bergerigi, bagian atas & arah matahari terang, dasar kelabu kebiruan, tepi perak menghadap matahari; awan hanyut pelan tertiup angin dan diurutkan belakang→depan. Masuk awan: layar memutih bertahap (`#cldfx`, jarak pandang turun) dengan garis kabut mengalir ke atas saat jatuh, dan terdengar desau angin. Jumlah awan mengikuti Grafis (Kentang: mati · Rendah 224 gumpalan · Sedang/Tinggi 560 · Ultra 1200). Tata letak awan sama untuk semua pemain (seed tetap). Cache SW `mr3d-v10-108`.

**v10.107:** **Suara game lebih realistis.** (1) **Peluru lewat dekat telinga** (`whizSnd`): retakan supersonik + desing "zip" bila peluru musuh melintas <7 m dari kepala, panning sesuai sisi lewat; pistol/SMG subsonik lebih lembut, peredam jauh lebih pelan. (2) **Dampak peluru per permukaan** (`impSnd`): tanah, tembok/beton (kadang ricochet), air, logam/kendaraan, daging. (3) **Suara sakit** saat kena: benturan tubuh + dengusan berformant (`grunt`). (4) **Reload/pompa** ditulis ulang: klik pelepas magasen, geser, magasen masuk, tarik & lepas slide; shotgun: tiap selongsong ada denting kuningan + pompa. (5) **Mendarat** ditambah gemerisik perlengkapan. (6) **Ambien** (`ambTick`, bus baru `am` ikut Volume utama): hembusan angin, kicau burung (diam ±9 dtk setelah ada tembakan) dan debur ombak bila dekat air. Cache SW `mr3d-v10-107`.

**v10.106:** **PLAY langsung matchmaking tanpa layar baru.** Menekan PLAY tetap di lobi; di bagian atas lobi muncul pil "MATCHMAKING · n/total · estimasi ±x dtk" (`#mmbar`, `mmBar()`) dengan tombol BATAL. Berubah jadi "MATCH DITEMUKAN · memulai…" saat match terbentuk, dan "Gagal terhubung ke server" + COBA LAGI bila gagal. Layar MABAR ONLINE tidak lagi dipakai PLAY (hanya LAN / TEMAN). Cache SW `mr3d-v10-106`.

**v10.105:** (1) **Suara tidak lagi hilang tiba-tiba**: AudioContext yang berhenti sendiri (HP dikunci, pindah aplikasi, layar penuh/rotasi, notifikasi) kini dinyalakan ulang otomatis lewat `ares()` — tiap sentuhan/tombol, saat kembali ke game, saat status audio berubah, dan dicek tiap 1 dtk. Error suara tidak lagi bisa menghentikan tembakan (`fire()` membungkus `snd()`). (2) **Pembaruan tidak tersangkut di versi lama**: service worker kini mengambil `index.html` dari jaringan lebih dulu (cache hanya cadangan offline) dan mengunduh ulang file inti saat pasang, sehingga suara tembakan realistis (v10.90) selalu terpakai. Cache SW `mr3d-v10-105`.

**v10.104:** Stamina 5× lebih awet (pemain `-25→-5`/dtk, bot `-22→-4,4`/dtk saat lari; pemulihan tetap). Jarak tempuh kendaraan 2×: tangki motor 400→800, mobil/perahu 1000→2000, dan 1 Peluru Bensin = 40 m (sebelumnya 20 m), jadi jumlah peluru per tangki tetap. Cache SW `mr3d-v10-104`.

**v10.103:** (1) **Animasi mati karakter (kawan & lawan)** beda per jenis, dicatat di `deathKind()`: BIASA = sentakan, lutut lemas, jatuh makin cepat (telungkup bila ditembak dari belakang, telentang bila dari depan); HEADSHOT = kepala tersentak + percikan darah, langsung ambruk lemas dan terdorong; LEDAKAN = terlempar menjauhi pusat ledakan, berguling di udara, mendarat, mantul, meluncur (dibatasi dinding). Korban yang sudah tiarap/knock langsung lemas. (2) **Langkah kaki** ditulis ulang: berlapis (tumit + ujung kaki + tekstur), beda untuk rumput/kayu/batu, kiri-kanan bergantian, tepat saat telapak menyentuh tanah. (3) **Berdiri↔tiarap** memakan ±1 dtk (jongkok → berlutut → tangan menumpu → rebah) dengan jeda 1 dtk anti-spam (`setStnP`), kamera & kotak tembak mengikuti animasi (`saOf`). (4) Merangkak, jongkok, dan lompat lebih realistis. Cache SW `mr3d-v10-103`.

**v10.102:** **Tiga animasi mati berbeda** (jenis dicatat di `die()` → `FX.dty`: 0 biasa, 1 headshot, 2 ledakan via flag `EXPL`; efek pembuka di `fxDeathFx()`). BIASA: first person → slow motion → memburam → "Connection Lost". HEADSHOT: kilat putih→merah + dentuman, langsung layar TV "Connection Lost" dengan sentakan glitch (`#fxtv.jolt`). LEDAKAN: kilat putih menyilaukan memudar jadi oranye, kamera bergetar kuat, dengung telinga, slow motion lebih dalam, blur lebih berat, TV muncul lebih lambat (2,3 dtk). Semuanya berakhir dengan layar mati CRT → "Mission Failed". Cache SW `mr3d-v10-102`.

**v10.101:** Tulisan "Connection Lost" diperkecil: lebarnya kini ±20% lebar layar (`#fxcl`, font `clamp(13px,1.9vw,34px)`). Cache SW `mr3d-v10-101`.

**v10.100:** **Efek Fisheye** di Pengaturan → Grafis (juga di lobi): Mati / Rendah / Sedang / Tinggi (`cfg.fe`, tabel `FEK` = 0 / .25 / .5 / .8). Gambar 3D dirender ke target lalu dilengkungkan (`feRender()`): tengah layar diperbesar, tepi tetap penuh layar (tanpa pinggiran hitam). Di grafis Ultra, lengkungan dipasang di shader akhir `PP.m.comp` (`feW()`). HUD tidak ikut melengkung; bidikan tetap tepat di tengah layar. Bila perangkat gagal, efek mati otomatis (`FE.bad`). Cache SW `mr3d-v10-100`.

**v10.99:** **Motion blur** di Pengaturan → Grafis (juga di lobi): Mati / Rendah / Sedang / Tinggi (`cfg.mb`). Frame sekarang dicampur dengan frame sebelumnya (lapisan `#mbc`, di bawah HUD, resolusi setengah) dan kekuatannya mengikuti kecepatan putar/gerak kamera (`mbRender()`): diam = tajam, tanpa jejak. Maks. jejak: Rendah 40%, Sedang 60%, Tinggi 78%. Jejak dimatikan saat kamera melompat (teleport) dan saat game dijeda. Memakan sedikit performa, matikan di HP lemah. Cache SW `mr3d-v10-99`.

**v10.98:** **Tampilan layar TV jadul dibuat lebih asli, HUD tidak terpengaruh.** Efek (`#tvf`, z-index 1) berada di bawah HUD (`#hud`, z-index 2): garis scan, pola fosfor RGB, sudut tabung melengkung bertepi hitam, vignette, pantulan kaca, pita terang bergulir, kedip halus; ditambah filter kontras/saturasi/blur tipis pada kanvas 3D saja. HUD, tombol & teks tetap tajam. Cache SW `mr3d-v10-98`.

**v10.97:** (1) Mati karena **headshot** langsung loncat ke layar "Connection Lost" (tanpa first person/slow motion). (2) "Connection Lost" tampil penuh ±2,2 dtk (`FX_FULL`, `FX_OFF`). (3) Layar mati kini benar-benar hitam: lapisan efek & layar akhir berada di atas semua HUD (z-index 44–50) dan latar menghitam di akhir animasi CRT. (4) Pengaturan → Grafis (juga di lobi): **Tampilan layar TV** (garis scan, tepi melengkung, redup di sudut; `cfg.tv`, elemen `#tvf`). (5) Membuka Pengaturan **hanya menjeda game di mode offline**; di online game tetap berjalan. Cache SW `mr3d-v10-97`.

**v10.96:** **Efek layar akhir: mati, menang, knock.** (1) MATI: kamera pindah ke first person → slow motion (hanya offline; online tetap kecepatan normal agar sinkron) → pandangan memburam → layar TV tanpa sinyal bertulisan merah "Connection Lost" → layar mati (animasi CRT jadi garis lalu titik) → "Mission Failed" merah menyala → tombol Lobi & Main Lagi muncul pelan-pelan. Di mode tim saat rekan masih hidup, urutan berhenti setelah "Connection Lost" lalu kembali menonton rekan; bila tim akhirnya habis, urutan dilanjutkan sampai "Mission Failed". (2) MENANG: first person → layar mati → "Mission Complete" kuning menyala → tombol muncul pelan. (3) KNOCK: first person, pandangan makin memburam & gelap seiring darah kuning berkurang, tulisan "Fatal Error" berkedip lambat di tengah layar; hilang otomatis saat bangkit. Kode: blok `FX` / `fxTick()` / `fxCam()` / `fxFinal()` tepat sebelum `over()`; `over()` kini memanggil `fxFinal()` (bukan langsung menampilkan layar akhir); `fxReset()` dipanggil saat match dimulai. Waktu dapat diatur lewat `FX_TV` (mulai TV), `FX_OFF` (mulai layar mati), `FX_WIN` (jeda sebelum layar mati saat menang). Mode Clash tetap memakai layar akhir lama. Cache SW `mr3d-v10-96`.

**v10.95:** **Crosshair per senjata, rumput & semak realistis, gerbang TV Tower, animasi medkit, suara ledakan.** (1) Crosshair berbeda tiap jenis: pistol, SMG, rifle, marksman, sniper, shotgun, Gatling, Bazooka, Grenade Launcher, Flamethrower dan tinju (`xhKey()` + `switch` di `xhair()`). (2) Rumput = rumpun helai melengkung bergradasi & bergoyang angin; semak = gumpalan daun bertumpuk (`mkTuftGeo`, `mkBushGeo`, `mkWindMat`); detail mengikuti Grafis; layout peta STATIC tidak berubah. (3) Tulisan BERSEMBUNYI dihapus. (4) Pagar TV Tower (peta Vivid) dulu tertutup rapat: kini ada gerbang selatan & barat di `vvTV()`. (5) Tiap medkit punya model & gerakan sendiri (Perban, Medkit, First Aid, Adrenalin, Kit Bangkit) di blok animasi `mu` pada `sync()`. (6) `boomSnd()` ditulis ulang berlapis (retakan, bentakan, sub-bass, gemuruh, serpihan, gema; meredam sesuai jarak, ledakan besar lebih lama). Cache SW `mr3d-v10-95`.

**v10.92:** **Perbaikan jeep berputar saat ban bocor:** kemiringan visual jeep (`rotation.z` di `vehVisual`) dulu dikurangi tiap frame sehingga terus menumpuk dan badan mobil berputar seperti kipas; kini nilainya ditetapkan (maks ±0,045 rad) dan kembali 0 saat ban normal. **Tanpa emoji + foto profil.** (1) Semua emoji di game diganti ikon SVG buatan sendiri (kamus `IP` di `index.html`, dipanggil lewat `I('nama',ukuran)`); teks notifikasi/HUD dibersihkan dari emoji. Logo game ada di pojok kiri atas lobi. (2) **Foto profil berupa logo**: 24 pilihan (`AVE` & `AVC` di `index.html`), bisa diganti kapan saja lewat ketuk logo di lobi (pojok kanan atas), layar TEMAN, atau SKIN → AKUN. Disimpan di server (`av` di akun, endpoint `profile/avatar`), ikut ke semua perangkat, dan tampil di daftar teman, permintaan teman & undangan. Pemain baru otomatis mendapat logo dari ID akunnya. Jumlah logo di server (`AVN` di `store.js`) harus sama dengan jumlah di klien.

**v10.88:** **Peta STATIC & jangkauan Gatling Flame Tower.** (1) Tata letak peta (sungai, danau, gunung, gedung, pohon, kontainer) dan ke-8 daerah bernama (Garnisun, Bhayangkara, Flame Tower, Factory, Andromeda, Borneo Village, Cakra, Market) kini selalu sama tiap match: dibangkitkan dari seed tetap `MAPSEED` (dekat `mulb()`). Andromeda selalu di titik yang sama, dst. Yang tetap acak: isi loot (`RL`), pusat zona, jalur pesawat, kendaraan, airdrop. Mode Clash tetap memuat map baru tiap babak. (2) Skin Samurai Merah kini punya **helm samurai (kabuto)** berjambul emas bertanduk dan **topeng samurai (menpō)** hitam bergigi emas (`SKINS.samurai`). Skin eksklusif tidak menampilkan model vest & helm (armor tetap mengurangi damage). (3) Gatling Flame Tower hanya membidik target dalam jarak horizontal = tinggi menara (`FT.rg`, ±35,5 m ke pusat senapan; dulu 105 m). Ubah `rg` di `spTower()` bila ingin jangkauan lain.

**v10.87:** **Fall damage diubah.** Jatuh di bawah 10 m tidak terkena damage. Mulai 10 m = 30 HP, lalu dikali 1,5 setiap naik 8 m (18 m = 45, 26 m = 67,5, 34 m ≈ 101, 42 m ≈ 152, …; batas 900). Konstanta `FALL_MIN/FALL_BASE/FALL_STEP/FALL_MUL` di dekat `fallDmg()`. Pincang >16 m tetap.

**v10.86:** **Login Email (OTP) & Google.** Akun kini bisa dihubungkan ke email agar saldo & skin aman bila data browser terhapus / ganti HP, dan bisa dipakai di banyak perangkat. Layar SKIN → kotak AKUN: kirim kode 6 digit ke email, tombol Google (bila `GOOGLE_CLIENT_ID` diisi), dan KELUAR AKUN. File baru `auth.js` (tanpa dependensi). **Panduan pengaturan SMTP & Google: `AUTH.md`.**

**v10.85:** **Skin eksklusif tinggal satu: SAMURAI MERAH.** (1) Semua skin lama (Cryo, Volt, Inferno, Void, Aurum) dihapus; skin lama di akun dibersihkan otomatis saat server start. (2) Samurai Merah: baju zirah merah, ikat kepala berekor, **katana di punggung (menggantikan tas)**, **aura api emas** + cincin & partikel emas, serta **animasi jalan & lari sendiri**. (3) Hanya lewat **SPIN EMAS = 5 Baut Emas** (`CFG.goldSpinCost` di `store.js`); Spin Baut dihapus; jaminan pity ke-10; bila sudah punya skin, spin ditolak. (4) **Perbaikan reel spin**: hadiah kini berhenti tepat di garis tengah (posisi diukur dari DOM; sebelumnya meleset karena border kartu tidak dihitung).

**v10.84:** **Spin Baut & Spin Emas dipisah, Baut dari match, TOP UP Baut Emas.** (1) Layar SKIN punya 3 tab terpisah: **SPIN BAUT** (reel, peluang & pity sendiri), **SPIN EMAS** (reel, peluang & pity sendiri) dan **TOP UP EMAS**. Peluang tiap hadiah ditampilkan ke pemain (dari `TABLE` di `store.js`). Spin Baut tidak lagi memberi Baut Emas dan skin ganda di Spin Baut hanya dikembalikan dalam Baut: **Baut Emas tidak bisa didapat dari bermain**. (2) **Baut dari match**: pemain di server (online / LAN) mendapat Baut di akhir Battle Royale (ikut, kill, bertahan, juara 1 / top 3 / top 10) dan Clash (ikut, kill, menang / seri), tampil di layar akhir match. Server yang menghitung & memeriksa: waktu match diukur server, sekali per match, kill dibatasi wajar, ada batas per match dan **batas harian** (`CFG.reward` di `store.js`), hadiah ×0,5 bila di room hanya 1 manusia. Offline vs bot & HP = HOST **tidak** memberi Baut (tidak bisa diverifikasi). (3) **Top up Baut Emas** (`topup.js`): paket harga bisa diubah, order & saldo di server, tiga jalur: **manual** (transfer lalu admin `paid <ORDER>`), **Midtrans** otomatis lewat webhook (opsional) dan **voucher** (`voucher 65 0 10`). Semua kredit idempoten (satu order tidak bisa dikreditkan dua kali). Perintah konsol baru: `orders`, `paid`, `cancel`, `voucher`, `vouchers`. Panduan lengkap: **TOPUP.md**. Env baru: `PAY_INFO`, `PAY_CONTACT`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_PROD`, `TRUST_PROXY`, `DATA_DIR`. Cache SW `mr3d-v10-84`.

**v10.83:** **Baut, Baut Emas & Skin Eksklusif.** (1) Mata uang di luar game: **Baut** dan **Baut Emas**, disimpan di server (`data/players.json`), tampil di lobi (pojok kanan atas). Saldo awal 0; **hanya bertambah lewat gift dari server**. (2) **Gift**: ketik di terminal server `gift <ID|nama|*> <baut> <emas> [pesan]` atau `skin <ID|nama|*> <samurai>`, `list` untuk melihat semua akun. Lewat HTTP: `curl -X POST http://HOST:8080/api/admin/gift -d '{"key":"KUNCI_ADMIN","to":"ID","bolts":500,"gold":10,"msg":"hadiah"}'` (kunci admin dicetak saat server start, tersimpan di `data/admin.key`, atau set env `ADMIN_KEY`). ID pemain (6 huruf) tampil di layar SKIN. (3) **SKIN ✨** di lobi: Spin Baut (100) & Spin Emas (5), animasi reel, jaminan pity, skin ganda ditukar saldo. Harga, peluang & pity ada di `store.js` (`CFG`, `TABLE`). (4) **5 skin eksklusif** dengan model 3D tambahan, animasi, glow & partikel: Cryo Wraith, Volt Striker (epic), Inferno Titan, Void Reaper (legendary), Aurum Sovereign (mythic, hanya dari Spin Emas). Hanya hiasan, tidak ikut hitbox. (5) Skin **tidak bisa dijadikan Kode CC** dan **tidak bisa diedit**: Editor Karakter terkunci selama skin aktif, pilih DEFAULT dulu. (6) Spin & kepemilikan dicek di server; skin pemain lain di room hanya tampil bila server memverifikasinya (mode HP = HOST tidak menampilkan skin). Akun = kode rahasia di perangkat; ada tombol SALIN/PULIHKAN KODE AKUN. Cache SW `mr3d-v10-83`.

**v10.82:** **Parasut otomatis terbuka di 100 m** di atas tanah (dulu 200 m). Konstanta `CHUTE_AUTO` di dekat `openChute()`; teks bantuan & HUD terjun bebas ikut memakai angka ini. Cache SW `mr3d-v10-82`.

**v10.81:** **Reload 3× lebih cepat** untuk semua senjata, **kecuali Kar98k dan Bazooka** (tetap normal). Diatur di loop setelah tabel `WP` (`rel` dibagi 3; kecualikan senjata lain lewat daftar `kar`/`bazooka`). Cache SW `mr3d-v10-81`.

**v10.80:** **Animasi aksi & crosshair progres.** (1) **Reload bertahap**: senjata dimiringkan, tangan bebas turun mengambil magasen, magasen masuk (hentakan kecil), lalu menarik slide/bolt; shotgun memasukkan peluru berulang. (2) **Medkit**: kit diambil dari bawah, tangan membalut/menyuntik dengan irama sesuai jenis (Perban cepat, First Aid lambat, Adrenalin ada tusukan di tengah), kepala menunduk, kit ditutup di akhir. (3) **Terjun dari pesawat**: lompat keluar dari tegak lalu telungkup, tangan & kaki berkibar karena angin, miring saat berbelok. (4) **Buka parasut**: tangan meraih tali di punggung, badan tersentak, kaki mengayun lalu berayun tenang; kamera ikut terguncang. (5) **Crosshair**: tanda silang "senjata terhalang tembok" tidak lagi menutupi lingkaran progres **reload / medkit / revive** (saat revive hanya titik kecil agar ring hijau jelas). Fungsi `xhBusy()`, blok "v10.80" di `sync()`. Cache SW `mr3d-v10-80`.

**v10.79:** **Crosshair reaktif.** Crosshair berubah **merah** saat bidikan tepat di badan/kepala musuh (uji yang sama dengan `trace()`: terhalang tembok tidak dihitung, rekan satu tim tidak dihitung, hanya dalam jangkauan senjata). Berlaku untuk crosshair biasa, red-dot (lebih besar & menyala), dan scope biasa (hitam → merah). **Scope IR**: reticle kini **merah gelap**, dan menjadi **merah terang + glow** saat di badan musuh. Ada jeda 130 ms agar tidak berkedip di tepi badan. Fungsi `aimHot()`; warna di `xhair()` dan `drawScope()`. Cache SW `mr3d-v10-79`.

**v10.78:** **Animasi jatuh, mendarat & pincang.** (1) Saat jatuh bebas (>±1,5 m) tangan terangkat mengepak dan kaki menendang. (2) Saat mendarat: badan menekuk (lutut/paha/condong), lengan terbuka, debu di kaki, kamera menunduk & bergetar — makin keras jatuhnya makin dalam & lama (0,35–1 dtk). (3) Jatuh dari **>16 m** membuat pemain/bot **pincang 5–10 dtk**: kecepatan ±50%, tidak bisa sprint, lompatan lebih rendah, gaya jalan miring dengan satu kaki kaku. Atur di `landFx()` / `fallDmg()` (ambang 16 m, durasi `5+min(5,(h-16)*.6)` dtk) dan blok "v10.78" di `sync()`. Cache SW `mr3d-v10-78`.

**v10.77:** **Fall damage**. Jatuh dari tempat tinggi kini melukai: aman sampai 3,5 m, lalu makin tinggi makin sakit (≈23 HP @5 m, 78 @8 m, 160 @12 m, 265 @16 m, 378 @20 m, tewas dari ≥ ±23,5 m pada HP 500). Dihitung dari kecepatan mendarat, menembus armor, muncul notifikasi "Jatuh dari ± N m! -X HP" dan tercatat di kill-feed sebagai "Jatuh dari ketinggian". Lompat biasa, turun tangga, dan pendaratan parasut tidak terkena. Atur di fungsi `fallDmg()` (ambang 3,5 m, rumus 15·d + 0,5·d²). Cache SW `mr3d-v10-77`.

**v10.76:** **Flame Tower** dibuat ulang: menara kini **silinder** (jari-jari 8,4 m, tinggi ±29 m) dengan **tangga spiral di luar** (115 anak tangga @25 cm, ±300° dari pintu masuk selatan sampai atap, dengan pagar). **Pintu/gerbang dihapus** (pintu masuk kompleks selalu terbuka; interior & pintu menara tidak ada lagi). Loot dipindah ke anak tangga (16 titik) dan atap (4 titik); api sudut dipindah ke atap. Fisika: pemain kini tetap "menempel" ke tanah saat turun <0,62 m sehingga tidak terpental dari tangga. Cache SW `mr3d-v10-76`.

**v10.75:** Perbaikan **gedung hilang & pandangan terpotong**. (1) Chunk gedung salah dianggap "benda kecil" (kotak 1×1×1 berradius 0,866 < 0,9) sehingga disembunyikan setelah ±140–340 m dari pusat chunk, padahal kabut baru menutup di 220–2500 m; kini hanya chunk rumput yang dibatasi jarak (`chunked(...,true)`). (2) Uji tampil chunk memakai kotak pembatas asli tiap chunk (dihitung saat dibangun), bukan bola tetap 214 m yang bisa meleset untuk bangunan besar di tepi chunk. (3) `cam.near/far` kini dihitung ulang tiap frame dari satu sumber (`max(Q('cam'), kabut+80)`, atau 1/2600 saat di ketinggian >150 m) sehingga tidak ditimpa `fit()` saat layar diputar/ukuran berubah. Cache service worker dinaikkan ke `mr3d-v10-75`.

**v10.74:** Bot kini bisa **berlari** (kecepatan 8, memakai stamina seperti pemain) saat berpindah tempat, jauh dari musuh (>55 m), di luar zona, atau menghindari bahaya; saat bertarung tetap berjalan. Bot juga **buta terhadap musuh yang terhalang dinding**: musuh hanya dikenali bila garis pandang terbuka (dicek berkala, 4 musuh terdekat dalam 95 m), dengan toleransi ±0,65 dtk saat musuh baru saja bersembunyi. Atur lewat konstanta `BOTSEE` (range, grace).

**v10.73:** Bot tidak lagi terlalu kuat: ada waktu reaksi (±0,5–1,2 dtk) sebelum menembak saat menemukan target baru atau target muncul dari balik tembok, crosshair bot mengejar target dengan lag (bukan langsung menempel), bidikan bergoyang, tembakan per rentetan dengan jeda, dan spread bot lebih besar saat bergerak. Atur kesulitan lewat konstanta `BOT` di `index.html` (react, err, track, thr) — makin besar react/err & makin kecil track = makin mudah.

**v10.71:** **⚡ Peningkat FPS (eksperimental)** di Pengaturan → Grafis (juga di panel Offline). Saat hidup (resolusi layar tidak diubah): bayangan/awan/efek air & post-process Ultra dimatikan, jarak pandang, jarak entitas, loot & asap dikurangi, partikel lebih sedikit, medan lebih kasar (berlaku di match berikutnya), animasi pemain jauh (>50 m) diperbarui bergantian, peta mini lebih jarang digambar. Indikator ⚡ muncul di penghitung FPS.

**v10.70:** Grafis **✨ Ultra** (Pengaturan → Grafis, atau di panel Offline): bayangan 4096 yang diperbarui tiap frame, anti-aliasing MSAA 4x, bloom, god rays matahari, vignette, grain halus & grading filmik, cahaya matahari lebih kontras, jarak pandang/detail medan/partikel lebih jauh, resolusi bawaan Tajam. Berat untuk HP lemah — gabungkan dengan "Resolusi otomatis" atau turunkan Resolusi layar bila patah-patah. Bila perangkat tidak mendukung efek ini, game otomatis kembali ke render biasa.

**v10.69:** Tombol PENGATURAN di lobi kini membuka panel pengaturan yang sama persis dengan di dalam game (Layout, Audio, Sensitivitas, Grafis, kode CoC), termasuk ATUR POSISI TOMBOL: lobi disembunyikan sementara agar tombol bisa digeser, lalu kembali ke pengaturan saat SELESAI. Pengaturan offline (jumlah bot, mode tim) tetap di tombol OFFLINE · VS BOT. Perbaikan musik lobi yang tidak terputar: pemutar sekarang mencoba ulang di setiap sentuhan/klik (touchend, pointerup, click), dan bila streaming gagal (WebView/APK, hosting tanpa Range) otomatis mengunduh file lalu memutarnya dari blob. Cache service worker dinaikkan agar versi lama terganti.

**v10.68:** Lagu lobi dipilih manual: tombol ♫ di kanan atas lobi membuka daftar lagu (dari `music/lobby/tracks.json`); lagu terpilih diputar terus (loop) dan diingat. Tidak ada lagi ganti lagu otomatis/acak.

**v10.67:** Clash tidak lagi punya layar/tab terpisah. Di lobi, panel kiri-bawah punya pemilih mode ◀ BATTLE ROYALE / CLASH ▶ (pilihan tersimpan): tombol PLAY online, LAN, HP=HOST dan OFFLINE (vs bot) sama untuk kedua mode; tombol ukuran tim memilih Solo(1v1)/Duo/Trio/Squad.

**v10.66:** Musik lobi "Just Launched" (folder `music/lobby/`). Tombol 🎵 (hidup/mati) & ⏭ (lagu berikut) di kanan atas lobi; slider "Musik lobi" di Pengaturan → AUDIO; musik otomatis berhenti saat main. Menambah lagu: taruh file di `music/lobby/` lalu tambah 1 baris di `music/lobby/tracks.json` (lihat `music/README.txt`). Karakter di lobi bisa diputar dengan menyeret (kembali sendiri setelah ±3 dtk); ketuk tetap memicu animasi. Server mendukung HTTP Range untuk audio.

**v10.65:** Peta mini punya 2 mode (Pengaturan → LAYOUT, juga ada di menu jeda): *Kunci di utara* atau *Ikuti arah pemain* (peta berputar, arah hadap selalu ke atas, label tetap tegak). Menekan peta mini tetap membuka peta besar yang selalu utara di atas. Tanda lokasi lewat peta mini ikut menyesuaikan rotasi.

**v10.64:** map utama kini PULAU: tepi peta berubah jadi pantai berpasir + laut (garis pantai bergelombang, beda tiap match), di luar peta hanya ada air sejauh mata memandang (terlihat dari pesawat). Rumah/pohon/jembatan tidak dibangun di laut. Clash tetap arena kecil.

**v10.63:** angka damage headshot berwarna merah.

**v10.62:** darah layar kini bercak realistis (tanpa goresan panjang) dan berada di bawah HUD & tombol; angka damage tiap peluru tampil sendiri dan menumpuk ke atas saat rush.

**v10.61:** angka damage melayang di atas musuh (putih badan, kuning headshot, merah kill) menggantikan teks di tengah layar; darah di layar hanya di pinggiran dengan 4 model bercak (bulat+tetesan, percikan, goresan, bintang).

**v10.60:** ikon senjata kini dibuat otomatis dari data model 3D (tampak samping), jadi selalu sama dengan modelnya.

**v10.59:** puncak gunung tidak lagi bersalju (batu cokelat).

**v10.58:** hijau kaki gunung disamakan dengan hijau tanah (sebelumnya lebih terang).

**v10.57:** objek jauh dioptimalkan — chunk di luar ±230 m tidak lagi menggambar/menerima bayangan, dan benda kecil (semak, batu kecil, dll.) di chunk yang jauh disembunyikan. Tidak ada perubahan visual di dekat pemain (bayangan memang hanya ±70 m).

**v10.56:** kabut dihilangkan — langit/medan jernih sampai jauh, hanya 18% terjauh yang memudar halus (menyamarkan objek yang muncul); kabut asap smoke tetap ada.

**v10.55:** menghidupkan rekan (revive) kini 2 detik (sebelumnya 5). Slot Medkit hanya dipakai lewat tombol MEDKIT (PC: H); tombol TEMBAK menembak dengan senjata yang dipegang dan melepas medkit.

**v10.54 — Toko Clash:** tiap babak Clash diawali TOKO ±25 dtk; pemain dikurung di kandang persegi panjang (18×12 m, tidak bisa menembak/ditembak), mulai dengan pistol + 2 perban lalu membeli senjata, vest/helm, obat & item lempar memakai koin. Koin awal 3000; tiap babak semua +1800, tim menang +1500, MVP (kill terbanyak) +1000; sisa koin terbawa. Bot ikut membeli.

**v10.53:** pesawat utama terbang di **1000 m**; parasut **otomatis terbuka di 200 m** di atas tanah; sudut bidik atas/bawah tidak lagi dibatasi ±34° (kini hampir 90°); Jump Master yang ditunjuk selalu memegang kendali penuh parasutnya sendiri.

**Perbaikan (v10.52):** *Clash Solo* kini mode **1 vs 1** (2 pemain, 13 babak) dan menu Pengaturan bisa di-scroll sampai paling atas (tab Sensitivitas tidak lagi terpotong).

**Pengaturan bertab (v10.51):** menu Pengaturan dipisah jadi 4 tab. **Layout** (ukuran, transparansi, posisi tombol, kode CoC), **Audio** (volume utama, tembakan & ledakan, langkah kaki, peringatan & efek kill, pengumuman kill + tombol TES SUARA), **Sensitivitas** dan **Grafis** (warna darah, kualitas, resolusi, FPS). Sensitivitas dipecah lagi: *Kamera* (umum, horizontal, vertikal), *Membidik & scope* (tanpa scope, 2x, 4x, 6x-8x, 16x; pengali tambahan di atas sensitivitas umum yang sudah mengikuti zoom), *Saat menembak* (jari di tombol TEMBAK / tombol mouse ditahan) dan *Mouse (PC)*. Semua nilai tersimpan otomatis; tombol RESET SENSITIVITAS mengembalikan semuanya ke 100%.

**Jump Master (v10.50, mode Duo/Trio/Squad):** di pesawat, satu anggota tiap tim ditunjuk acak (hasilnya sama di semua perangkat karena memakai seed match). Saat Jump Master terjun, anggota tim yang masih mengikuti ikut terjun otomatis, lalu di udara mengikuti arah dan membuka parasut bersamanya. Tombol **BERHENTI IKUTI** (PC: `J`) = turun sendiri (menekan LOMPAT lebih dulu juga berarti turun sendiri); di udara bisa **IKUTI LAGI** selama Jump Master masih melayang. Jump Master bisa menekan **Serahkan ke …** (PC: `K`, ke rekan berikutnya) selama masih di pesawat. Bot selalu mengikuti Jump Master timnya. Tidak berlaku di Solo dan Clash.

## 2. Mode LAN (tanpa internet)
1. Di satu perangkat (PC/laptop, atau HP dengan Termux: `pkg install nodejs`): `node server.js`
2. Layar akan menampilkan alamat seperti `http://192.168.1.10:8080`.
3. Semua pemain (satu WiFi / hotspot) membuka alamat itu di browser → **MODE LAN** (IP terisi otomatis) → **MASUK ROOM** dengan kode room yang sama.
4. Pemain pertama jadi host: pilih **Mode tim** (Solo/Duo/Squad) & total peserta → **MULAI MATCH**. Sisa slot diisi bot.
- Catatan: halaman **HTTPS** tidak boleh terhubung ke `ws://` lokal. Untuk LAN buka lewat `http://IP:8080` atau pakai APK.
- Firewall PC harus mengizinkan port 8080.

## 2b. HP = HOST (tanpa server, tanpa komputer)
Tombol **HP = HOST (TANPA SERVER)** di menu. Satu HP menjadi host (lobi, bot, zona jalan di HP itu), HP lain tersambung langsung lewat WebRTC.
1. Host: isi nama → **JADI HOST** → **TAMBAH PEMAIN** → kirim *kode undangan* ke teman (chat, Nearby Share, dll).
2. Teman: **GABUNG** → tempel kode undangan → **BUAT KODE BALASAN** → kirim balik ke host.
3. Host: tempel kode balasan → **SAMBUNGKAN**. Ulangi untuk tiap teman. Lalu pilih mode & **MULAI MATCH**.
- Semua HP sebaiknya satu WiFi/hotspot (boleh hotspot dari HP host). Kode hanya perlu dikirim sekali di awal.
- Kalau host keluar, room bubar (tidak ada pemindahan host). Ideal untuk 2-8 pemain.
- Jika sambungan gagal: jaringan dengan "client isolation" (sebagian WiFi publik/kantor) memblokir antar-perangkat; pakai hotspot HP.

## 3. Membuat APK (Capacitor)
Butuh Node.js 20+, Android Studio (SDK + JDK 17+).
```bash
npm install
npm run get-three          # unduh three.js agar APK jalan offline
npm run android:add        # sekali saja, membuat folder android/
npm run android:sync       # salin game ke www/ lalu sync
npm run android:open       # buka Android Studio → Build > Build APK(s)
```
Atau tanpa Android Studio: `cd android && ./gradlew assembleDebug` → `android/app/build/outputs/apk/debug/app-debug.apk`.

**Layar penuh & landscape terkunci di APK sudah otomatis**: `npm run android:sync` menjalankan `scripts/patch-android.js` yang memasang `sensorLandscape` di AndroidManifest dan layar penuh imersif di `MainActivity.java` (belum diuji build di sini; kalau Gradle error, hapus `MainActivity.java` hasil patch dan pakai cara manual di bawah).

Cara manual (jika tidak memakai skrip): edit `android/app/src/main/AndroidManifest.xml` pada tag `<activity ...>`:
```xml
android:screenOrientation="sensorLandscape"
```
(`capacitor.config.json` sudah mengatur `androidScheme: http` + `cleartext: true` supaya APK bisa terhubung ke server LAN `ws://`.)

Opsional layar penuh imersif: di `MainActivity.java` tambahkan di `onCreate` setelah `super.onCreate(...)`:
```java
getWindow().getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | android.view.View.SYSTEM_UI_FLAG_FULLSCREEN | android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
```
Di APK, **MODE LAN**: isi IP perangkat host (mis. `192.168.1.10`), port 8080 otomatis.

Alternatif tanpa Android Studio: host folder ini di HTTPS lalu pakai PWABuilder (TWA). Mode LAN tidak jalan di cara ini, karena HTTPS memblokir `ws://`.

## HP = HOST dengan QR (offline)
Kode undangan/balasan kini ringkas (~150 karakter, awalan `MR2`) dan ditampilkan sebagai QR.
1. Host: **JADI HOST** → **TAMBAH PEMAIN** → muncul QR undangan.
2. Teman: **GABUNG** → **SCAN QR UNDANGAN** → otomatis muncul QR balasan.
3. Host: **SCAN QR BALASAN** → tersambung. Ulangi tiap teman.
- Kamera langsung butuh HTTPS / file lokal. Di `http://IP:8080` kamera diblokir browser; pakai tombol **FOTO QR** (ambil foto QR dengan kamera HP) atau tempel kode teks.
- three.js, pembuat QR & pembaca QR sudah tertanam di index.html: tidak butuh internet sama sekali.

## v10.89 — Dua map
- Peta lama sekarang bernama **Green Island**. Map baru **Vivid**: kota di satu pulau besar, jalan berkelok organik, sungai + jembatan, taman, pelabuhan, dan 7 pulau kecil di luar pulau utama.
- Pilih map lewat tombol **MAP** di lobi. Di mabar, **host** yang menentukan map (server meneruskan field `map` pada pesan `start`). Clash tetap memakai arena kecil.
- Vivid memakai 8 bangunan spesial sendiri (Armada, Hospital, Skyline, Terminal, Mall, Town Hall, TV Tower, Station) dan jaringan jalan berhierarki: bulevar pantai, jalan lingkar, avenue radial, lalu jalan lingkungan & gang yang selalu tersambung.
- Skyline di Vivid tidak memiliki Gatling (hanya menara tangga spiral dengan loot di anak tangga dan atap). Gatling tetap ada di Flame Tower Green Island.

## v10.89.5 — Terlempar terlihat semua orang + Ban bocor
- **Animasi terlempar** (salto di udara, mendarat, tergeletak, bangkit) kini ikut disiarkan lewat snapshot pemain/bot (`tn/tf/tq`), jadi pemain lain di sekitar ikut melihatnya. Tidak ada perubahan pada `server.js`.
- **Ban bocor** untuk Motor (2 ban) dan Jeep (4 ban). Peluru yang mengenai area roda membocorkan ban itu (1 tembakan). Dampak: kecepatan maks & akselerasi turun, hambatan naik, setir kurang responsif bila ban depan bocor, kendaraan menarik ke sisi ban bocor (Jeep), bergoyang (terutama Motor), bodi miring, roda gepeng, percikan api di velg, layar sedikit bergetar.
- **HUD ban** (kiri bawah, bisa digeser di editor layout): gambar ban hijau = normal, merah berkedip = bocor. Tampil untuk pengemudi maupun penumpang.
- Jaringan: pesan baru `vt` (id kendaraan + indeks ban) disiarkan ke semua pemain, dan status ban ikut di pesan `vs` (indeks ke-8 = bitmask ban bocor) sehingga pemain yang terlambat tetap melihat kondisi yang sama. Perahu tidak punya ban.

## v10.89.6 — Matchmaking otomatis (Online)
- Mode **Online** sekarang punya tombol **CARI MATCH**: pilih mode (Battle Royale / Clash 1v1–4v4), tim & map, lalu server otomatis mengumpulkan pemain tanpa perlu masuk room. Layar antrean menampilkan jumlah pemain dan estimasi waktu.
- Antrean dipisah per (mode, ukuran tim, map). Match mulai **langsung** bila penuh (Battle Royale 84 peserta; Clash 2 × ukuran tim), atau **setelah 10 detik** sejak pemain terlama menunggu: kekurangan pemain diganti **bot** (dijalankan host, sama seperti room biasa).
- Konstanta di `server.js`: `MM_WAIT` (10000 ms) dan `MM_BR_TOTAL` (84).
- Pesan baru: klien→server `mm` (mulai antre) / `mmc` (batal); server→klien `mmq` (n, cap, est, el). Saat match terbentuk server mengirim `joined` lalu `start` (kini membawa field `cl`).
- **ROOM TEMAN** (kode room) tetap ada untuk main dengan teman; **Mode LAN** tidak berubah.

## v10.89.7 — PLAY online langsung matchmaking
- Tombol **PLAY · ONLINE** di lobi kini langsung mencari match memakai mode (Battle Royale / Clash), ukuran tim, dan map yang dipilih di lobi, tanpa layar pengaturan lagi. **BATAL** kembali ke lobi.
- Perbaikan: pilihan tim matchmaking memakai id ganda `mmm` (bentrok dengan pemilih peta mini); kini `mmtm`.
- ROOM TEMAN dan LAN tidak berubah. Cache SW `mr3d-v10-89-7`.

## v10.90.0 — LAN tanpa server, WebRTC dihapus
- **HP = HOST (WebRTC) dihapus** beserta pustaka QR (qrcode, jsQR) dan layar kode undangan/balasan.
- **Mode LAN**: satu pemain menekan **JADI HOST** (APK: plugin `LanHost`; EXE/Linux: `window.MRHost`), menyalakan hotspot, lalu teman memasukkan IP yang tampil dan menekan **GABUNG**. Kode room tidak perlu (otomatis `LAN`). Host berhenti saat pembuat keluar room.
- Relay LAN: `lan/lan-relay.js` (Node, untuk EXE/Linux atau `node lan/lan-relay.js` di PC) dan `android-plugin/LanRelay.java` (Java murni, untuk APK).
- Skema `app://` di Electron tidak lagi "secure" agar boleh tersambung ke `ws://IP-LAN`.

## v10.91.0 — TEMAN (add friend, gabung & undang)
- Tombol **TEMAN** di lobi (di sebelah LAN): ID kamu, tambah teman lewat ID, terima/tolak permintaan, daftar teman dengan status (di lobi / di room / sedang main / mencari match / offline).
- **GABUNG** langsung ke room teman, **UNDANG** teman ke room kamu (tombol UNDANG TEMAN juga ada di dalam room), undangan muncul sebagai notifikasi + badge di tombol TEMAN.
- **BUAT ROOM** / kode room dipindah ke layar TEMAN, terpisah dari PLAY. PLAY tetap langsung matchmaking.
- Server: `friends.js`, endpoint `/api/friends`, `friend/add|accept|reject|remove|invite|decline`. Maks 50 teman.


## v10.93
- Pengaturan Akun: mengetuk foto di pojok kanan atas lobi (juga foto di layar TEMAN) kini membuka panel akun: foto, nama, ID, login email / Google, keluar akun, salin / pulihkan kode akun. Blok AKUN di layar SKIN dipindah ke sini.
- Unggah foto profil sendiri: pilih gambar, geser & zoom di pemotong bulat, tersimpan di server dan tampil ke teman. Bisa kembali ke logo bawaan kapan saja.
- Server: `profile/photo`, `GET /avatar/<ID>/<versi>.jpg`, perintah admin `avatar-reset <ID>`; URL rusak tidak lagi bisa menjatuhkan server.

## v10.94
- Suara kendaraan realistis (Jeep, Motor, Perahu). Sebelumnya hanya kendaraan yang kamu kemudikan yang bersuara, dan hanya satu nada sawtooth. Sekarang setiap kendaraan yang menyala bersuara, termasuk milik bot & pemain lain (maks 4 terdekat).
- Mesin: putaran (rpm) mengikuti kecepatan dengan persneling otomatis (Jeep 5 gigi, Motor 4 gigi, Perahu tanpa gigi), irama pembakaran sesuai mesin (Jeep 4 silinder, Motor 1 silinder, Perahu 2-tak), letupan knalpot, getaran saat idle, mesin menggerung saat gas dari diam, rem mesin saat gas dilepas, jeda saat pindah gigi, suara starter saat dinyalakan, mesin mati saat ditinggal, tersendat saat bensin habis, kasar saat rusak berat.
- Ban & lingkungan: desau ban, decit saat belok tajam / rem mendadak, ban bocor berdetak sesuai putaran roda, angin (di kursi sendiri), air & percikan (perahu / kendaraan masuk air), pintu Jeep, bangkai kendaraan yang terbakar berderak.
- Posisi: volume turun menurut jarak, panning kiri-kanan, efek Doppler saat melintas, teredam bila terhalang dinding. Mengikuti slider volume "Tembakan & ledakan" (bus sfx).
- Suara tembakan: makin jauh makin samar (redaman jarak lebih curam dan lebih teredam), dan senjata ber-peredam kini 5× lebih kecil dari tanpa peredam (jarak dengar juga lebih pendek).

## v10.113 — Kendaraan realistis, kontrol kendaraan terpisah, mode penonton TV jadul
- **Kendaraan tidak lagi "menempel" di tanah**: Jeep & Motor punya suspensi (bodi naik-turun, getaran jalan sesuai kecepatan), bodi condong saat gas/rem (squat/dive) dan belok (roll), roda mengikuti tinggi tanah masing-masing. Gravitasi: bisa melayang di tepi jembatan / puncak bukit, mendarat dengan hentakan, debu, dan bodi rusak bila mendarat terlalu keras (>13 m/dtk). Di udara gas & setir sangat berkurang. Asap ban saat rem keras / belok tajam.
- **Kontrol kendaraan terpisah** dari layout biasa: sopir = kiri, kanan, gas, rem/mundur, turun, bensin (perahu); penumpang = tembak, reload, turun. HUD kendaraan sendiri (km/j, bensin, bodi). Posisinya diatur di Pengaturan > Layout > **ATUR TOMBOL KENDARAAN** (tab SOPIR / PENUMPANG), disimpan terpisah (`cfg.vpos`) dan ikut kode CoC. Joystick tidak dipakai lagi untuk kendaraan.
- **Mode penonton** saat mati: layar first person pemain yang ditonton + efek TV jadul (scanline, tepi tabung, noise, bar bergulir), tulisan **REC •** + timecode di kiri atas, tombol SEBELUMNYA / SELANJUTNYA (PC: A/D, panah), KELUAR. HUD biasa disembunyikan.
  - Masih ada rekan setim hidup: hanya rekan setim yang bisa ditonton.
  - Tim sudah habis: semua pemain hidup bisa ditonton; pertandingan berakhir otomatis saat tinggal satu tim.
- Catatan teknis: `SPEC`, `VIN`, `vehUi()`, `specUi()`, `vehLand()`; culling pemain/loot mengikuti pemain yang ditonton.

## v10.114 — Kode CC/CoC ringkas, ukuran & transparansi per tombol, perbaikan Ultra
- **Kode CC & CoC jauh lebih pendek** (format biner, `CC2.` / `CoC2.`): contoh kode CC dari ±500 menjadi ±50 karakter. Kode lama (`CC1.` / `CoC1.`) tetap bisa dipakai.
- **Ukuran & transparansi per tombol**: di ATUR POSISI TOMBOL dan ATUR TOMBOL KENDARAAN, ketuk sebuah tombol lalu atur slider Ukuran (50–200%) dan Transparan (10–100%) khusus tombol itu; ada RESET TOMBOL. Disimpan di `cfg.zs` / `cfg.op` dan ikut dibagikan lewat kode CoC.
- **Ultra**: (1) post-process tidak lagi mati permanen setelah satu error, dibangun ulang dan dicoba lagi; (2) penanganan WebGL context lost/restored (tekstur, cahaya, air kembali); (3) jumlah sampel MSAA dibatasi sesuai GPU; (4) air, awan & tekstur disinkronkan ulang tiap peta dibangun.

## v10.115 — Aturan tampilan di peta
- **Kendaraan** hanya tampil di peta (peta mini & peta besar) dalam radius **100 m** dari pemain, dengan ikon sendiri (Jeep, Motor, Perahu); ring oranye bila ada pengemudi.
- **Air drop** tampil dalam radius **300 m** dengan ikon parasut + peti.
- **Penembak** (non-sekutu) dalam radius **200 m** yang baru menembak (±3 dtk) tampil sebagai **panah hitam**; tembakan **ber-peredam tidak muncul**.

## v10.116 — UAV baru
- **Drone realistis**: bodi, kamera gimbal, 4 lengan + motor, baling-baling berputar dengan disk blur, kaki pendarat, lampu navigasi (hijau/merah) dan strobo putih berkedip. Menghadap arah terbang, sedikit condong ke depan, melayang bergoyang halus.
- **Muncul acak di mana saja di dalam peta** (tidak lagi selalu masuk dari pinggir): turun dari ketinggian saat muncul, terbang 700–1400 m ke arah acak, hilang bila keluar peta.
- **Logo UAV di peta**: ikon quadcopter (4 rotor) menghadap arah terbang, menggantikan belah ketupat.

## v10.117 — Indikator tembakan
- **Indikator suara tembakan**: bila ada musuh menembak dalam radius **75 m**, muncul indikator di layar seperti indikator damage, berwarna **jingga** dengan ikon **peluru** di ujungnya (lingkaran sedikit lebih dalam supaya tidak menumpuk). Tembakan ber-peredam dan rekan setim tidak memicunya.
- **Indikator damage** kini **merah terang**.

## v10.118 — Lari otomatis & stamina 5×
- **Lari otomatis**: tarik analog sampai ujung ke atas → karakter lari dan **terkunci di mode lari**; analog boleh dilepas dan karakter tetap lari maju (lencana LARI OTOMATIS muncul di atas analog). Menyentuh analog lagi membatalkan kunci (mode lari kembali seperti sebelum dikunci). Batal juga otomatis saat naik kendaraan, knock, atau mati. Tombol lari tidak bisa dimatikan selama terkunci.
- **Stamina 5× lebih banyak**: pengurasan saat lari 5× lebih lambat (pemain & bot).

## v10.119
- Stamina tetap terisi saat berada di dalam kendaraan (kecepatan isi sama seperti saat diam, 22/dtk); status "capek" (lock) ikut pulih.

## v10.120
- Lari otomatis: slider **Jarak tarik analog untuk lari otomatis** (50–100%, bawaan 95%) di Pengaturan → Kontrol. Makin kecil, makin sedikit analog perlu ditarik ke atas.
- Lari otomatis **mati otomatis saat membidik / scope** dan tidak bisa aktif selama membidik.

## v10.121
- Lari otomatis: tulisan "LARI OTOMATIS" dihapus; saat terkunci, knob analog di ujung atas berubah kuning dan memakai **logo yang sama dengan tombol lari**.

## v10.122 — Titik lari otomatis bisa digeser
- Slider jarak lari otomatis (maks 100%) **dihapus**. Sebagai gantinya, di **ATUR POSISI TOMBOL** muncul lingkaran putus-putus berlogo lari yang terhubung ke analog lewat garis; geser ke mana saja (hingga 320 px dari pusat analog). Di dalam game lingkaran itu **tidak terlihat**, tetapi lokasinya tetap menjadi **jarak yang harus dicapai jari** dari titik sentuh analog untuk mengaktifkan lari otomatis. RESET mengembalikan ke bawaan.

## v10.123 — Perbaikan menu edit layout, slot terpisah
- **Bug**: menu **ATUR POSISI TOMBOL** dan **ATUR TOMBOL KENDARAAN** tidak bisa dibuka sejak v10.122. Penyebab: elemen titik lari otomatis memakai id `arm` yang sama dengan HUD vest/helm, sehingga `arEd()` error sebelum mode edit aktif. Id diganti menjadi `arDot` / `arLine`.
- **Slot terpisah di edit layout**: HUD slot dipecah menjadi tiga elemen yang bisa digeser sendiri-sendiri: **senjata + tangan** (`#slots`), **medkit** (`#slmk`), dan **throwable** (`#slth`). Posisi bawaan tetap berdampingan seperti sebelumnya; RESET mengembalikannya.
- Kode **CoC** ikut membawa posisi slot baru; kode CoC lama tetap bisa dipakai.

## v10.124 — Lari 2×, stamina /2, animasi & suara jalan vs lari
- **Stamina**: pengurasan saat lari dibagi 2 (pemain 1,0 → 0,5/dtk, bot 0,88 → 0,44/dtk). Kecepatan isi ulang tidak berubah.
- **Lari ±2× lebih cepat**: pemain 8,5 → 17 m/dtk (tangan kosong tetap ×1,25), bot 8 → 16 m/dtk. Jalan biasa tetap 5 m/dtk. Gerak dipecah menjadi langkah kecil (≤0,4 m) supaya tidak menembus dinding/benda saat FPS rendah.
- **Animasi jalan ≠ lari**: ambang lari diubah 6,2 → 10 m/dtk (sebelumnya jalan tangan kosong ikut terhitung lari). Lari: badan lebih condong, lutut & tumit terangkat tinggi, ayunan kaki lebih lebar, bantingan pinggul lebih besar, lengan mengayun kuat; jumlah langkah per detik disesuaikan dengan kecepatan baru (jalan ±2,7 langkah/dtk, lari ±4,3 langkah/dtk). Jalan: lebih santai & kecil ayunannya.
- **Suara langkah**: jalan = pelan, lembut, jeda tumit→ujung kaki lebih panjang, terdengar lebih dekat; lari = keras, benturan tumit lebih berat, jeda lebih pendek, ada gesekan perlengkapan dan terdengar lebih jauh.

## v10.125 — Animasi pukulan
- Tangan kosong + tombol tembak: karakter kini **memukul** dengan animasi (sebelumnya hanya hentakan kecil). Tangan **kanan dan kiri bergantian**: bahu ditarik, lengan menghantam lurus ke depan, lalu kembali; tangan satunya menjaga di depan dada; badan memutar searah pukulan, condong ke depan, dan pinggul turun sedikit.
- Ditambah **suara ayunan** tiap pukulan. Damage pukulan (22) dan jeda (0,45 dtk) tidak berubah.
- **Online**: pukulan pemain/bot dikirim lewat pesan `pn` sehingga animasi dan suaranya terlihat/terdengar pemain lain.

## v10.126 — Warna bangunan kolosal di peta
- **Peta (minimap & peta besar)**: bangunan kolosal sebelumnya diberi lapisan **kuning** khusus; lapisan itu dihapus sehingga warnanya **sama seperti bangunan biasa**.
- Tampilan 3D bangunan kolosal tidak berubah.

## v10.113
- **Ikon aplikasi**: gambar wajah bulat (latar kuning) dipakai sebagai ikon APK (adaptive + legacy + round, semua kepadatan), ikon EXE/Linux (`build/icon.png`) dan ikon PWA. Dipasang otomatis oleh `scripts/patch-android.js` saat build GitHub Actions (sumber: `client/build/android-res/`).
- **Splash screen**: latar oranye + logo. Native Android (Android 11 ke bawah & Android 12+) dan splash di dalam game (APK/EXE/Linux/web) yang memudar setelah ±1,8 dtk.
- **Suara lebih realistis**: Bazooka (letusan + backblast + motor roket menaik), Grenade Launcher ("thoomp" tabung berongga + klak mekanisme), Flamethrower (pemantik + whump penyalaan + raungan api kontinu & retakan), Gatling Flame Tower (dentuman laras besar + semburan api).

## v10.114 — lebih mulus di HP
- **Default HP** (sekali per perangkat, bisa diubah di Pengaturan > Grafis): Resolusi otomatis HIDUP, batas FPS "Otomatis" menjadi 60 (layar 90/120 Hz panas & tersendat), HP lemah (<=4 inti / <=3 GB RAM, instal baru) mulai di preset "Rendah".
- **Fase pesawat/terjun**: jarak gambar di ketinggian dipangkas di preset Rendah/Sedang/Kentang (batas bawah 1,3x ketinggian agar tanah di bawah tetap terlihat). Sebelumnya hampir seluruh peta digambar tiap frame.
- **Resolusi otomatis lebih tanggap**: turun cepat saat sangat berat, batas bawah 40%.
- Renderer tanpa buffer stencil (tak dipakai) + minta GPU performa tinggi.

## v10.127
- **Scope realistis**: animasi buka/tutup (zoom iris + fokus, keluar cepat, bunyi klik/geser), lensa dengan kilau kaca, lapisan anti-silau, cincin housing berkunci-knurl, label pembesaran, dan parallax rumah lensa saat kamera berputar (reticle tetap di tengah layar, bidikan tidak berubah).
- **Reticle berbeda**: 2x cincin, 4x chevron, **6x Mil-Dot duplex**, **8x BDC (tangga jatuh peluru + titik angin)**, 16x halus. **IR 6x** = cincin bidik putus-putus, **IR 8x** = braket sudut; IR 8x garis scan lebih rapat, kontras lebih tinggi; derau IR bergerak.
- **Lari** 17 -> 15,5 (bot 16 -> 14,6). **Stamina**: habis 1,5x lebih cepat (0,5 -> 0,75/dtk; bot 0,44 -> 0,66), isi ulang 2x lebih lambat (jalan 10 -> 5, diam 22 -> 11 per dtk; di kendaraan 22 -> 11).
- Dokumen Firebase Auth di `server/AUTH.md`.

## v10.141 — Medkit di kendaraan, tombol dipisah, log info HUD, feed kill berikon, pohon lebat
- **Medkit di kendaraan**: tombol medkit baru (`vb_m`, bisa digeser di ATUR TOMBOL KENDARAAN) di HUD pengemudi & penumpang, dengan jumlah item dan kedip merah saat HP kritis. Mengetuk slot medkit di bar bawah saat di kendaraan langsung memakai obat (tanpa mode "pegang"). Tombol H (PC) juga berfungsi.
- **Tombol dipisah** (jalan kaki): **AMBIL** = ikon tangan (hanya barang / hidupkan rekan), **NAIK KENDARAAN** = ikon pintu mobil (`bv`, baru, bisa digeser), **ISI BENSIN** = ikon jerigen (`bfu`). Di PC tombol E tetap ambil barang → naik kendaraan.
- **Turun kendaraan = tombol LOMPAT**: tombol TURUN diganti ikon lompat (`vb_x`, posisi sama); Spasi/F di PC juga turun. Turun saat melaju tetap kena damage/terlempar seperti sebelumnya. Tombol BENSIN perahu memakai ikon jerigen.
- **Log info HUD**: semua pesan singkat (`note`) kini tampil sebagai log kecil di sisi kiri layar (maks. 4 baris, hilang sendiri), bukan teks besar di tengah. Peringatan otomatis: **Zona Danger** (di dalam & mendekat), **di air tidak bisa menembak**, **di luar zona aman**.
- **Info kill** dipertahankan & diperbarui: `<nama> <ikon senjata> <nama>` (ikon senjata dari senjata yang dipakai membunuh; granat/ranjau/claymore/molotov/bazooka/tabrakan juga punya ikon; ada label HS untuk headshot dan KNOCK). Di mode online ikon ikut dikirim ke pemain lain.
- **Pohon (Sedang/Tinggi/Ultra)**: kartu daun ~4–6× lebih banyak dan lebih besar + kartu isian di dalam tajuk, tekstur daun/jarum lebih rapat, alpha-test diturunkan (daun tidak menipis di kejauhan), dahan lebih tebal, tajuk bulat lebih lebar, pinus lebih berlapis dan kini mengisi tinggi penuh, batang lebih gemuk.
- **Catatan**: kotak batang pohon (tabrakan) melebar 0,56 → 0,8 m untuk semua grafis (Rendah/Kentang tetap pakai bentuk lama, hanya batang kotaknya ikut lebih lebar).
