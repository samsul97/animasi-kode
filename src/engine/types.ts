/** One spoken sentence. `scene` must match a key in `VideoDefinition.scenes`. */
export interface ScriptLine {
  scene: string
  text: string
  /** Who is speaking. Used to pick a voice and to move the right mouth. */
  speaker?: string
  /** Extra silence after the line, in seconds. */
  pause?: number
}

export interface TimedWord {
  text: string
  start: number
}

export interface TimedCharacter {
  character: string
  start: number
  end: number
}

/** Timing measured from a recorded voice. Produced by `npm run voice`. */
export interface RecordedLine {
  text: string
  start: number
  end: number
  words: TimedWord[]
  characters: TimedCharacter[]
}

export interface TimedLine extends Required<ScriptLine> {
  start: number
  end: number
  words?: TimedWord[]
  characters?: TimedCharacter[]
}

export interface Scene {
  id: string
  start: number
  end: number
  lines: TimedLine[]
}

export interface Timeline {
  lines: TimedLine[]
  scenes: Scene[]
  duration: number
}

export interface FrameContext {
  /** Seconds since the start of the video. */
  time: number
  timeline: Timeline
  scene: Scene
  /** The spoken lines of this scene, in order. Throws when the index does not exist. */
  line: (index: number) => TimedLine
}

/** Returns SVG markup for one moment. Must depend on nothing but its argument. */
export type SceneRenderer = (context: FrameContext) => string

export interface VideoDefinition {
  title: string
  script: ScriptLine[]
  scenes: Record<string, SceneRenderer>
  size?: { width: number; height: number }
  captions?: Partial<CaptionStyle> | false
}

export interface CaptionStyle {
  background: string
  spokenColor: string
  upcomingColor: string
  fontSize: number
  /** Distance from the bottom edge to the caption box. */
  bottom: number
}
