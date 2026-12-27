import {
  blob,
  defineVideo,
  group,
  pop,
  sway,
  text,
  visibleBetween,
  wordStart,
} from '../../src/engine'

const ORANGE_POSITIONS = [220, 380, 540, 700, 860]
const NUMBER_WORDS = ['one', 'two', 'three', 'four', 'five']
const RED = '#c9352b'

const landscape = `
  <rect width="1080" height="1920" fill="#bfe8ff"/>
  <circle cx="860" cy="300" r="110" fill="#ffd75e"/>
  <path d="M0 1240 Q270 1130 540 1220 T1080 1190 V1920 H0 Z" fill="#8bd17c"/>
  <path d="M0 1400 Q300 1320 620 1390 T1080 1370 V1920 H0 Z" fill="#74bf66"/>`

const orange = `
  <circle r="62" fill="#ff9a2e"/>
  <circle cx="-20" cy="-20" r="12" fill="#ffc27a"/>
  <path d="M0 -58 Q24 -100 58 -86 Q40 -54 0 -58 Z" fill="#3f9b45"/>`

const oranges = (time: number, scaleOf: (index: number) => number) =>
  ORANGE_POSITIONS.map((x, index) =>
    group(orange, { x, y: 760 + sway(time, 5, 3, index), scale: scaleOf(index) }),
  ).join('')

export default defineVideo({
  title: 'Three oranges and two more',
  script: [
    { scene: 'collect', speaker: 'momo', text: 'I have three oranges.' },
    { scene: 'collect', speaker: 'momo', text: 'Then I get two more!' },
    { scene: 'count', speaker: 'momo', text: 'Count them: one, two, three, four, five!' },
    { scene: 'count', speaker: 'momo', text: 'So three plus two makes five.', pause: 0.6 },
  ],
  scenes: {
    collect: ({ time, timeline, line }) => {
      const firstThree = wordStart(line(0), 'three')
      const twoMore = wordStart(line(1), 'two')
      const appearsAt = (index: number) =>
        index < 3 ? firstThree + index * 0.15 : twoMore + (index - 3) * 0.2
      return (
        landscape +
        oranges(time, (index) => pop(time, appearsAt(index))) +
        blob({ time, timeline, speaker: 'momo', x: 540, y: 1180, lookAt: time > twoMore ? 0.6 : 0 })
      )
    },

    count: ({ time, timeline, line }) => {
      const countedAt = NUMBER_WORDS.map((word) => wordStart(line(0), word))
      const counted = countedAt.filter((start) => time >= start).length
      const sumAppears = wordStart(line(1), 'three')
      const highlight = (index: number) =>
        visibleBetween(time, countedAt[index] ?? 0, (countedAt[index] ?? 0) + 0.45, 0.15)

      const label =
        time < sumAppears
          ? { content: counted, size: 260, start: countedAt[counted - 1] ?? Infinity }
          : { content: '3 + 2 = 5', size: 190, start: sumAppears }
      return (
        landscape +
        oranges(time, (index) => 1 + highlight(index) * 0.25) +
        group(text(label.content, { x: 0, y: 0, size: label.size, color: RED, outline: '#fff' }), {
          x: 540,
          y: 560,
          scale: pop(time, label.start, 0.3),
        }) +
        blob({ time, timeline, speaker: 'momo', x: 540, y: 1180 })
      )
    },
  },
})
