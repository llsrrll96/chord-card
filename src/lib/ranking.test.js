import { describe, it, expect } from 'vitest'
import {
  weekInfo,
  formatCountdown,
  scoreRun,
  qualifyRun,
  cleanNickname,
  upsertEntry,
  compareEntries,
  DEFAULT_RULES,
  sanitizeRules,
  rulesFromEnv,
  ruleTag,
  validateSubmission,
} from './ranking.js'

const RANK_RULES = DEFAULT_RULES

describe('weekInfo (월요일 00:00 KST 기준)', () => {
  const kst = (y, m, d, h = 0, min = 0) => Date.UTC(y, m - 1, d, h - 9, min)
  it('월요일 00:00 정각부터 새 주', () => {
    expect(weekInfo(kst(2026, 12, 28, 0, 0)).key).toBe('2026-12-28')
    expect(weekInfo(kst(2026, 12, 27, 23, 59)).key).toBe('2026-12-21')
  })
  it('같은 주 안에서는 키가 같다 (월~일)', () => {
    const keys = [28, 29, 30, 31].map((d) => weekInfo(kst(2026, 12, d, 12)).key)
    keys.push(weekInfo(kst(2027, 1, 3, 23, 59)).key)
    expect(new Set(keys)).toEqual(new Set(['2026-12-28']))
  })
  it('resetsAt = 다음 월요일 00:00 KST, 연도 경계도 정상', () => {
    const w = weekInfo(kst(2026, 12, 30, 9))
    expect(w.resetsAt).toBe(kst(2027, 1, 4, 0, 0))
    expect(weekInfo(w.resetsAt).key).toBe('2027-01-04')
  })
  it('UTC로는 아직 일요일이어도 KST 월요일이면 새 주', () => {
    // 2026-12-27 15:00 UTC = 12-28 00:00 KST
    expect(weekInfo(Date.UTC(2026, 11, 27, 15, 0)).key).toBe('2026-12-28')
    expect(weekInfo(Date.UTC(2026, 11, 27, 14, 59)).key).toBe('2026-12-21')
  })
})

describe('formatCountdown', () => {
  it('큰 단위 두 개까지', () => {
    expect(formatCountdown((3 * 24 + 4) * 3600e3 + 59 * 60e3)).toBe('3일 4시간')
    expect(formatCountdown(5 * 3600e3 + 12 * 60e3)).toBe('5시간 12분')
    expect(formatCountdown(12 * 60e3)).toBe('12분')
    expect(formatCountdown(-5)).toBe('0분')
  })
})

describe('scoreRun / qualifyRun', () => {
  it('반응 시간 합 + 못 맞힌 카드 × 5초', () => {
    const N = RANK_RULES.count
    const cardMs = Array(N).fill(2500)
    const s = scoreRun({ cardMs, correct: N - 2 })
    expect(s.timeMs).toBe(N * 2500)
    expect(s.misses).toBe(2)
    expect(s.totalMs).toBe(N * 2500 + 2 * RANK_RULES.penaltySec * 1000)
  })
  const N = RANK_RULES.count
  const base = { done: N, completed: true, stats: { correct: N, hinted: 0 } }
  it('통과 조건', () => {
    expect(qualifyRun(base).ok).toBe(true)
    expect(qualifyRun({ ...base, stats: { correct: RANK_RULES.minCorrect, hinted: 0 } }).ok).toBe(true)
  })
  it('탈락 사유', () => {
    expect(qualifyRun({ ...base, completed: false, done: 7 }).reason).toBe('incomplete')
    expect(qualifyRun({ ...base, stats: { correct: N, hinted: 1 } }).reason).toBe('hint')
    expect(qualifyRun({ ...base, stats: { correct: RANK_RULES.minCorrect - 1, hinted: 0 } }).reason).toBe('few-correct')
  })
})

describe('닉네임', () => {
  it('공백 정리, 한글·영문·숫자 허용', () => {
    expect(cleanNickname('  김  민수 ')).toBe('김 민수')
    expect(cleanNickname('Guitar_H.7')).toBe('Guitar_H.7')
  })
  it('빈 값·긴 값·특수문자 거부', () => {
    for (const bad of ['', '   ', 'a'.repeat(11), '<script>', 'a/b', null, 5]) expect(cleanNickname(bad)).toBe(null)
  })
})

describe('upsertEntry', () => {
  const e = (n, t, c = 20, d = 1) => ({ n, t, c, d })
  it('정답 수가 많은 쪽이 먼저, 정답 수가 같으면 시간이 빠른 쪽, 그래도 같으면 먼저 낸 쪽', () => {
    const list = [e('slow20', 90, 20, 5), e('fast18', 30, 18, 1), e('fast20', 60, 20, 4), e('tie20', 60, 20, 3), e('fast19', 40, 19, 2)]
    expect(list.sort(compareEntries).map((x) => x.n)).toEqual(['tie20', 'fast20', 'slow20', 'fast19', 'fast18'])
  })
  it('신규 등록과 순위', () => {
    const r = upsertEntry([e('a', 40), e('b', 60)], e('c', 50))
    expect(r.rank).toBe(2)
    expect(r.entries.map((x) => x.n)).toEqual(['a', 'c', 'b'])
  })
  it('정답이 더 많으면 더 느려도 내 기록이 갱신된다', () => {
    const r = upsertEntry([e('a', 40, 20), e('b', 30, 17)], e('B', 70, 19))
    expect(r.improved).toBe(true)
    expect(r.best).toMatchObject({ n: 'B', c: 19, t: 70 })
    expect(r.rank).toBe(2)
  })
  it('정답이 더 적으면 더 빨라도 기존 기록이 유지된다', () => {
    const r = upsertEntry([e('a', 40, 20), e('b', 60, 19)], e('B', 25, 17))
    expect(r.improved).toBe(false)
    expect(r.best.c).toBe(19)
  })
  it('느린 재도전은 무시하고 기존 기록 순위를 돌려준다', () => {
    const r = upsertEntry([e('a', 40), e('b', 60)], e('B', 90))
    expect(r.improved).toBe(false)
    expect(r.rank).toBe(2)
    expect(r.best.t).toBe(60)
  })
})

describe('규칙 설정 (환경변수)', () => {
  it('값이 없으면 기본값: 10장 · 10초 · 정답 8 이상 · +5초', () => {
    expect(rulesFromEnv({})).toMatchObject({ count: 10, seconds: 10, minCorrect: 8, penaltySec: 5 })
  })
  it('문자열 숫자를 읽고, 최소 정답을 안 주면 카드 수의 80%', () => {
    const r = rulesFromEnv({ RANK_COUNT: '20', RANK_SECONDS: '7', RANK_PENALTY_SEC: '3' })
    expect(r).toMatchObject({ count: 20, seconds: 7, minCorrect: 16, penaltySec: 3 })
    expect(rulesFromEnv({ RANK_COUNT: '5' }).minCorrect).toBe(4)
  })
  it('빈 문자열·잘못된 값·범위 밖은 기본값, 최소 정답은 카드 수를 넘지 못함', () => {
    expect(rulesFromEnv({ RANK_COUNT: '', RANK_SECONDS: 'abc', RANK_PENALTY_SEC: '-1' })).toMatchObject({ count: 10, seconds: 10, penaltySec: 5 })
    expect(rulesFromEnv({ RANK_COUNT: '0' }).count).toBe(10)
    expect(rulesFromEnv({ RANK_COUNT: '5', RANK_MIN_CORRECT: '9' }).minCorrect).toBe(5)
    expect(rulesFromEnv({ RANK_COUNT: '101' }).count).toBe(10)
    expect(rulesFromEnv({ RANK_COUNT: '10.5' }).count).toBe(10)
  })
  it('서버 응답으로 받은 규칙도 같은 검사를 거친다', () => {
    expect(sanitizeRules({ count: 'x', seconds: 3 })).toMatchObject({ count: 10, seconds: 3 })
    expect(sanitizeRules(undefined).count).toBe(10)
  })
  it('규칙 표지: 장수×제한시간', () => {
    expect(ruleTag(DEFAULT_RULES)).toBe('10x10')
    expect(ruleTag(sanitizeRules({ count: 5, seconds: 7 }))).toBe('5x7')
  })
  it('다른 규칙으로 계산·검증한다', () => {
    const r = sanitizeRules({ count: 5, seconds: 7, minCorrect: 4, penaltySec: 2 })
    expect(scoreRun({ cardMs: [1000, 1000, 1000, 1000, 1000], correct: 4, rules: r }).totalMs).toBe(5000 + 2000)
    expect(qualifyRun({ done: 5, completed: true, stats: { correct: 4, hinted: 0 } }, r).ok).toBe(true)
    expect(qualifyRun({ done: 10, completed: true, stats: { correct: 10, hinted: 0 } }, r).reason).toBe('incomplete')
    const body = { nickname: 'a', string: '6', correct: 4, timeMs: 6000, rules: '5x7' }
    expect(validateSubmission(body, 1, r).entry.t).toBe(6000 + 2000)
    expect(validateSubmission({ ...body, timeMs: 5 * 7000 + 1 }, 1, r).error).toBe('bad-time')
    expect(validateSubmission({ ...body, rules: '10x10' }, 1, r).error).toBe('rules-changed')
  })
})
