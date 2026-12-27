import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import ffmpegStatic from 'ffmpeg-static'
import { UserError } from '../errors'

const works = (command: string) => spawnSync(command, ['-version']).status === 0

/** Prefers FFMPEG_PATH, then the bundled build, then whatever is on the PATH. */
export function findFfmpeg(): string {
  const candidates = [process.env.FFMPEG_PATH, ffmpegStatic as unknown as string | null, 'ffmpeg']
  const found = candidates.find((candidate): candidate is string => !!candidate && works(candidate))
  if (!found) throw new UserError('ffmpeg was not found. Run npm install, or set FFMPEG_PATH.')
  return found
}

export const waitForExit = (child: ChildProcess) =>
  new Promise<void>((resolve, reject) => {
    child.on('error', reject)
    child.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg stopped with code ${code}.`)),
    )
  })

export const startFfmpeg = (args: string[]) =>
  spawn(findFfmpeg(), ['-v', 'error', '-y', ...args], { stdio: ['pipe', 'inherit', 'inherit'] })

export async function runFfmpeg(args: string[]) {
  const child = startFfmpeg(args)
  child.stdin.end()
  await waitForExit(child)
}
