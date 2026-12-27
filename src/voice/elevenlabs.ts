import type { TimedCharacter } from '../engine/types'
import { UserError } from '../errors'

const DEFAULT_URL = 'https://api.elevenlabs.io'
export const DEFAULT_MODEL = 'eleven_multilingual_v2'

interface SpeechResponse {
  audio_base64: string
  alignment: {
    characters: string[]
    character_start_times_seconds: number[]
    character_end_times_seconds: number[]
  }
}

export interface Speech {
  audio: Buffer
  characters: TimedCharacter[]
}

/** Turns text into speech, together with the time of every character. */
export async function createSpeech(options: {
  text: string
  voiceId: string
  model: string
  apiKey: string
}): Promise<Speech> {
  const { text, voiceId, model, apiKey } = options
  const baseUrl = process.env.ELEVENLABS_URL ?? DEFAULT_URL
  const url = `${baseUrl}/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps?output_format=mp3_44100_128`
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': apiKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: model }),
  })
  if (!response.ok) {
    const reason = (await response.text()).slice(0, 200)
    throw new UserError(`ElevenLabs refused the request (${response.status}): ${reason}`)
  }
  const { audio_base64, alignment } = (await response.json()) as SpeechResponse
  return {
    audio: Buffer.from(audio_base64, 'base64'),
    characters: alignment.characters.map((character, index) => ({
      character,
      start: alignment.character_start_times_seconds[index] ?? 0,
      end: alignment.character_end_times_seconds[index] ?? 0,
    })),
  }
}
