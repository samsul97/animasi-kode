import fs from 'node:fs'
import path from 'node:path'
import { UserError } from '../../errors'
import { findVideo, OUTPUT_DIRECTORY } from '../../project'
import { withPlayer } from '../../render/open-player'
import { showFrame } from '../../render/record'

const DEFAULT_SHARES = [0.1, 0.35, 0.6, 0.85]

function parseTimes(value: string): number[] {
  const times = value.split(',').map(Number)
  if (times.some(Number.isNaN))
    throw new UserError(`"${value}" is not a list of seconds like 1,3.5,8.`)
  return times
}

export async function stills(name: string | undefined, at: string | undefined) {
  const project = findVideo(name)
  fs.mkdirSync(OUTPUT_DIRECTORY, { recursive: true })
  await withPlayer(project, async (page, { duration }) => {
    const times = at
      ? parseTimes(at)
      : DEFAULT_SHARES.map((share) => Number((share * duration).toFixed(1)))
    for (const time of times) {
      const file = path.join(OUTPUT_DIRECTORY, `${project.name}-${time}s.jpg`)
      await showFrame(page, time)
      await page.screenshot({ path: file, type: 'jpeg', quality: 85 })
      console.log(path.relative(process.cwd(), file))
    }
  })
}
