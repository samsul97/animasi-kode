const element = <T extends HTMLElement>(id: string) => document.getElementById(id) as T

/** Play, pause and scrub. Only shown in the preview, never while recording. */
export function attachControls(duration: number, showFrame: (time: number) => void) {
  const toggle = element<HTMLButtonElement>('toggle')
  const seek = element<HTMLInputElement>('seek')
  const clock = element<HTMLOutputElement>('clock')
  let playing = true
  let startedAt = performance.now()

  const show = (time: number) => {
    showFrame(time)
    seek.value = String(time)
    clock.value = `${time.toFixed(1)} / ${duration.toFixed(1)}`
  }
  const setPlaying = (next: boolean) => {
    playing = next
    toggle.textContent = playing ? 'Pause' : 'Play'
    startedAt = performance.now() - Number(seek.value) * 1000
  }

  seek.max = String(duration)
  toggle.addEventListener('click', () => setPlaying(!playing))
  seek.addEventListener('input', () => {
    setPlaying(false)
    show(Number(seek.value))
  })
  element('controls').hidden = false

  const tick = (now: number) => {
    if (playing) show((Math.max(0, now - startedAt) / 1000) % duration)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
