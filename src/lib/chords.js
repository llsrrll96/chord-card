import { SHARP, FLAT } from './deck.js'
import { STRING_OPEN_PC, noteToPc } from './fretboard.js'

// frets / fingers 는 6번줄 → 1번줄 순서
//  frets:   -1 = 치지 않음(×), 0 = 개방현, 1~ = 프렛 번호
//  fingers: 1 검지 · 2 중지 · 3 약지 · 4 소지 (0 = 누르지 않음)
export const CHORD_TYPES = ['기본', '7th', 'm7', 'maj7', 'sus4', '바레']

const QUALITY = {
  maj: { suffix: '', parts: [[0, 0], [2, 4], [4, 7]] },
  min: { suffix: 'm', parts: [[0, 0], [2, 3], [4, 7]] },
  7: { suffix: '7', parts: [[0, 0], [2, 4], [4, 7], [6, 10]] },
  sus4: { suffix: 'sus4', parts: [[0, 0], [3, 5], [4, 7]] },
  m7: { suffix: 'm7', parts: [[0, 0], [2, 3], [4, 7], [6, 10]] },
  maj7: { suffix: 'maj7', parts: [[0, 0], [2, 4], [4, 7], [6, 11]] },
}

// [root, quality, type, frets, fingers, tip]
const RAW = [
  // 기본
  ['C', 'maj', '기본', [-1, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0], '5번줄부터 쳐요. 6번줄은 뮤트'],
  ['A', 'maj', '기본', [-1, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0], '5번줄부터 쳐요. 6번줄은 뮤트'],
  ['G', 'maj', '기본', [3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3], '6번줄부터 모두 쳐요. 손가락 끝으로 세워서 눌러요'],
  ['E', 'maj', '기본', [0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0], '6번줄부터 모두 쳐요. 1번 손가락으로 3번줄을 눌러요'],
  ['D', 'maj', '기본', [-1, -1, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2], '4번줄부터 쳐요. 5·6번줄은 치지 않아요'],
  ['A', 'min', '기본', [-1, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0], '5번줄부터 쳐요. 6번줄은 뮤트'],
  ['E', 'min', '기본', [0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0], '6번줄부터 모두 쳐요. 두 손가락만 잡으면 돼요'],
  ['D', 'min', '기본', [-1, -1, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1], '4번줄부터 쳐요. 1번줄 1프렛은 검지로 눌러요'],
  // 7th
  ['C', 7, '7th', [-1, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0], '5번줄부터 쳐요. C 모양에서 소지로 3번줄 3프렛을 더해요'],
  ['A', 7, '7th', [-1, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0], '5번줄부터 쳐요. A에서 3번줄 손가락만 떼면 돼요'],
  ['G', 7, '7th', [3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1], '6번줄부터 모두 쳐요. G와 달리 1번줄 1프렛을 검지로 눌러요'],
  ['E', 7, '7th', [0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0], '6번줄부터 모두 쳐요. E에서 4번줄 손가락만 떼면 돼요'],
  ['D', 7, '7th', [-1, -1, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3], '4번줄부터 쳐요. D에서 2번줄 손가락을 1프렛으로 옮겨요'],
  // m7
  ['A', 'm7', 'm7', [-1, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0], '5번줄부터 쳐요. Am에서 3번줄 손가락만 떼면 돼요'],
  ['E', 'm7', 'm7', [0, 2, 2, 0, 3, 0], [0, 2, 3, 0, 4, 0], '6번줄부터 모두 쳐요. Em에서 소지로 2번줄 3프렛을 더해요'],
  ['D', 'm7', 'm7', [-1, -1, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1], '4번줄부터 쳐요. 검지로 1·2번줄 1프렛을 함께 눌러요'],
  ['B', 'm7', 'm7', [-1, 2, 0, 2, 0, 2], [0, 1, 0, 2, 0, 3], '5번줄부터 쳐요. 2프렛 세 곳만 누르고 4·2번줄은 개방'],
  // maj7
  ['C', 'maj7', 'maj7', [-1, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0], '5번줄부터 쳐요. C에서 검지만 떼면 돼요'],
  ['G', 'maj7', 'maj7', [3, 2, 0, 0, 0, 2], [3, 2, 0, 0, 0, 1], '6번줄부터 모두 쳐요. G7에서 1번줄을 2프렛으로 옮겨요'],
  ['F', 'maj7', 'maj7', [-1, -1, 3, 2, 1, 0], [0, 0, 3, 2, 1, 0], '4번줄부터 쳐요. 약지·중지·검지가 계단 모양이에요'],
  ['D', 'maj7', 'maj7', [-1, -1, 0, 2, 2, 2], [0, 0, 0, 1, 2, 3], '4번줄부터 쳐요. 4·3·2번줄 2프렛을 나란히 눌러요'],
  ['A', 'maj7', 'maj7', [-1, 0, 2, 1, 2, 0], [0, 0, 2, 1, 3, 0], '5번줄부터 쳐요. 4번줄 2프렛, 3번줄 1프렛, 2번줄 2프렛'],
  // sus4
  ['D', 'sus4', 'sus4', [-1, -1, 0, 2, 3, 3], [0, 0, 0, 1, 3, 4], '4번줄부터 쳐요. D에서 1번줄을 3프렛(소지)으로 옮겨요'],
  ['A', 'sus4', 'sus4', [-1, 0, 2, 2, 3, 0], [0, 0, 1, 2, 3, 0], '5번줄부터 쳐요. A에서 2번줄 손가락을 3프렛으로 옮겨요'],
  ['E', 'sus4', 'sus4', [0, 2, 2, 2, 0, 0], [0, 2, 3, 4, 0, 0], '6번줄부터 모두 쳐요. 5·4·3번줄 2프렛을 나란히 눌러요'],
  // 바레
  ['F', 'maj', '바레', [1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1], '6번줄부터 모두 쳐요. 검지로 1프렛 전체를 눌러요(바레)'],
  ['B', 'min', '바레', [-1, 2, 4, 4, 3, 2], [0, 1, 3, 4, 2, 1], '5번줄부터 쳐요. 검지로 2프렛을 바레로 눌러요'],
  ['B', 'maj', '바레', [-1, 2, 4, 4, 4, 2], [0, 1, 2, 3, 4, 1], '5번줄부터 쳐요. 검지 바레 + 나머지 세 손가락이 4프렛에 나란히'],
  ['F', 'min', '바레', [1, 3, 3, 1, 1, 1], [1, 3, 4, 1, 1, 1], '6번줄부터 모두 쳐요. 검지 바레 + 약지·소지로 5·4번줄을 눌러요'],
  ['F', 'm7', '바레', [1, 3, 1, 1, 1, 1], [1, 3, 1, 1, 1, 1], '6번줄부터 모두 쳐요. Fm에서 약지를 떼고 검지 바레 + 약지로 5번줄만 눌러요'],
  ['F', '7', '바레', [1, 3, 1, 2, 1, 1], [1, 3, 1, 2, 1, 1], '6번줄부터 모두 쳐요. 검지 바레 + 약지(5번줄 3프렛) + 중지(3번줄 2프렛)'],
  ['F♯', 'm7', '바레', [2, 4, 2, 2, 2, 2], [1, 3, 1, 1, 1, 1], '6번줄부터 모두 쳐요. 검지로 2프렛 전체를 바레로 누르고 약지로 5번줄 4프렛을 눌러요'],
  ['B♭', 'maj', '바레', [-1, 1, 3, 3, 3, 1], [0, 1, 2, 3, 4, 1], '5번줄부터 쳐요. 검지로 5~1번줄 1프렛을 바레로 누르고 3프렛 세 줄을 나란히'],
]

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11]

// 구성음 표기: 코드 구성(3도, 5도, 7도 …)에 맞는 철자로 쓴다 (C7 → B♭, Fm → A♭)
export function spellChord(root, quality) {
  const r = LETTERS.indexOf(root[0])
  const rootPc = noteToPc(root)
  return QUALITY[quality].parts.map(([degree, semis]) => {
    const li = (r + degree) % 7
    const target = (rootPc + semis) % 12
    const diff = ((target - LETTER_PC[li] + 18) % 12) - 6
    return LETTERS[li] + (diff === 1 ? SHARP : diff === -1 ? FLAT : '')
  })
}

// 자주 쓰는 정도 (3 매우 · 2 보통 · 1 가끔)
// Hooktheory·McGill Billboard 같은 대중음악 코드 통계와 교습 사이트의 "자주 쓰는 오픈 코드" 목록을
// 참고해 정한 대략적인 우선순위다 (정확한 빈도가 아님).
const POPULARITY = {
  C: 3, A: 3, G: 3, E: 3, D: 3, Am: 3, Em: 3, Dm: 3,
  A7: 3, E7: 3, G7: 3, D7: 2, C7: 1,
  Am7: 2, Em7: 2, Dm7: 2, Bm7: 1,
  Cmaj7: 2, Gmaj7: 1, Fmaj7: 1, Dmaj7: 1, Amaj7: 1,
  Asus4: 2, Dsus4: 2, Esus4: 1,
  F: 3, Bm: 3, B: 2, Fm: 1, Fm7: 1, F7: 1, 'F♯m7': 1, 'B♭': 2,
}

export const CHORDS = RAW.map(([root, quality, type, frets, fingers, tip]) => ({
  name: root + QUALITY[quality].suffix,
  root,
  quality,
  type,
  frets,
  fingers,
  tip,
  notes: spellChord(root, quality),
  popularity: POPULARITY[root + QUALITY[quality].suffix],
}))

// 핵심: 자주 쓰는(★★★) 코드. 바레 코드는 따로 익히도록 뺀다
export const isCore = (c) => c.popularity === 3 && c.type !== '바레'
export const FILTERS = ['전체', '핵심', ...CHORD_TYPES]
export const stars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n)

export const chordsOfType = (type) =>
  type === '전체' ? CHORDS : type === '핵심' ? CHORDS.filter(isCore) : CHORDS.filter((c) => c.type === type)

// 실제로 소리 나는 피치 클래스 목록 (줄 순서)
export function soundedPcs(chord) {
  return chord.frets.map((f, i) => (f < 0 ? null : (STRING_OPEN_PC[6 - i] + f) % 12))
}

// 같은 손가락이 한 프렛에서 2줄 이상 누르면 바레. 없으면 null
// → { finger, fret, from, to }  (from/to 는 줄 인덱스 0~5, 6번줄=0)
export function findBarre(chord) {
  for (let finger = 1; finger <= 4; finger++) {
    const idx = chord.frets.map((f, i) => (chord.fingers[i] === finger && f > 0 ? i : -1)).filter((i) => i >= 0)
    if (idx.length < 2) continue
    const fret = chord.frets[idx[0]]
    if (idx.every((i) => chord.frets[i] === fret)) {
      return { finger, fret, from: idx[0], to: idx[idx.length - 1] }
    }
  }
  return null
}

export const notesLabel = (chord) => chord.notes.join(' · ')

// 손가락 번호별 색 (빨·주·노·초). 다이어그램 점, 안내 칩, 미니 다이어그램이 모두 같은 색을 쓴다
export const FINGERS = [
  { n: 1, name: '검지', color: '#FF5A5F' },
  { n: 2, name: '중지', color: '#FF9F43' },
  { n: 3, name: '약지', color: '#FFD93D' },
  { n: 4, name: '소지', color: '#4ADE80' },
]
export const FINGER_COLOR = Object.fromEntries(FINGERS.map((f) => [f.n, f.color]))
export const FINGER_TEXT = '#07060B'
