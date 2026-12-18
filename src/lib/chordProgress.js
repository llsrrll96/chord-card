import { CHORDS } from './chords.js'
import { shuffle } from './deck.js'

// 외운 정도는 브라우저(localStorage)에만 저장한다 (DB 없음)
//  memorized: { [코드이름]: true }   "외웠어요" / "아는 코드"
//  seen:      { [코드이름]: true }   상세·퀴즈에서 한 번이라도 본 코드
//  stats:     { [코드이름]: { right, wrong } }
export const STORAGE_KEY = 'chord-card:chords'
export const emptyProgress = () => ({ memorized: {}, seen: {}, stats: {} })

export function loadProgress(storage = globalThis.localStorage) {
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY))
    if (raw && typeof raw === 'object') {
      return { ...emptyProgress(), ...raw }
    }
  } catch {
    /* 저장된 값이 없거나 깨진 경우 */
  }
  return emptyProgress()
}

export function saveProgress(progress, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    /* 저장 실패(사생활 보호 모드 등)는 무시 */
  }
}

// 0 학습 전 · 1 연습 중 · 2 암기 완료
export function statusOf(name, p) {
  if (p.memorized[name]) return 2
  if (p.seen[name] || p.stats[name]) return 1
  return 0
}

export function setMemorized(p, name, value) {
  const memorized = { ...p.memorized }
  if (value) memorized[name] = true
  else delete memorized[name]
  return { ...p, memorized }
}

export function markSeen(p, name) {
  if (p.seen[name]) return p
  return { ...p, seen: { ...p.seen, [name]: true } }
}

export function recordAnswer(p, name, ok) {
  const prev = p.stats[name] ?? { right: 0, wrong: 0 }
  const next = { right: prev.right + (ok ? 1 : 0), wrong: prev.wrong + (ok ? 0 : 1) }
  return { ...p, seen: { ...p.seen, [name]: true }, stats: { ...p.stats, [name]: next } }
}

// 퀴즈에 나올 확률: 아직 못 외운 코드, 자주 쓰는 코드, 자주 틀린 코드를 더 자주
export function weightOf(name, p) {
  let w = p.memorized[name] ? 1 : 3
  w += (CHORDS.find((c) => c.name === name)?.popularity ?? 1) - 1 // 자주 쓰는 코드일수록 더
  const s = p.stats[name]
  if (s && s.wrong > s.right) w += 2
  return w
}

// 가중치대로 중복 없이 n개 뽑기
export function weightedSample(items, weightFn, n, rng = Math.random) {
  const pool = [...items]
  const out = []
  while (out.length < n && pool.length) {
    const total = pool.reduce((sum, it) => sum + weightFn(it), 0)
    let r = rng() * total
    let k = 0
    for (; k < pool.length - 1; k++) {
      r -= weightFn(pool[k])
      if (r < 0) break
    }
    out.push(pool.splice(k, 1)[0])
  }
  return out
}

export const MAX_QUIZ = 10

// 운지 → 이름 퀴즈. deckChords 에서 문제를 뽑고, 보기는 pool(현재 필터)에서 우선 채운다.
// → [{ chord, options: [이름 4개], answer }]
export function buildQuiz({ deckChords, pool = deckChords, progress = emptyProgress(), count = MAX_QUIZ, rng = Math.random }) {
  const n = Math.min(count, deckChords.length)
  const picked = weightedSample(deckChords, (c) => weightOf(c.name, progress), n, rng)
  const questions = picked.map((chord) => {
    const others = (list) => list.filter((c) => c.name !== chord.name).map((c) => c.name)
    let wrong = shuffle(others(pool), rng).slice(0, 3)
    if (wrong.length < 3) {
      const extra = shuffle(others(CHORDS), rng).filter((nm) => !wrong.includes(nm))
      wrong = [...wrong, ...extra].slice(0, 3)
    }
    return { chord, answer: chord.name, options: shuffle([chord.name, ...wrong], rng) }
  })
  return questions
}
