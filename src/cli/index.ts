import fs from 'node:fs'
import { parseArgs } from 'node:util'
import { UserError } from '../errors'
import { check } from './commands/check'
import { createNewVideo } from './commands/new'
import { preview } from './commands/preview'
import { render } from './commands/render'
import { stills } from './commands/stills'
import { voice } from './commands/voice'

const HELP = `Usage: npm run <command> -- <video>

  new      <name> [--from counting]   copy an example into videos/<name>
  preview  <video>                    watch it in the browser, reloads when you save
  stills   <video> [--at 1,3.5,8]     save single frames as images
  check    <video>                    look for text that is cut off, covered or unreadable
  render   <video>                    check, then write output/<video>.mp4
  voice    <video> [--yes]            show the cost, or create the voice with --yes`

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      at: { type: 'string' },
      from: { type: 'string', default: 'counting' },
      yes: { type: 'boolean', default: false },
    },
  })
  const [command, video] = positionals
  if (fs.existsSync('.env')) process.loadEnvFile('.env')

  switch (command) {
    case 'new':
      return createNewVideo(video, values.from)
    case 'preview':
      return preview(video)
    case 'check':
      return check(video)
    case 'stills':
      return stills(video, values.at)
    case 'render':
      return render(video)
    case 'voice':
      return voice(video, values.yes)
    default:
      console.log(HELP)
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof UserError ? error.message : error)
  process.exitCode = 1
})
