import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import type { VideoDefinition } from './engine'
import { UserError } from './errors'

export const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const OUTPUT_DIRECTORY = path.join(PROJECT_ROOT, 'output')
export const VIDEO_ROOTS = ['videos', 'examples'] as const

export interface VideoProject {
  name: string
  /** Path from the project root, with forward slashes. */
  folder: string
  directory: string
  voiceDirectory: string
  dialogueFile: string
  timingFile: string
}

export function listVideos(): string[] {
  return VIDEO_ROOTS.flatMap((root) =>
    fs
      .readdirSync(path.join(PROJECT_ROOT, root), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `${root}/${entry.name}`),
  )
}

/** Accepts `counting` as well as `examples/counting`. */
export function findVideo(name: string | undefined): VideoProject {
  const available = listVideos()
  const folder = available.find(
    (candidate) => candidate === name || candidate.split('/')[1] === name,
  )
  if (!folder) {
    throw new UserError(
      `${name ? `There is no video called "${name}".` : 'Which video?'} Available: ${available.join(', ')}`,
    )
  }
  const directory = path.join(PROJECT_ROOT, folder)
  const voiceDirectory = path.join(directory, 'voice')
  return {
    name: path.basename(directory),
    folder,
    directory,
    voiceDirectory,
    dialogueFile: path.join(voiceDirectory, 'dialogue.wav'),
    timingFile: path.join(voiceDirectory, 'timing.json'),
  }
}

export async function loadDefinition({ directory }: VideoProject): Promise<VideoDefinition> {
  const module = (await import(pathToFileURL(path.join(directory, 'video.ts')).href)) as {
    default: VideoDefinition
  }
  return module.default
}
