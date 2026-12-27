import { findVideo } from '../../project'
import { playerUrl, startServer } from '../../render/open-player'

const PREVIEW_PORT = 5173

export async function preview(name: string | undefined) {
  const project = findVideo(name)
  const { origin } = await startServer({ port: PREVIEW_PORT })
  console.log(
    `Open ${playerUrl(origin, project, 'preview')}\nSaving video.ts reloads it. Ctrl+C stops.`,
  )
}
