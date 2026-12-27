import fs from 'node:fs'
import path from 'node:path'
import { checkVideo } from '../../checks/check-video'
import { formatProblems } from '../../checks/report'
import { UserError } from '../../errors'
import { findVideo, OUTPUT_DIRECTORY } from '../../project'
import { withPlayer } from '../../render/open-player'
import { recordVideo } from '../../render/record'

export async function render(name: string | undefined) {
  const project = findVideo(name)
  const outputFile = path.join(OUTPUT_DIRECTORY, `${project.name}.mp4`)
  fs.mkdirSync(OUTPUT_DIRECTORY, { recursive: true })

  await withPlayer(project, async (page, { duration }) => {
    console.log(`Checking ${project.folder} (${duration}s)...`)
    const problems = await checkVideo(page, duration)
    if (problems.length > 0)
      throw new UserError(`${formatProblems(problems)}\nNothing was recorded.`)
    await recordVideo(page, {
      duration,
      dialogueFile: project.dialogueFile,
      outputFile,
      onProgress: (share) => console.log(`Recording ${Math.round(share * 100)}%`),
    })
  })
  const note = fs.existsSync(project.dialogueFile) ? '' : ' (no voice yet)'
  console.log(`Done: ${path.relative(process.cwd(), outputFile)}${note}`)
}
