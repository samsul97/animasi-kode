import { defineVideo, fadeIn, group, lerp, pop, text, wordStart, wrapText } from '../../src/engine'

// Replace these with your own product. Use official sizes, never guesses. All in centimetres.
const ROOM = { width: 300, depth: 300 }
const BED = { width: 90, depth: 200 }
const DESK = { width: 80, depth: 40 }

const INK = '#2d2a26'
const ACCENT = '#a84624'
const UNITS_PER_CM = 2.6
const WALL_GAP = 14
const PLAN = { x: 540 - (ROOM.width * UNITS_PER_CM) / 2, y: 600 }

const background = '<rect width="1080" height="1920" fill="#f6efe2"/>'

const heading = (content: string, time: number, start: number) => {
  const rows = wrapText(content, 17).map((row, index) =>
    text(row, { x: 0, y: index * 104, size: 96, color: INK }),
  )
  return group(rows.join(''), { x: 540, y: 330, scale: pop(time, start) })
}

interface Furniture {
  width: number
  depth: number
}

const furniture = (
  { width, depth }: Furniture,
  color: string,
  label: string,
  labelColor: string,
) => {
  const w = width * UNITS_PER_CM
  const h = depth * UNITS_PER_CM
  return (
    `<rect width="${w}" height="${h}" rx="10" fill="${color}"/>` +
    text(label, { x: w / 2, y: h / 2 + 13, size: 36, color: labelColor, font: 'body' })
  )
}

const floorPlan = (time: number, appears: { room: number; bed: number; desk: number }) => {
  const room = `<rect x="${PLAN.x}" y="${PLAN.y}" width="${ROOM.width * UNITS_PER_CM}" height="${ROOM.depth * UNITS_PER_CM}" rx="12" fill="#fffdf8" stroke="${INK}" stroke-width="10"/>`
  const bed = group(furniture(BED, '#d9cfbb', 'bed', INK), {
    x: PLAN.x + (ROOM.width - BED.width) * UNITS_PER_CM - WALL_GAP,
    y: PLAN.y + (ROOM.depth - BED.depth) * UNITS_PER_CM - WALL_GAP,
    opacity: fadeIn(time, appears.bed),
  })
  const desk = group(furniture(DESK, ACCENT, `${DESK.width} cm`, '#fff'), {
    x: PLAN.x + WALL_GAP,
    y: PLAN.y + lerp(-60, WALL_GAP, fadeIn(time, appears.desk, 0.5)),
    opacity: fadeIn(time, appears.desk, 0.25),
  })
  return group(room, { opacity: fadeIn(time, appears.room, 0.6) }) + bed + desk
}

const deskFront = `
  <rect x="-260" y="-30" width="520" height="60" rx="16" fill="${ACCENT}"/>
  <rect x="-220" y="30" width="34" height="300" fill="#7f351b"/>
  <rect x="186" y="30" width="34" height="300" fill="#7f351b"/>`

export default defineVideo({
  title: 'Does the desk fit?',
  script: [
    { scene: 'question', text: 'An eighty centimetre desk. Does it fit in a small room?' },
    { scene: 'plan', text: 'This room is three by three metres.' },
    { scene: 'plan', text: 'The bed goes here.' },
    { scene: 'plan', text: 'And the desk is only this big.' },
    { scene: 'answer', text: 'It fits. Just measure your doorway first.', pause: 0.6 },
  ],
  scenes: {
    question: ({ time, line }) =>
      background +
      heading('Does it fit in a small room?', time, 0.1) +
      group(deskFront, { x: 540, y: 950, scale: pop(time, 0.35) }) +
      group(text(`${DESK.width} x ${DESK.depth} cm`, { x: 0, y: 0, size: 84, color: ACCENT }), {
        x: 540,
        y: 1420,
        scale: pop(time, wordStart(line(0), 'eighty')),
      }),

    plan: ({ time, scene, line }) =>
      background +
      heading('A 3 x 3 metre room', time, scene.start) +
      floorPlan(time, {
        room: scene.start,
        bed: wordStart(line(1), 'bed'),
        desk: wordStart(line(2), 'desk'),
      }),

    answer: ({ time, scene }) =>
      background +
      heading('It fits!', time, scene.start) +
      floorPlan(time, { room: -1, bed: -1, desk: -1 }),
  },
})
