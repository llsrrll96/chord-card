import { SHARP, FLAT, buildDeck } from './deck.js'

export const MAX_FRET = 12

// 음 이름 → 피치 클래스(0~11, C=0)
const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

// 표준 튜닝 개방현의 피치 클래스 (6번줄 = 낮은 E)
export const STRING_OPEN_PC = { 6: 4, 5: 9, 4: 2, 3: 7, 2: 11, 1: 4 }

// 설정 화면에서 고르는 연습 줄
export const STRING_CHOICES = {
  6: [6],
  5: [5],
  both: [6, 5],
}

// "F♯" → 6, "B♭" → 10, "E♯" → 5 (= F)
export function noteToPc(note) {
  const base = LETTER_PC[note[0]]
  if (base === undefined) throw new Error(`Unknown note: ${note}`)
  const acc = note.slice(1)
  const shift = acc === SHARP ? 1 : acc === FLAT ? -1 : 0
  return (base + shift + 12) % 12
}

// 해당 줄에서 그 음이 나오는 프렛 목록 (0 = 개방현). 12프렛에서는 개방현과 같은 음이 또 나온다.
export function fretsFor(note, stringNum, maxFret = MAX_FRET) {
  const pc = noteToPc(note)
  const open = STRING_OPEN_PC[stringNum]
  const frets = []
  for (let f = 0; f <= maxFret; f++) {
    if ((open + f) % 12 === pc) frets.push(f)
  }
  return frets
}

export function isCorrect(note, stringNum, fret) {
  return fretsFor(note, stringNum).includes(fret)
}

// 지판 모드용 카드: { note, string }
export function buildFretDeck(pool, n, stringChoice, rng = Math.random) {
  const strings = STRING_CHOICES[stringChoice] ?? STRING_CHOICES[6]
  return buildDeck(pool, n, rng).map((note) => ({
    note,
    string: strings[Math.floor(rng() * strings.length)],
  }))
}

// 힌트용: 해당 줄·프렛의 음 이름 (예: 6번줄 2프렛 → "F♯", preferFlat이면 "G♭")
const NAMES_SHARP = ['C', `C${SHARP}`, 'D', `D${SHARP}`, 'E', 'F', `F${SHARP}`, 'G', `G${SHARP}`, 'A', `A${SHARP}`, 'B']
const NAMES_FLAT = ['C', `D${FLAT}`, 'D', `E${FLAT}`, 'E', 'F', `G${FLAT}`, 'G', `A${FLAT}`, 'A', `B${FLAT}`, 'B']

export function noteNameAt(stringNum, fret, preferFlat = false) {
  const pc = (STRING_OPEN_PC[stringNum] + fret) % 12
  return (preferFlat ? NAMES_FLAT : NAMES_SHARP)[pc]
}

// 문제로 나온 음이 ♭ 표기면 힌트도 ♭로 보여 준다 (B♭ 문제에 A♯이 뜨면 헷갈리므로)
export const prefersFlat = (note) => note.slice(1) === FLAT
