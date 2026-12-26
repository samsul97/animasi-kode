// Pemeriksa visual otomatis untuk video yang digambar dari window.gambar(t).
// Render menolak jalan bila ada pelanggaran. Perbaiki gambarnya, jangan matikan pemeriksaannya.
//
//   T1 teks-keluar-layar    teks melewati tepi layar selama 0,3 detik atau lebih
//   T2 teks-keluar-wadah    teks lebih lebar dari kotak atau bentuk di belakangnya
//   T3 teks-kilat           teks tampil terlalu sebentar untuk dibaca
//   T4 teks-bertumpuk       dua teks saling menimpa
//   T5 subtitle-terpotong   kata terakhir sebuah kalimat tidak sempat tampil
//   T6 teks-wadah-html      teks meluap dari elemen HTML
//   T7 teks-tertutup        teks tertimpa bentuk lain
//   T8 teks-kontras-rendah  warna teks hampir sama dengan latarnya
//
// Pengecualian yang disengaja ditandai di gambarnya: data-qa-dekorasi (hiasan, bukan bacaan), data-qa-tumpuk,
// data-qa-wadah-bebas, data-qa-latar (tulisan pemandangan, misalnya papan toko).

const BAWAAN = { tepi: 8, keluarLama: 0.3, minTampil: 0.6, tumpuk: 0.25, tumpukLama: 0.3, akhirKalimat: 0.8, abaikan: [] };

function ukurDiHalaman(t, opsi) {
  window.gambar(t);
  const Q = { ...opsi, ...(window.QA || {}) };
  const W = window.innerWidth, H = window.innerHeight;
  const abaikan = (el) => el.closest('[data-qa-dekorasi]') || Q.abaikan.some((s) => el.closest(s));
  const opasitas = (el) => { let o = 1; for (let e = el; e && e.nodeType === 1; e = e.parentNode) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= Number(cs.opacity || 1); } return o; };
  const jalur = (el) => { const p = []; for (let e = el; e && e.nodeType === 1 && p.length < 6; e = e.parentNode) p.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '')); return p.reverse().join('>'); };
  const out = [];
  for (const el of document.querySelectorAll('svg text')) {
    const isi = el.textContent.replace(/\s+/g, ' ').trim(); if (!isi || abaikan(el)) continue;
    const o = opasitas(el); if (o < 0.15) continue;
    const r = el.getBoundingClientRect(); if (r.width < 6 || r.height < 12 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
    let wadah = null;
    if (!el.closest('[data-qa-wadah-bebas]')) try {
      // teks wajib punya ruang >= 6 px ke tepi kiri/kanan bentuk pembungkusnya (tidak mepet)
      const bb = el.getBBox(), cy = bb.y + bb.height / 2, ruang = 6;
      const titik = [[bb.x - ruang, cy], [bb.x + bb.width + ruang, cy]];
      for (let sib = el.previousElementSibling; sib; sib = sib.previousElementSibling) {
        // bentuk bisa langsung, atau satu-satunya isi grup pembungkus (mis. <g filter=bayangan><rect/></g>)
        const s = sib instanceof SVGGeometryElement ? sib : (sib.tagName === 'g' && sib.children.length === 1 && sib.children[0] instanceof SVGGeometryElement ? sib.children[0] : null);
        if (!s) continue;
        const m = s.getCTM().inverse().multiply(el.getCTM());
        const dalam = ([x, y]) => { const q = new DOMPoint(x, y).matrixTransform(m); return s.isPointInFill(q) || s.isPointInStroke(q); };
        const tengah = new DOMPoint(bb.x + bb.width / 2, cy).matrixTransform(m);
        if (!(s.isPointInFill(tengah) || s.isPointInStroke(tengah))) continue;
        const sb = s.getBoundingClientRect(); if (sb.width >= W * 0.95 && sb.height >= H * 0.95) break; // latar penuh bukan wadah
        if (sb.height < r.height * 0.9) continue; // garis tipis bukan wadah
        const cs = getComputedStyle(s); if ((cs.fill === 'none' && cs.stroke === 'none') || Number(cs.opacity) < 0.15 || Number(cs.fillOpacity) < 0.15 && cs.stroke === 'none') continue; // bentuk tak terlihat
        wadah = { bentuk: s.tagName, muat: titik.every(dalam) }; break;
      }
    } catch { /* elemen tanpa geometri */ }
    let tertutup = false;
    if (o > 0.5 && !el.closest('[data-qa-tumpuk], [data-qa-latar]')) {
      const cy = (r.top + r.bottom) / 2; let kena = 0;
      for (const fx of [0.05, 0.16, 0.27, 0.38, 0.5, 0.62, 0.73, 0.84, 0.95]) {
        const px = r.left + (r.right - r.left) * fx; if (px < 0 || px > W || cy < 0 || cy > H) continue;
        for (const e of document.elementsFromPoint(px, cy)) {
          if (e === el || el.contains(e)) break;               // teks ini yang paling atas di titik ini
          if (e.tagName === 'svg' || e.tagName === 'BODY' || e.tagName === 'HTML') break;
          const er = e.getBoundingClientRect(); if (er.width >= W * 0.95 && er.height >= H * 0.95) continue;  // lapisan tekstur/vinyet
          if (opasitas(e) < 0.5 || e.closest('[data-qa-tumpuk]') || (Q.subtitle && e.closest(Q.subtitle))) continue;
          if (/^(text|tspan)$/.test(e.tagName) && e.closest('g') === el.closest('g')) continue;  // baris lain di kertas/label yang sama
          const cs = getComputedStyle(e); if (cs.fill === 'none' && e.tagName !== 'text') continue;  // garis tipis/outline saja
          // urutan gambar SVG = urutan dokumen: hanya bentuk yang digambar SESUDAH teks yang bisa menutupinya
          // (titik di celah antarhuruf mengenai bentuk di belakang teks; itu bukan tertutup)
          if (el.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) kena += 1;
          break;
        }
      }
      tertutup = kena >= 2;
    }
    // T8: warna teks vs warna bentuk tepat di belakangnya (rasio kontras WCAG)
    let kontras = null;
    const csT = getComputedStyle(el); const bergaris = csT.stroke !== 'none' && parseFloat(csT.strokeWidth) >= 3;
    if (o > 0.5 && !tertutup && !bergaris && !el.closest('[data-qa-latar]')) {
      const rgb = (c) => { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(c || ''); return m && (m[4] === undefined || Number(m[4]) > 0.6) ? [m[1], m[2], m[3]].map(Number) : null; };
      const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
      const cy = (r.top + r.bottom) / 2; let rendah = 0, diukur = 0;
      for (const fx of [0.05, 0.16, 0.27, 0.38, 0.5, 0.62, 0.73, 0.84, 0.95]) {
        let ct = null;
        const px = r.left + (r.right - r.left) * fx; if (px < 0 || px > W || cy < 0 || cy > H) continue;
        let lewat = false;
        for (const e of document.elementsFromPoint(px, cy)) {
          if (!lewat) { if (e === el || el.contains(e)) { lewat = true; const ts = [...el.querySelectorAll('tspan')].find((x) => { const b = x.getBoundingClientRect(); return px >= b.left && px <= b.right; }); if (!ts && el.querySelector('tspan')) break; ct = rgb(getComputedStyle(ts || e).fill); if (!ct) break; } continue; }  // titik di spasi antarkata: lewati  // warna dari potongan kata (tspan) yang tampil
          if (e.tagName === 'text' || e.tagName === 'tspan') continue;
          const er = e.getBoundingClientRect(); if (er.width >= W * 0.95 && er.height >= H * 0.95 && e.tagName !== 'rect') continue;
          if (opasitas(e) < 0.5) continue;
          const cse = getComputedStyle(e);
          let cb = Number(cse.fillOpacity) >= 0.6 ? rgb(cse.fill) : null;
          if (!cb && e instanceof SVGGeometryElement && cse.stroke !== 'none' && parseFloat(cse.strokeWidth) >= 12) {
            const q = new DOMPoint(px, cy).matrixTransform(e.getScreenCTM().inverse()); if (e.isPointInStroke(q)) cb = rgb(cse.stroke);  // pita/garis tebal
          }
          if (!cb) continue;
          const [a, b2] = [lum(ct), lum(cb)]; const rasio = (Math.max(a, b2) + 0.05) / (Math.min(a, b2) + 0.05);
          diukur += 1; if (rasio < 2.5) rendah += 1; break;
        }
      }
      kontras = diukur >= 2 && rendah >= 2;
    }
    out.push({ isi, jenis: 'svg', jalur: jalur(el.parentNode), induk: el.parentNode, r: [r.left, r.top, r.right, r.bottom], o, wadah, tertutup, kontras, latar: !!el.closest('[data-qa-latar]'), tumpukBoleh: !!el.closest('[data-qa-tumpuk], [data-qa-latar]'),
      subtitle: Q.subtitle ? !!el.closest(Q.subtitle) : false });
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement; if (!el || el.closest('svg, script, style, title') || abaikan(el)) continue;
    const isi = n.textContent.replace(/\s+/g, ' ').trim(); if (!isi) continue;
    const o = opasitas(el); if (o < 0.15) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect(); if (r.width < 6 || r.right <= 0 || r.bottom <= 0 || r.left >= W || r.top >= H) continue;
    const cs = getComputedStyle(el);
    const meluap = cs.overflow !== 'visible' && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2);
    out.push({ isi, jenis: 'html', jalur: jalur(el), induk: el, r: [r.left, r.top, r.right, r.bottom], o, meluap, tumpukBoleh: !!el.closest('[data-qa-tumpuk]'),
      subtitle: Q.subtitle ? !!el.closest(Q.subtitle) : false });
  }
  // T4: tumpukan antar teks dari induk berbeda
  const tumpuk = [];
  for (let i = 0; i < out.length; i += 1) for (let j = i + 1; j < out.length; j += 1) {
    const a = out[i], b = out[j]; if (a.tumpukBoleh || b.tumpukBoleh || a.induk === b.induk || a.induk.contains(b.induk) || b.induk.contains(a.induk) || a.o < 0.5 || b.o < 0.5) continue;
    const ix = Math.max(0, Math.min(a.r[2], b.r[2]) - Math.max(a.r[0], b.r[0])), iy = Math.max(0, Math.min(a.r[3], b.r[3]) - Math.max(a.r[1], b.r[1]));
    const luas = (x) => (x.r[2] - x.r[0]) * (x.r[3] - x.r[1]);
    if (ix * iy > Q.tumpuk * Math.min(luas(a), luas(b))) tumpuk.push([a.isi, b.isi]);
  }
  return { W, H, Q: { ...Q, abaikan: undefined, kalimat: Q.kalimat || null }, tumpuk,
    teks: out.map(({ induk, ...x }) => ({ ...x, keluar: x.r[0] < Q.tepi || x.r[1] < Q.tepi || x.r[2] > W - Q.tepi || x.r[3] > H - Q.tepi })) };
}

export async function periksa(page, { durasi, langkah = 0.1 } = {}) {
  if (!durasi) durasi = await page.evaluate(() => window.DURASI);
  if (!durasi) throw new Error('cek-visual: durasi tidak diketahui (beri --durasi atau window.DURASI)');
  const temuan = new Map();
  // runMaks = kemunculan bersambung terpanjang (bukan rentang pertama-terakhir), supaya kemunculan sekejap yang berulang tidak dijumlahkan
  const catat = (aturan, isi, t, ket = '') => { const k = `${aturan}|${isi}`; const x = temuan.get(k);
    if (!x) { temuan.set(k, { aturan, isi, awal: t, akhir: t, n: 1, ket, runAwal: t, runMaks: langkah }); return; }
    if (t - x.akhir > langkah * 1.5) x.runAwal = t; x.akhir = t; x.n += 1; x.runMaks = Math.max(x.runMaks, t - x.runAwal + langkah); };
  const tampil = new Map(); // isi -> [[mulai, selesai]]
  let kalimat = null, tumpukLama = BAWAAN.tumpukLama, sebelumnya = new Set(), minTampil = BAWAAN.minTampil, akhirKalimat = BAWAAN.akhirKalimat;
  const subPerWaktu = [];
  for (let f = 0; f * langkah <= durasi + 1e-9; f += 1) {
    const t = Math.round(f * langkah * 1000) / 1000;
    const m = await page.evaluate(([x, o]) => (window.__ukur || (window.__ukur = eval('(' + o.fn + ')')))(x, o.opsi), [t, { fn: ukurDiHalaman.toString(), opsi: BAWAAN }]);
    ({ kalimat, minTampil, akhirKalimat } = m.Q);
    const kini = new Set();
    for (const x of m.teks) {
      if (x.r[3] - x.r[1] >= 16) kini.add(x.isi.replace(/\d+([.,]\d+)?/g, '#')); // angka berjalan (jam ke-1..23, skor) = satu teks
      if (x.keluar && !x.latar) catat('T1 teks-keluar-layar', x.isi, t);
      if (x.wadah && !x.wadah.muat) catat('T2 teks-keluar-wadah', x.isi, t, `lebih lebar dari <${x.wadah.bentuk}> pembungkusnya`);
      if (x.meluap) catat('T6 teks-wadah-html', x.isi, t);
      if (x.tertutup) catat('T7 teks-tertutup', x.isi, t, 'tertimpa bentuk lain yang digambar di atasnya');
      if (x.kontras) catat('T8 teks-kontras-rendah', x.isi, t, 'warna teks hampir sama dengan bentuk di belakangnya');
    }
    for (const [a, b] of m.tumpuk) catat('T4 teks-bertumpuk', `${a}  ×  ${b}`, t);
    tumpukLama = m.Q.tumpukLama;
    for (const isi of kini) { const iv = tampil.get(isi) || []; if (!sebelumnya.has(isi)) iv.push([t, t]); else iv[iv.length - 1][1] = t; tampil.set(isi, iv); }
    sebelumnya = kini;
    subPerWaktu.push([t, m.teks.filter((x) => x.subtitle).map((x) => x.isi).join(' ')]);
  }
  for (const [isi, iv] of tampil) for (const [a, b] of iv) {
    const lama = b - a + langkah; const nempelTepi = a <= langkah || b >= durasi - langkah;
    if (lama < minTampil && !nempelTepi && isi.replace(/[^\p{L}\p{N}]/gu, '').length > 2) catat('T3 teks-kilat', isi, a, `cuma ${lama.toFixed(1)} dtk (minimal ${minTampil})`);
  }
  if (kalimat) for (const k of kalimat) {
    const akhir = k.teks.trim().split(/\s+/).pop().replace(/[^\p{L}\p{N}-]/gu, '').toLowerCase();
    const n = subPerWaktu.filter(([t, s]) => t >= k.a && t < k.b && s.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').split(/\s+/).includes(akhir)).length;
    const lama = n * langkah;
    if (lama < akhirKalimat) catat('T5 subtitle-terpotong', k.teks.slice(-60), k.b, `kata penutup "${akhir}" cuma tampil ${lama.toFixed(1)} dtk sebelum adegan berganti (minimal ${akhirKalimat})`);
  }
  // T1 dan T4 diabaikan bila cuma sekejap (animasi masuk/keluar, misal stempel dibanting); stiker transisi 0,4 dtk tetap tertangkap
  const lama = (x) => x.runMaks;
  return [...temuan.values()].filter((x) => (!/^T[78]/.test(x.aturan) || lama(x) >= tumpukLama) && (!x.aturan.startsWith('T4') || lama(x) >= tumpukLama) && (!x.aturan.startsWith('T1') || lama(x) >= BAWAAN.keluarLama)).sort((a, b) => a.awal - b.awal);
}

export function laporkan(temuan) {
  if (!temuan.length) { console.log('cek-visual: LULUS, tidak ada pelanggaran.'); return; }
  console.log(`cek-visual: ${temuan.length} pelanggaran`);
  for (const x of temuan) console.log(`  [${x.aturan}] ${x.awal.toFixed(1)}–${x.akhir.toFixed(1)} dtk  "${x.isi.slice(0, 80)}"${x.ket ? '  · ' + x.ket : ''}`);
}
