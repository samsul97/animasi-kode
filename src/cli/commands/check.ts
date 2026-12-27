import { checkVideo } from '../../checks/check-video'
import { formatProblems } from '../../checks/report'
import { findVideo } from '../../project'
import { withPlayer } from '../../render/open-player'

export async function check(name: string | undefined) {
  const problems = await withPlayer(findVideo(name), (page, { duration }) =>
    checkVideo(page, duration),
  )
  console.log(formatProblems(problems))
  if (problems.length > 0) process.exitCode = 1
}
