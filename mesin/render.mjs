// Rekam video:       npm run render -- contoh/edukasi
// Periksa saja:      npm run cek    -- contoh/edukasi
// Gambar diam:       npm run gambar -- contoh/edukasi 1,3.5,8
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { laporkan, periksa } from './cek-visual.mjs'

const FPS = 30
const [folder, waktu] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const punya = (nama) => process.argv.includes(nama)

function berhenti(pesan) {
  console.error(pesan)
  process.exit(1)
}

export async function cariFfmpeg() {
  const calon = [process.env.FFMPEG, (await import('ffmpeg-static').catch(() => ({}))).default, 'ffmpeg']
  const ada = calon.find((f) => f && spawnSync(f, ['-version']).status === 0)
  return ada || berhenti('ffmpeg tidak ditemukan. Jalankan npm install, atau isi FFMPEG dengan lokasi ffmpeg.')
}

if (!folder) berhenti('Sebutkan folder videonya, misalnya: npm run render -- contoh/edukasi')
const halaman = path.resolve(folder, 'index.html')
if (!fs.existsSync(halaman)) berhenti(`Tidak ada index.html di ${folder}`)
const nama = path.basename(path.resolve(folder))
const hasil = path.resolve('hasil')
fs.mkdirSync(hasil, { recursive: true })

const browser = await chromium
  .launch({ args: ['--allow-file-access-from-files'], executablePath: process.env.CHROMIUM || undefined })
  .catch((e) => berhenti(`Browser belum siap. Jalankan: npm run siapkan\n${e.message.split('\n')[0]}`))
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } })
const galat = []
page.on('pageerror', (e) => galat.push(e.message))
await page.goto(`${pathToFileURL(halaman)}?rekam`)
await page.evaluate(() => document.fonts.ready)
const durasi = await page.evaluate(() => window.DURASI)
if (galat.length || !durasi) {
  await browser.close()
  berhenti(`Halaman video bermasalah: ${galat[0] || 'Mesin.mulai belum dipanggil'}`)
}

if (punya('--gambar')) {
  const detik = (waktu || [0.1, 0.35, 0.6, 0.85].map((k) => (k * durasi).toFixed(1)).join(',')).split(',').map(Number)
  for (const t of detik) {
    await page.evaluate((x) => window.gambar(x), t)
    const file = path.join(hasil, `${nama}-${t}.jpg`)
    await page.screenshot({ path: file, type: 'jpeg', quality: 85 })
    console.log(file)
  }
  await browser.close()
  process.exit(0)
}

console.log(`Memeriksa ${nama} (${durasi} detik)...`)
const temuan = await periksa(page, { durasi })
laporkan(temuan)
if (temuan.length || punya('--cek-saja')) {
  await browser.close()
  if (temuan.length) berhenti('Belum direkam. Perbaiki temuan di atas dulu.')
  process.exit(0)
}

const suara = path.resolve(folder, 'suara', 'dialog.wav')
const adaSuara = fs.existsSync(suara)
const keluar = path.join(hasil, `${nama}.mp4`)
const ff = spawn(
  await cariFfmpeg(),
  // prettier-ignore
  ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    ...(adaSuara ? ['-i', suara] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']),
    '-map', '0:v', '-map', '1:a', '-t', String(durasi),
    ...(adaSuara ? ['-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,apad'] : []),
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium', '-tune', 'animation',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', keluar],
  { stdio: ['pipe', 'inherit', 'inherit'] }
)
const selesai = new Promise((ya, tidak) => ff.on('close', (kode) => (kode ? tidak(new Error(`ffmpeg berhenti (${kode})`)) : ya())))
const jumlah = Math.round(durasi * FPS)
for (let f = 0; f < jumlah; f += 1) {
  await page.evaluate((t) => window.gambar(t), f / FPS)
  const gambar = await page.screenshot({ type: 'jpeg', quality: 95 })
  if (!ff.stdin.write(gambar)) await new Promise((r) => ff.stdin.once('drain', r))
  if (f % FPS === 0) process.stdout.write(`\rMerekam ${Math.round((f / jumlah) * 100)}%`)
}
ff.stdin.end()
await selesai
await browser.close()
console.log(`\rSelesai: ${keluar}${adaSuara ? '' : ' (tanpa suara)'}`)
