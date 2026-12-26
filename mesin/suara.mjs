// Suara otomatis lewat ElevenLabs (berbayar, memakai akun Anda sendiri).
//   npm run suara -- contoh/edukasi            hitung dulu berapa huruf yang akan dipakai, belum membuat apa-apa
//   npm run suara -- contoh/edukasi --buat     buat suaranya
// Butuh ELEVENLABS_API_KEY di file .env dan suara.json di folder video: { "narator": "voice_id" }
// Kalimat yang sudah pernah dibuat disimpan, jadi memperbaiki satu kalimat tidak membayar ulang semuanya.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const API = process.env.ELEVENLABS_URL || 'https://api.elevenlabs.io'
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2'
const folder = process.argv.slice(2).find((a) => !a.startsWith('--'))
const berhenti = (pesan) => {
  console.error(pesan)
  process.exit(1)
}
if (!folder) berhenti('Sebutkan folder videonya, misalnya: npm run suara -- contoh/edukasi')
if (fs.existsSync('.env')) process.loadEnvFile('.env')

const berkasSuara = path.resolve(folder, 'suara.json')
if (!fs.existsSync(berkasSuara)) berhenti(`Buat ${folder}/suara.json dulu, isinya misalnya { "narator": "voice_id" }`)
const suara = JSON.parse(fs.readFileSync(berkasSuara, 'utf8'))
const dir = path.resolve(folder, 'suara')
const waktuJs = path.resolve(folder, 'waktu.js')

// Naskah dibaca dari halamannya, tanpa waktu.js lama supaya naskah yang baru diubah tetap terbaca.
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], executablePath: process.env.CHROMIUM || undefined })
const page = await browser.newPage()
await page.route('**/waktu.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }))
await page.goto(`${pathToFileURL(path.resolve(folder, 'index.html'))}?rekam`)
const naskah = await page.evaluate(() => window.NASKAH)
await browser.close()
if (!naskah) berhenti('Naskah tidak terbaca. Buka index.html di browser dan periksa pesannya.')

const tanpa = [...new Set(naskah.map((b) => b.tokoh))].filter((t) => !suara[t])
if (tanpa.length) berhenti(`suara.json belum punya suara untuk: ${tanpa.join(', ')}`)
const kunci = (b) => createHash('sha1').update(`${MODEL}|${suara[b.tokoh]}|${b.teks}`).digest('hex').slice(0, 12)
const baru = naskah.filter((b) => !fs.existsSync(path.join(dir, `${kunci(b)}.json`)))
console.log(`${naskah.length} kalimat, ${baru.length} belum bersuara, ${baru.reduce((n, b) => n + b.teks.length, 0)} huruf akan ditagih ElevenLabs.`)
if (!process.argv.includes('--buat')) {
  console.log('Belum membuat apa-apa. Tambahkan --buat kalau sudah setuju.')
  process.exit(0)
}
if (baru.length && !process.env.ELEVENLABS_API_KEY) berhenti('Isi ELEVENLABS_API_KEY di file .env dulu.')
fs.mkdirSync(dir, { recursive: true })

for (const b of baru) {
  const r = await fetch(`${API}/v1/text-to-speech/${encodeURIComponent(suara[b.tokoh])}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: b.teks, model_id: MODEL }),
  })
  if (!r.ok) berhenti(`ElevenLabs menolak (${r.status}): ${(await r.text()).slice(0, 200)}`)
  const d = await r.json()
  const a = d.alignment || d.normalized_alignment
  fs.writeFileSync(path.join(dir, `${kunci(b)}.mp3`), Buffer.from(d.audio_base64, 'base64'))
  const huruf = a.characters.map((c, i) => [c, a.character_start_times_seconds[i], a.character_end_times_seconds[i]])
  fs.writeFileSync(path.join(dir, `${kunci(b)}.json`), JSON.stringify(huruf))
  console.log(`  ${b.tokoh}: ${b.teks.slice(0, 50)}`)
}

// Susun jadwal dari panjang suara yang sebenarnya.
let t = 0.6
const waktu = naskah.map((b, i) => {
  if (i && b.adegan !== naskah[i - 1].adegan) t += 0.5
  const mulai = t
  const huruf = JSON.parse(fs.readFileSync(path.join(dir, `${kunci(b)}.json`), 'utf8')).map(([c, a, z]) => [c, mulai + a, mulai + z])
  const kata = []
  let w = ''
  let a0 = 0
  for (const [c, a] of [...huruf, [' ', 0]]) {
    if (/\s/.test(c)) {
      if (w) kata.push({ w, a: a0 })
      w = ''
    } else {
      if (!w) a0 = a
      w += c
    }
  }
  const selesai = huruf.at(-1)[2]
  t = selesai + 0.3 + b.jeda
  return { teks: b.teks, mulai, selesai, kata, huruf }
})
fs.writeFileSync(waktuJs, `window.WAKTU = ${JSON.stringify(waktu, (_, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v))}\n`)

const { default: statis } = await import('ffmpeg-static').catch(() => ({}))
const ffmpeg = [process.env.FFMPEG, statis, 'ffmpeg'].find((f) => f && spawnSync(f, ['-version']).status === 0) || berhenti('ffmpeg tidak ditemukan. Jalankan npm install.')
const masuk = naskah.flatMap((b) => ['-i', path.join(dir, `${kunci(b)}.mp3`)])
const letak = waktu.map((w, i) => `[${i}:a]aresample=48000,adelay=${Math.round(w.mulai * 1000)}:all=1[a${i}]`).join(';')
const campur = `${waktu.map((_, i) => `[a${i}]`).join('')}amix=inputs=${waktu.length}:duration=longest:normalize=0[d]`
const r = spawnSync(ffmpeg, ['-v', 'error', '-y', ...masuk, '-filter_complex', `${letak};${campur}`, '-map', '[d]', '-ar', '48000', '-ac', '2', path.join(dir, 'dialog.wav')], { stdio: 'inherit' })
if (r.status) berhenti('Suara gagal digabung.')
console.log(`Selesai. Lanjutkan dengan: npm run render -- ${folder}`)
