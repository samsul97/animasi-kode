import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { TimedCharacter } from '../engine/types'
import type { Speech } from './elevenlabs'

/** Keeps every generated line, so changing one sentence never pays for the others again. */
export class SpeechCache {
  constructor(private readonly directory: string) {}

  static keyFor(parts: { model: string; voiceId: string; text: string }): string {
    const identity = JSON.stringify([parts.model, parts.voiceId, parts.text])
    return createHash('sha256').update(identity).digest('hex').slice(0, 16)
  }

  audioFile = (key: string) => path.join(this.directory, `${key}.mp3`)
  private charactersFile = (key: string) => path.join(this.directory, `${key}.json`)

  has = (key: string) => fs.existsSync(this.charactersFile(key))

  save(key: string, { audio, characters }: Speech) {
    fs.mkdirSync(this.directory, { recursive: true })
    fs.writeFileSync(this.audioFile(key), audio)
    fs.writeFileSync(this.charactersFile(key), JSON.stringify(characters))
  }

  readCharacters = (key: string) =>
    JSON.parse(fs.readFileSync(this.charactersFile(key), 'utf8')) as TimedCharacter[]
}
