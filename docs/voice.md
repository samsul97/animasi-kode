# Adding a voice

The voice comes from your own ElevenLabs account, which bills you per character.

1. Copy `.env.example` to `.env` and fill in `ELEVENLABS_API_KEY`. Git ignores that file.
2. Create `voices.json` next to `video.ts`, with one voice ID per speaker. Lines without a speaker use `narrator`.

   ```json
   { "narrator": "your_voice_id" }
   ```

3. See how many characters will be billed: `npm run voice -- my-video`
4. Create the audio: `npm run voice -- my-video --yes`
5. Record again: `npm run render -- my-video`

Pictures, captions and lip sync follow the recorded voice. Lines you did not change are reused and not billed again. After changing the script, repeat step 4.

To use another ElevenLabs model, set `ELEVENLABS_MODEL` in `.env`.

Only use voices you are allowed to use. Imitating a real person requires their permission.
