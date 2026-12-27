import fs from 'node:fs'
import path from 'node:path'
import { UserError } from '../../errors'
import { findVideo, PROJECT_ROOT } from '../../project'

const VALID_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/

export function createNewVideo(name: string | undefined, template: string) {
  if (!name || !VALID_NAME.test(name)) {
    throw new UserError(
      'Give the video a name in lowercase with dashes, like: npm run new -- my-video',
    )
  }
  const target = path.join(PROJECT_ROOT, 'videos', name)
  if (fs.existsSync(target)) throw new UserError(`videos/${name} already exists.`)
  const source = findVideo(template)
  fs.cpSync(source.directory, target, {
    recursive: true,
    filter: (file) => path.basename(file) !== 'voice',
  })
  console.log(`Created videos/${name}/video.ts\nNext: npm run preview -- ${name}`)
}
