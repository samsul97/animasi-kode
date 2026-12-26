# Suara otomatis

Memakai akun ElevenLabs Anda sendiri dan ditagih per huruf.

1. Salin `.env.example` menjadi `.env`, lalu isi `ELEVENLABS_API_KEY`. File `.env` tidak ikut tersimpan di git.
2. Pilih suara di ElevenLabs, salin Voice ID-nya ke `suara.json` di folder video. Satu isi untuk setiap tokoh; kalimat tanpa `tokoh` memakai `narator`.

   ```json
   { "narator": "voice_id_pilihan_anda" }
   ```

3. Lihat jumlah huruf yang akan ditagih: `npm run suara -- contoh/edukasi`
4. Buat suaranya: `npm run suara -- contoh/edukasi --buat`
5. Rekam ulang: `npm run render -- contoh/edukasi`

Waktu gambar dan subtitle otomatis mengikuti suara. Kalimat yang tidak berubah tidak dibuat ulang, jadi tidak ditagih lagi. Setiap kali naskah berubah, ulangi langkah 4.

Pakai hanya suara yang boleh Anda gunakan. Meniru suara orang lain perlu izin orangnya.

## Memakai rekaman sendiri

Simpan rekaman utuh sebagai `suara/dialog.wav` di folder video. Mesin memasangnya apa adanya mulai detik 0, tetapi waktu gambar tetap memakai perkiraan, jadi cocokkan rekaman dengan subtitle atau atur `jeda`.
