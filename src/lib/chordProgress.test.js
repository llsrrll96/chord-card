import { describe, it, expect } from 'vitest'
import {
  emptyProgress, statusOf, setMemorized, markSeen, recordAnswer, weightOf,
  weightedSample, buildQuiz, loadProgress, saveProgress, STORAGE_KEY,
} from './chordProgress.js'
import { CHORDS, chordsOfType } from './chords.js'

// 결정적인 난수
const seeded = (seed = 1) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

describe('진행 상태', () => {
  it('학습 전 → 연습 중 → 암기 완료', () => {
    let p = emptyProgress()
    expect(statusOf('A', p)).toBe(0)
    p = markSeen(p, 'A')
    expect(statusOf('A', p)).toBe(1)
    p = setMemorized(p, 'A', true)
    expect(statusOf('A', p)).toBe(2)
    p = setMemorized(p, 'A', false)
    expect(statusOf('A', p)).toBe(1)
  })

  it('답을 기록하면 통계와 seen 이 갱신되고 원본은 바뀌지 않는다', () => {
    const p0 = emptyProgress()
    const p1 = recordAnswer(p0, 'Am', false)
    const p2 = recordAnswer(p1, 'Am', true)
    expect(p0.stats).toEqual({})
    expect(p2.stats.Am).toEqual({ right: 1, wrong: 1 })
    expect(statusOf('Am', p2)).toBe(1)
  })

  it('localStorage 저장/불러오기 (깨진 값은 빈 상태)', () => {
    const store = {}
    const storage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v) }
    expect(loadProgress(storage)).toEqual(emptyProgress())
    saveProgress(setMemorized(emptyProgress(), 'G', true), storage)
    expect(loadProgress(storage).memorized).toEqual({ G: true })
    store[STORAGE_KEY] = '{깨짐'
    expect(loadProgress(storage)).toEqual(emptyProgress())
  })
})

describe('퀴즈 만들기', () => {
  it('가중치: 못 외운 3 / 외운 1, 자주 쓰는 정도(★−1) 가산, 자주 틀리면 +2', () => {
    let p = emptyProgress()
    expect(weightOf('A', p)).toBe(5) // ★★★: 3 + 2
    expect(weightOf('Esus4', p)).toBe(3) // ★☆☆: 3 + 0
    p = setMemorized(p, 'A', true)
    expect(weightOf('A', p)).toBe(3) // 외웠어도 ★★★ 라 가끔 더 나옴
    p = recordAnswer(recordAnswer(emptyProgress(), 'D', false), 'D', false)
    expect(weightOf('D', p)).toBe(7)
  })

  it('가중 추출은 중복 없이 n개', () => {
    const out = weightedSample([1, 2, 3, 4, 5], () => 1, 3, seeded(3))
    expect(out).toHaveLength(3)
    expect(new Set(out).size).toBe(3)
  })

  it('외운 코드는 덜 나온다 (통계)', () => {
    const items = ['a', 'b']
    const rng = seeded(7)
    let a = 0
    for (let i = 0; i < 2000; i++) if (weightedSample(items, (x) => (x === 'a' ? 1 : 3), 1, rng)[0] === 'a') a++
    expect(a / 2000).toBeGreaterThan(0.18)
    expect(a / 2000).toBeLessThan(0.32)
  })

  it('기본 8개: 8문제, 정답 중복 없음, 보기 4개(서로 다름, 정답 포함, 같은 목록에서)', () => {
    const deck = chordsOfType('기본')
    const quiz = buildQuiz({ deckChords: deck, rng: seeded(5) })
    expect(quiz).toHaveLength(8)
    expect(new Set(quiz.map((q) => q.answer)).size).toBe(8)
    const names = new Set(deck.map((c) => c.name))
    for (const q of quiz) {
      expect(q.options).toHaveLength(4)
      expect(new Set(q.options).size).toBe(4)
      expect(q.options).toContain(q.answer)
      q.options.forEach((o) => expect(names.has(o)).toBe(true))
    }
  })

  it('전체 20개는 최대 10문제', () => {
    expect(buildQuiz({ deckChords: CHORDS, rng: seeded(2) })).toHaveLength(10)
  })

  it('틀린 코드 1개만 다시 풀 때도 보기 4개 (전체 코드에서 보충)', () => {
    const one = [CHORDS[1]]
    const quiz = buildQuiz({ deckChords: one, pool: one, rng: seeded(9) })
    expect(quiz).toHaveLength(1)
    expect(new Set(quiz[0].options).size).toBe(4)
    expect(quiz[0].options).toContain('A')
  })
})
