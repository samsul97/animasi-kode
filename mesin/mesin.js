// Mesin animasi-kode. Satu aturan: layar pada detik t selalu dihitung dari t saja.
// Halaman video memanggil Mesin.mulai({ baris, adegan }) dan mesin mengurus waktu, subtitle, pratinjau, dan rekaman.
(function () {
  const M = {}
  const W = 1080
  const H = 1920

  // ---- waktu dan gerak
  M.lerp = (a, b, k) => a + (b - a) * k
  M.jepit = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
  M.halus = (x) => ((x = M.jepit(x)), x * x * (3 - 2 * x))
  /** 0 ke 1 mulai detik a selama d detik. */
  M.masuk = (t, a, d = 0.3) => M.halus((t - a) / d)
  /** Tampil dari detik a sampai b, dengan masuk dan keluar yang halus. */
  M.rentang = (t, a, b, d = 0.3) => M.masuk(t, a, d) * (1 - M.masuk(t, b - d, d))
  /** Muncul memantul: 0, sedikit lewat 1, lalu 1. */
  M.pop = (t, a, d = 0.4) => {
    const x = (t - a) / d
    if (x <= 0) return 0
    if (x >= 1) return 1
    return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2
  }
  /** Goyangan kecil yang tenang; geser membedakan benda satu dengan lainnya. */
  M.goyang = (t, besar = 6, cepat = 2, geser = 0) => Math.sin(t * cepat + geser) * besar

  // ---- naskah
  const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  const suku = (teks) => (teks.toLowerCase().match(/[aiueo]+/g) || []).length + (teks.match(/\d/g) || []).length * 1.5

  /** Perkiraan waktu dari jumlah suku kata, dipakai sebelum ada suara. */
  function perkirakan(baris) {
    let t = 0.6
    baris.forEach((b, i) => {
      if (i && b.adegan !== baris[i - 1].adegan) t += 0.5
      b.mulai = t
      b.selesai = t + Math.max(1, suku(b.teks) / 4.2)
      t = b.selesai + 0.3 + (b.jeda || 0)
    })
  }

  /** Detik saat sebuah kata mulai diucapkan. ke = kemunculan keberapa (mulai 0). */
  M.kata = (b, kata, ke = 0) => {
    const cari = norm(kata)
    if (b.kata) {
      const w = b.kata.filter((x) => norm(x.w) === cari)[ke]
      if (w) return w.a
    }
    let huruf = 0
    let n = 0
    for (const w of b.teks.split(' ')) {
      if (norm(w) === cari && n++ === ke) return b.mulai + ((b.selesai - b.mulai) * huruf) / b.teks.length
      huruf += w.length + 1
    }
    throw new Error(`Kata "${kata}" tidak ada di baris: ${b.teks}`)
  }

  /** Bentuk mulut tokoh: tutup, katup (m/b/p), kecil, a, e, o. */
  M.mulut = (t, tokoh) => {
    const b = M.baris.find((x) => t >= x.mulai && t <= x.selesai && (!tokoh || x.tokoh === tokoh))
    if (!b) return 'tutup'
    let c = ' '
    if (b.huruf) c = (b.huruf.find((x) => t >= x[1] && t <= x[2]) || [' '])[0]
    else c = b.teks[Math.floor(((t - b.mulai) / (b.selesai - b.mulai)) * b.teks.length)] || ' '
    c = c.toLowerCase()
    if ('mbp'.includes(c)) return 'katup'
    if (c === 'a') return 'a'
    if ('ou'.includes(c)) return 'o'
    if ('ie'.includes(c)) return 'e'
    return /[a-z]/.test(c) ? 'kecil' : 'tutup'
  }

  // ---- gambar siap pakai
  M.teks = (x, y, isi, { ukuran = 80, warna = '#20203a', font = 'Judul', rata = 'middle', tepi = '' } = {}) =>
    `<text x="${x}" y="${y}" text-anchor="${rata}" font-family="${font}" font-size="${ukuran}" fill="${warna}"${
      tepi ? ` stroke="${tepi}" stroke-width="${ukuran * 0.16}" stroke-linejoin="round" style="paint-order:stroke"` : ''
    }>${String(isi).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`

  /** Bungkus gambar dengan posisi, ukuran, putaran, dan tembus pandang. */
  M.grup = (isi, { x = 0, y = 0, skala = 1, putar = 0, tampil = 1 } = {}) =>
    tampil <= 0 || skala === 0
      ? ''
      : `<g transform="translate(${x} ${y}) rotate(${putar}) scale(${skala})" opacity="${M.jepit(tampil)}">${isi}</g>`

  M.bungkus = (teks, maks = 26) => {
    const hasil = []
    let baris = ''
    for (const w of teks.split(' ')) {
      if (baris && `${baris} ${w}`.length > maks) {
        hasil.push(baris)
        baris = w
      } else baris = baris ? `${baris} ${w}` : w
    }
    return [...hasil, baris]
  }

  /** Tokoh dasar yang boleh dipakai siapa saja: bulat, bermata besar, mulutnya mengikuti ucapan. */
  M.bulat = (t, { warna = '#ff8a5c', tokoh, x = W / 2, y = 1180, skala = 1, geser = 0, lihat = 0 } = {}) => {
    const bicara = M.mulut(t, tokoh)
    const ayun = M.goyang(t, bicara === 'tutup' ? 4 : 16, 5, geser)
    const buka = { tutup: 6, katup: 5, kecil: 16, e: 22, o: 34, a: 46 }[bicara]
    const lebar = { tutup: 54, katup: 44, kecil: 44, e: 62, o: 38, a: 56 }[bicara]
    const kedip = (t + geser) % 3.4 < 0.12 ? 0.1 : 1
    const napas = M.goyang(t, 0.015, 3, geser)
    const mata = (dx) =>
      `<g transform="translate(${dx} -50) scale(1 ${kedip})"><circle r="38" fill="#fff"/><circle cx="${lihat * 12}" cy="4" r="19" fill="#20203a"/></g>`
    const mulut =
      bicara === 'tutup'
        ? '<path d="M-38 38 Q0 78 38 38" fill="none" stroke="#5b1f2b" stroke-width="11" stroke-linecap="round"/>'
        : `<ellipse cy="52" rx="${lebar / 2}" ry="${buka / 2}" fill="#5b1f2b"/>`
    const tangan = (arah) =>
      `<path d="M${arah * 165} 60 Q${arah * 235} ${70 + ayun} ${arah * 225} ${10 + ayun * 2}" fill="none" stroke="${warna}" stroke-width="44" stroke-linecap="round"/>`
    return M.grup(
      `<ellipse cy="205" rx="150" ry="24" fill="#000" opacity=".12"/>
       <g transform="translate(0 200) scale(${1 - napas} ${1 + napas}) translate(0 -200)">
         ${tangan(-1)}${tangan(1)}
         <path d="M0 -190 C130 -190 190 -90 185 30 C180 150 100 200 0 200 C-100 200 -180 150 -185 30 C-190 -90 -130 -190 0 -190 Z" fill="${warna}"/>
         ${mata(-62)}${mata(62)}
         <circle cx="-112" cy="26" r="24" fill="#fff" opacity=".28"/><circle cx="112" cy="26" r="24" fill="#fff" opacity=".28"/>
         ${mulut}
       </g>`,
      { x, y: y + M.goyang(t, 5, 2.2, geser), skala }
    )
  }

  function subtitle(t) {
    const b = M.baris.find((x) => t >= x.mulai - 0.1 && t <= x.selesai + 0.25)
    if (!b) return ''
    const baris = M.bungkus(b.teks)
    const tinggi = 60 + baris.length * 66
    const lebar = Math.min(960, Math.max(...baris.map((l) => l.length)) * 30 + 90)
    const atas = 1800 - tinggi
    let n = 0
    const isi = baris
      .map((l, i) => {
        const kata = l.split(' ').map((w) => {
          const a = b.kata?.[n] ? b.kata[n].a : b.mulai + ((b.selesai - b.mulai) * n) / b.teks.split(' ').length
          n += 1
          return `<tspan fill="${t >= a ? '#20203a' : '#8a879e'}">${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</tspan>`
        })
        return `<text x="${W / 2}" y="${atas + 76 + i * 66}" text-anchor="middle" font-family="Judul" font-size="54">${kata.join(' ')}</text>`
      })
      .join('')
    return `<g class="subtitle"><rect x="${(W - lebar) / 2}" y="${atas}" width="${lebar}" height="${tinggi}" rx="26" fill="#fffaf0"/>${isi}</g>`
  }

  /**
   * baris : [{ adegan: 0, tokoh: 'nama', teks: 'kalimat', jeda?: detik }]
   * adegan: [(t, A) => svg]   A = { mulai, selesai, baris } milik adegan itu
   */
  M.mulai = ({ baris, adegan, ekor = 1.2 }) => {
    M.baris = baris
    if (window.WAKTU) {
      if (window.WAKTU.length !== baris.length || window.WAKTU.some((w, i) => w.teks !== baris[i].teks))
        throw new Error('waktu.js tidak cocok dengan naskah. Jalankan ulang: npm run suara -- <folder> --buat')
      window.WAKTU.forEach((w, i) => Object.assign(baris[i], w))
    } else perkirakan(baris)

    const A = adegan.map((_, i) => ({ baris: baris.filter((b) => b.adegan === i) }))
    A.forEach((a, i) => {
      if (!a.baris.length) throw new Error(`Adegan ${i} tidak punya kalimat`)
      a.mulai = i ? a.baris[0].mulai - 0.35 : 0
      if (i) A[i - 1].selesai = a.mulai
    })
    window.DURASI = Math.round((baris[baris.length - 1].selesai + ekor) * 100) / 100
    A[A.length - 1].selesai = window.DURASI
    window.NASKAH = baris.map(({ tokoh = 'narator', teks, jeda = 0, adegan: a }) => ({ tokoh, teks, jeda, adegan: a }))
    window.QA = {
      subtitle: '.subtitle',
      akhirKalimat: 0.3,
      kalimat: baris.map((b) => ({ a: b.mulai, b: b.selesai + 0.25, teks: b.teks })),
    }

    const layar = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    layar.id = 'layar'
    layar.setAttribute('viewBox', `0 0 ${W} ${H}`)
    document.body.append(layar)
    window.gambar = (t) => {
      const i = Math.max(0, A.findLastIndex((a) => t >= a.mulai))
      layar.innerHTML = adegan[i](t, A[i]) + subtitle(t)
    }
    window.gambar(0)
    if (!new URLSearchParams(location.search).has('rekam')) pratinjau()
  }

  // Dibuka langsung di browser: putar, jeda, dan geser waktu.
  function pratinjau() {
    const bar = document.createElement('div')
    bar.id = 'kendali'
    bar.innerHTML = `<button type="button">Jeda</button><input type="range" min="0" max="${window.DURASI}" step="0.01" value="0" aria-label="Waktu"><output>0.0</output>`
    document.body.append(bar)
    const [tombol, geser, angka] = bar.children
    let main = true
    let awal = performance.now()
    const tampil = (t) => {
      window.gambar(t)
      geser.value = t
      angka.value = `${t.toFixed(1)} / ${window.DURASI.toFixed(1)}`
    }
    tombol.onclick = () => {
      main = !main
      tombol.textContent = main ? 'Jeda' : 'Putar'
      awal = performance.now() - geser.value * 1000
    }
    geser.oninput = () => {
      main = false
      tombol.textContent = 'Putar'
      tampil(Number(geser.value))
    }
    ;(function putar(kini) {
      if (main) tampil(((Math.max(0, kini - awal) / 1000) % window.DURASI))
      requestAnimationFrame(putar)
    })(awal)
  }

  window.Mesin = M
})()
