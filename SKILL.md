---
name: animasi-kode
description: Membuat video animasi pendek tegak (Reels, TikTok, Shorts) dari kode, lengkap dengan subtitle dan suara opsional. Pakai saat pengguna minta video animasi, video penjelasan, video edukasi, atau video produk berbasis gambar, bukan rekaman kamera.
---

# Animasi kode

Setiap gambar dihitung dari waktu `t`, lalu direkam menjadi MP4. Folder skill ini disebut `SKILL` di bawah; jalankan semua perintah npm dari sana.

## Alur

1. **Tanya seperlunya.** Yang wajib diketahui: topik, penonton, dan satu hal yang harus diingat penonton. Untuk produk: nama dan ukuran atau fakta resminya. Jangan mengarang angka, khasiat, harga, atau ulasan.
2. **Tulis naskah dan minta persetujuan** sebelum menggambar. 4 sampai 8 kalimat, 15 sampai 40 detik, kalimat pertama langsung ke masalahnya. Tunjukkan sebagai tabel: kalimat, dan apa yang terlihat.
3. **Siapkan sekali.** Bila `node_modules` belum ada: `npm install`, lalu `npm run siapkan`.
4. **Salin contoh terdekat.** `contoh/edukasi` untuk tokoh yang bicara, `contoh/produk` untuk ukuran dan langkah. Simpan sebagai `SKILL/video/<nama>/` supaya `../../mesin/` tetap benar.
5. **Gambar** dengan aturan di [panduan/menggambar.md](panduan/menggambar.md). Buat bentuk dan warna baru sesuai produknya, jangan memakai ulang tokoh contoh.
6. **Lihat hasilnya.** `npm run gambar -- video/<nama>` lalu buka semua gambarnya. Tambah detik lain di sekitar perpindahan adegan. Perbaiki yang janggal.
7. **Rekam.** `npm run render -- video/<nama>`. Kalau ditolak, perbaiki gambarnya. Jangan menandai `data-qa-*` hanya supaya lolos.
8. **Serahkan** lokasi MP4, panjangnya, dan sebutkan bila belum bersuara.

## Suara

Hanya bila pengguna memintanya, karena berbayar. Jalankan `npm run suara -- video/<nama>` untuk melihat jumlah hurufnya, sebutkan ke pengguna, dan tambahkan `--buat` setelah disetujui. Sesudah itu periksa gambar lagi karena waktunya berubah. Lihat [panduan/suara.md](panduan/suara.md). Jangan menampilkan atau menyimpan kunci API selain di `.env`.

## Aturan yang menjaga hasil tetap benar

- Layar hanya bergantung pada `t`. Jangan memakai `Math.random()`, `Date`, `setTimeout`, transisi CSS, atau menyimpan keadaan antar gambar.
- Kaitkan kemunculan ke ucapan dengan `kata(baris, 'kata')`, bukan angka detik, supaya tetap pas setelah ada suara.
- Tulisan penting di antara y 200 dan 1500. Bagian bawah dipakai subtitle dan tombol aplikasi.
- Tokoh, logo, atau gaya milik pihak lain tidak ditiru.
