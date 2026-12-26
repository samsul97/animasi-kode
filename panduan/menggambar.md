# Menggambar

Ukuran layar 1080 x 1920. Satu video terdiri dari `baris` (naskah) dan `adegan` (gambar).

```js
const { teks, grup, pop, kata } = Mesin

const baris = [
  { adegan: 0, teks: 'Bawang cepat bertunas?' },
  { adegan: 1, teks: 'Simpan di tempat kering.', jeda: 0.5 },
]

const adegan = [
  (t, A) => '<rect width="1080" height="1920" fill="#fff3d6"/>'
    + grup(teks(0, 0, 'Bertunas?', { ukuran: 140 }), { x: 540, y: 500, skala: pop(t, kata(A.baris[0], 'bertunas')) }),
  (t, A) => '<rect width="1080" height="1920" fill="#e4f3dc"/>',
]

Mesin.mulai({ baris, adegan })
```

Setiap adegan menerima `t` (detik sejak video mulai) dan `A` (`mulai`, `selesai`, dan `baris` milik adegan itu), lalu mengembalikan tulisan SVG. Subtitle dipasang otomatis.

## Isi satu baris

| Nama | Arti |
|---|---|
| `adegan` | nomor adegan, mulai dari 0, berurutan |
| `teks` | kalimat yang diucapkan. Tulis angka sebagai kata supaya dibaca dengan benar |
| `tokoh` | siapa yang bicara. Boleh kosong untuk narator |
| `jeda` | diam tambahan setelah kalimat, dalam detik |

## Alat gerak

| Fungsi | Hasil |
|---|---|
| `kata(baris, 'dua')` | detik saat kata itu diucapkan. Angka ketiga memilih kemunculan berikutnya |
| `pop(t, a)` | 0 ke 1 mulai detik `a`, sedikit memantul. Untuk `skala` |
| `masuk(t, a, d)` | 0 ke 1 dengan halus selama `d` detik |
| `rentang(t, a, b)` | tampil dari `a` sampai `b` |
| `lerp(x1, x2, k)` | berpindah dari `x1` ke `x2` |
| `goyang(t, besar, cepat)` | gerakan kecil supaya benda tidak kaku |
| `mulut(t, 'nama')` | bentuk mulut saat ini: `tutup`, `katup`, `kecil`, `a`, `e`, `o` |

## Alat gambar

| Fungsi | Hasil |
|---|---|
| `teks(x, y, isi, { ukuran, warna, tepi, font, rata })` | tulisan. `font` bisa `Judul` atau `Teks` |
| `grup(isi, { x, y, skala, putar, tampil })` | memindahkan dan mengubah ukuran sekumpulan gambar |
| `bungkus(teks, maks)` | memecah kalimat panjang menjadi beberapa baris |
| `bulat(t, { warna, tokoh, x, y, skala })` | tokoh sederhana yang mulutnya mengikuti ucapan |

## Tokoh sendiri

Gambar badannya di sekitar titik 0,0 supaya mudah dipindah, lalu pilih bentuk mulut dari `mulut(t, 'nama')`. Fungsi `bulat` di `mesin/mesin.js` bisa dijadikan titik awal.

## Kalau render menolak

| Temuan | Perbaikan |
|---|---|
| T1 keluar layar | kecilkan tulisan atau pecah dengan `bungkus` |
| T2 keluar wadah | lebarkan kotaknya |
| T3 terlalu sebentar | munculkan lebih awal atau hapus |
| T4 bertumpuk | sembunyikan yang lama sebelum yang baru muncul |
| T5 subtitle terpotong | tambah `jeda` di kalimat terakhir |
| T7 tertutup | gambar tulisannya paling akhir |
| T8 kontras rendah | gelapkan tulisan atau beri `tepi` |
