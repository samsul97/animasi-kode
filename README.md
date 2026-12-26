# animasi-kode

Naskah masuk, video MP4 tegak keluar. Semua gambar dibuat dari kode, jadi tidak perlu aplikasi edit video dan tidak ada biaya per video. Bahasa naskahnya Indonesia.

Cocok untuk video penjelasan pendek: materi belajar, cara pakai produk, perbandingan ukuran, atau tips.

## Cara paling mudah: lewat Claude Code

Buka folder ini di Claude Code, lalu tulis permintaan biasa, misalnya:

> Buatkan video 20 detik tentang cara menyimpan bawang supaya awet. Gayanya hangat, tokohnya bawang.

Claude membaca [SKILL.md](SKILL.md), menulis naskah untuk Anda setujui, menggambar, memeriksa, lalu merekam.

Supaya bisa dipanggil dari folder mana pun, simpan repo ini di `~/.claude/skills/animasi-kode`.

## Cara manual

Butuh [Node.js](https://nodejs.org) 20.12 atau lebih baru.

```bash
npm install
npm run siapkan                      # mengunduh browser untuk merekam, cukup sekali
npm run render -- contoh/edukasi     # hasilnya di hasil/edukasi.mp4
```

Untuk membuat video sendiri, salin salah satu contoh dan ubah isinya:

```bash
cp -r contoh/produk video-saya
```

Buka `video-saya/index.html` di browser. Videonya langsung berputar dan waktunya bisa digeser. Kalau sudah pas, rekam dengan `npm run render -- video-saya`. Salin foldernya di dalam repo ini; kalau letaknya lebih dalam atau lebih luar, sesuaikan `../../mesin/` di bagian atas file.

## Dua contoh

| Folder | Isi | Mulai dari sini kalau |
|---|---|---|
| `contoh/edukasi` | Tokoh menghitung jeruk, angka muncul tepat saat disebut | ada tokoh yang berbicara |
| `contoh/produk` | Denah kamar dengan ukuran meja | ada ukuran, langkah, atau perbandingan |

## Perintah

| Perintah | Hasil |
|---|---|
| `npm run gambar -- <folder> 1,4,8` | gambar diam pada detik 1, 4, dan 8 |
| `npm run cek -- <folder>` | pemeriksaan tanpa merekam |
| `npm run render -- <folder>` | pemeriksaan, lalu MP4 1080 x 1920, 30 fps |
| `npm run suara -- <folder>` | hitungan huruf untuk suara otomatis, belum membuat apa-apa |
| `npm run suara -- <folder> --buat` | membuat suara lewat akun ElevenLabs Anda |

Render menolak merekam kalau ada tulisan yang keluar layar, bertumpuk, tertutup, terlalu sebentar, atau sulit dibaca.

## Suara

Tanpa suara pun videonya jadi, dengan subtitle dan waktu yang diperkirakan dari jumlah suku kata. Untuk suara otomatis, ikuti [panduan/suara.md](panduan/suara.md). Bagian ini berbayar ke ElevenLabs.

## Yang tidak dibuat alat ini

- Tidak mengunggah atau menjadwalkan video.
- Tidak menyertakan musik dan efek suara.
- Tidak cocok untuk rekaman orang sungguhan atau gambar bergaya film.

## Lisensi

Kode: [MIT](LICENSE). Font Baloo 2 dan Plus Jakarta Sans memakai SIL Open Font License, teksnya ada di `mesin/font`.

Dibuat oleh [Samsul Hadi](https://samsulhadiss.com).
