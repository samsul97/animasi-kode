import fs from 'node:fs'
import path from 'node:path'
import type { ScriptLine } from '../../engine'
import { UserError } from '../../errors'
import { findVideo, loadDefinition, type VideoProject } from '../../project'
import { createSpeech, DEFAULT_MODEL } from '../../voice/elevenlabs'
import { mixDialogue } from '../../voice/mix'
import { SpeechCache } from '../../voice/speech-cache'
import { buildTiming } from '../../voice/timing'

function readVoices({ directory, folder }: VideoProject): Record<string, string> {
  const file = path.join(directory, 'voices.json')
  if (!fs.existsSync(file)) {
    throw new UserError(
      `Create ${folder}/voices.json first, for example { "narrator": "voice_id" }`,
    )
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, string>
}

function assignVoices(script: ScriptLine[], voices: Record<string, string>, model: string) {
  return script.map(({ text, speaker = 'narrator' }) => {
    const voiceId = voices[speaker]
    if (!voiceId) throw new UserError(`voices.json has no voice for "${speaker}".`)
    return { text, voiceId, model, key: SpeechCache.keyFor({ model, voiceId, text }) }
  })
}

/** Shows the cost first. Audio is only created when `confirmed` is true. */
export async function voice(name: string | undefined, confirmed: boolean) {
  const project = findVideo(name)
  const { script } = await loadDefinition(project)
  const model = process.env.ELEVENLABS_MODEL ?? DEFAULT_MODEL
  const lines = assignVoices(script, readVoices(project), model)
  const cache = new SpeechCache(path.join(project.voiceDirectory, 'lines'))
  const missing = lines.filter(({ key }) => !cache.has(key))
  const characterCount = missing.reduce((total, { text }) => total + text.length, 0)

  console.log(
    `${lines.length} lines, ${missing.length} without audio. ElevenLabs will bill ${characterCount} characters.`,
  )
  if (!confirmed) {
    console.log('Nothing was created. Add --yes to create the audio.')
    return
  }

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (missing.length > 0 && !apiKey) throw new UserError('Set ELEVENLABS_API_KEY in .env first.')
  for (const line of missing) {
    cache.save(line.key, await createSpeech({ ...line, apiKey: apiKey ?? '' }))
    console.log(`  ${line.text}`)
  }

  const timing = buildTiming(
    script,
    lines.map(({ key }) => cache.readCharacters(key)),
  )
  const clips = lines.map(({ key }, index) => ({
    file: cache.audioFile(key),
    start: timing[index]?.start ?? 0,
  }))
  await mixDialogue(clips, project.dialogueFile)
  fs.writeFileSync(project.timingFile, `${JSON.stringify(timing, null, 2)}\n`)
  console.log(`Done. Next: npm run render -- ${project.name}`)
}
