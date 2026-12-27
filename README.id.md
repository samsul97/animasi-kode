# animate-with-code

Tulis naskah, gambar adegannya sebagai kode, jadilah video MP4 tegak. Tidak perlu aplikasi edit video, dan tidak ada biaya per video.

![Dua contoh video: menghitung jeruk, dan mengecek apakah meja muat di kamar](docs/media/examples.gif)

Cocok untuk video penjelasan pendek: materi belajar, cara pakai, perbandingan ukuran, atau tips.
[Read in English](README.md).

## Lewat Claude Code

Buka folder ini di [Claude Code](https://claude.com/claude-code), lalu tulis permintaan biasa:

> Buatkan video 20 detik tentang cara menyimpan bawang supaya awet. Warnanya hangat, tokohnya bawang.

Claude menulis naskah untuk Anda setujui, menggambar, memeriksa, lalu merekam. Supaya bisa dipakai dari folder mana pun, simpan repo ini di `~/.claude/skills/animate-with-code`.

## Cara manual

Butuh [Node.js](https://nodejs.org) 22.12 atau lebih baru.

```bash
npm install
npm run setup               # mengunduh browser untuk merekam, cukup sekali
npm run render -- counting  # hasilnya di output/counting.mp4
```

Membuat video sendiri:

```bash
npm run new -- video-saya
npm run preview -- video-saya  # langsung berubah setiap kali disimpan
npm run render -- video-saya
```

Naskahnya boleh bahasa Indonesia. Gerak bibir dan perkiraan waktunya mengikuti huruf yang diucapkan.

## Suara

Tanpa suara pun videonya jadi, lengkap dengan subtitle. Untuk suara otomatis, hubungkan akun ElevenLabs Anda sendiri. Jumlah huruf yang ditagih ditampilkan dulu sebelum suaranya dibuat. Langkahnya ada di [docs/voice.md](docs/voice.md).

Daftar perintah dan penjelasan lengkap ada di [README bahasa Inggris](README.md).

## Lisensi

Kode memakai [MIT](LICENSE): bebas dipakai dan diubah, termasuk untuk usaha, asal pemberitahuan hak ciptanya tetap disertakan.

Dibuat oleh [Samsul Hadi](https://samsulhadiss.com).
