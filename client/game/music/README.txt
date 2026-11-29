MUSIK LOBI
==========
Menambah lagu lobi baru (tanpa mengubah kode game):
 1. Taruh file lagu (.mp3 / .ogg / .m4a / .wav) di folder  music/lobby/
    (nama file: huruf, angka, titik, minus, underscore saja — tanpa spasi).
 2. Tambahkan satu baris di  music/lobby/tracks.json , contoh:
      [
        { "name": "Just Launched", "file": "just_launched.mp3" },
        { "name": "Lagu Baru",     "file": "lagu_baru.mp3" }
      ]
 3. Muat ulang game. Di lobi, tombol ♫ membuka daftar lagu — pilih manual; lagu terpilih diputar
    terus (berulang) dan diingat. Tombol 🎵 = hidup/mati. Volume: Pengaturan -> AUDIO -> "Musik lobi".
Opsional per lagu: "vol": 0.8 (pengali volume 0-1) untuk menyamakan kerasnya lagu.
