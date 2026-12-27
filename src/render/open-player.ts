import { chromium, type Browser, type Page } from 'playwright'
import { createServer } from 'vite'
import { UserError } from '../errors'
import type {} from '../player/bridge'
import { PROJECT_ROOT, type VideoProject } from '../project'

const PLAYER_PATH = '/src/player/index.html'

export async function startServer({ port }: { port?: number } = {}) {
  const server = await createServer({
    root: PROJECT_ROOT,
    logLevel: 'error',
    server: { port: port ?? 0, watch: port ? {} : null, hmr: port !== undefined },
  })
  await server.listen()
  const address = server.httpServer?.address()
  if (!address || typeof address === 'string') throw new Error('The preview server did not start.')
  return { server, origin: `http://localhost:${address.port}` }
}

export const playerUrl = (origin: string, { folder }: VideoProject, mode: 'preview' | 'record') =>
  `${origin}${PLAYER_PATH}?${new URLSearchParams({ video: folder, mode })}`

async function launchBrowser(): Promise<Browser> {
  try {
    return await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  } catch (error) {
    throw new UserError('Chromium is not installed yet. Run: npm run setup', { cause: error })
  }
}

/** Opens a video in a headless browser, runs `task`, and always cleans up. */
export async function withPlayer<Result>(
  project: VideoProject,
  task: (page: Page, info: { duration: number }) => Promise<Result>,
): Promise<Result> {
  const { server, origin } = await startServer()
  let browser: Browser | undefined
  try {
    browser = await launchBrowser()
    const page = await browser.newPage()
    await page.goto(playerUrl(origin, project, 'record'))
    await page.waitForFunction(() => window.player ?? window.playerError, null, { timeout: 60_000 })
    const info = await page.evaluate(() => ({
      error: window.playerError,
      size: window.player?.size,
      duration: window.player?.duration,
    }))
    if (info.error || !info.size || !info.duration) {
      throw new UserError(`${project.folder}/video.ts: ${info.error ?? 'nothing to show'}`)
    }
    await page.setViewportSize(info.size)
    return await task(page, { duration: info.duration })
  } finally {
    await browser?.close()
    await server.close()
  }
}
