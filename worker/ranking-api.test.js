import { describe, it, expect } from 'vitest'
import { handleRanking, rankKey } from './ranking-api.js'
import { weekInfo, DEFAULT_RULES, sanitizeRules, ruleTag } from '../src/lib/ranking.js'

const RANK_RULES = DEFAULT_RULES

const memStore = () => {
  const m = new Map()
  return {
    m,
    get: async (k) => (m.has(k) ? structuredClone(m.get(k)) : null),
    put: async (k, v) => void m.set(k, structuredClone(v)),
  }
}
const NOW = Date.UTC(2026, 11, 29, 3, 0) // 2026-12-29 화요일 12:00 KST
const get = (store, string, now = NOW, rules = DEFAULT_RULES) =>
  handleRanking(new Request(`http://x/api/ranking?string=${string}`), store, now, rules).then((r) => r.json())
const post = (store, body, now = NOW, rules = DEFAULT_RULES) =>
  handleRanking(new Request('http://x/api/ranking', { method: 'POST', body: JSON.stringify(body) }), store, now, rules)
const N = RANK_RULES.count
const run = (n, t, c = N, string = '6', rules = DEFAULT_RULES) => ({ nickname: n, string, correct: c, timeMs: t, rules: ruleTag(rules) })

describe('랭킹 API', () => {
  it('비어 있으면 빈 목록', async () => {
    const d = await get(memStore(), '6')
    expect(d.entries).toEqual([])
    expect(d.week).toBe('2026-12-28')
    expect(d.rules).toMatchObject({ count: 10, seconds: 10, minCorrect: 8, penaltySec: 5 })
  })

  it('규칙을 바꾸면 순위표가 따로 시작되고, 낡은 규칙으로 보낸 기록은 409', async () => {
    const s = memStore()
    await post(s, run('민수', 50000))
    const r5 = sanitizeRules({ count: 5, seconds: 7 })
    expect((await get(s, '6', NOW, r5)).entries).toEqual([]) // 10장 기록은 5장 판에 안 섞인다
    expect((await get(s, '6', NOW, r5)).rules.count).toBe(5)
    const stale = await post(s, run('지영', 20000, 5), NOW, r5) // 화면은 아직 10x10 규칙
    expect(stale.status).toBe(409)
    expect((await stale.json()).error).toBe('rules-changed')
    const fresh = await post(s, run('지영', 20000, 5, '6', r5), NOW, r5)
    expect((await fresh.json()).rank).toBe(1)
    expect((await get(s, '6')).entries.map((e) => e.n)).toEqual(['민수'])
    expect([...s.m.keys()].sort()).toEqual(['rank:2026-12-28:6:10x10', 'rank:2026-12-28:6:5x7'])
  })

  it('등록 → 빠른 순으로 정렬, 순위 반환', async () => {
    const s = memStore()
    expect((await (await post(s, run('민수', 60000))).json()).rank).toBe(1)
    expect((await (await post(s, run('지영', 50000))).json()).rank).toBe(1)
    const r = await (await post(s, run('철수', 55000))).json()
    expect(r.rank).toBe(2)
    expect(r.total).toBe(3)
    const d = await get(s, '6')
    expect(d.entries.map((e) => e.n)).toEqual(['지영', '철수', '민수'])
  })

  it('정답 수가 많은 사람이 시간이 느려도 위에 선다', async () => {
    const s = memStore()
    await post(s, run('빠른8', 20000, 8))
    await post(s, run('느린10', 95000, 10))
    await post(s, run('중간9', 45000, 9))
    await post(s, run('빠른10', 20000, 10))
    const d = await get(s, '6')
    expect(d.entries.map((e) => `${e.n}:${e.c}`)).toEqual(['빠른10:10', '느린10:10', '중간9:9', '빠른8:8'])
  })

  it('오답은 초가 더해진다 (정답 8/10 → +10초)', async () => {
    const s = memStore()
    const r = await (await post(s, run('민수', 40000, 8))).json()
    expect(r.best.t).toBe(40000 + 2 * RANK_RULES.penaltySec * 1000)
  })

  it('같은 닉네임은 더 빠를 때만 갱신 (대소문자 무시)', async () => {
    const s = memStore()
    await post(s, run('Kim', 50000))
    const slower = await (await post(s, run('kim', 70000))).json()
    expect(slower.improved).toBe(false)
    expect(slower.best.t).toBe(50000)
    const faster = await (await post(s, run('KIM', 45000))).json()
    expect(faster.improved).toBe(true)
    expect((await get(s, '6')).entries).toHaveLength(1)
  })

  it('줄마다 따로 저장된다', async () => {
    const s = memStore()
    await post(s, run('민수', 50000, N, '6'))
    await post(s, run('민수', 80000, N, '5'))
    expect((await get(s, '6')).entries[0].t).toBe(50000)
    expect((await get(s, '5')).entries[0].t).toBe(80000)
    expect((await get(s, 'both')).entries).toEqual([])
  })

  it('다음 주 월요일 00:00(KST)에 새 파일로 넘어가 초기화된다', async () => {
    const s = memStore()
    await post(s, run('민수', 50000))
    const w = weekInfo(NOW)
    expect(w.resetsAt).toBe(Date.UTC(2027, 0, 3, 15, 0)) // 2027-01-04 00:00 KST
    expect((await get(s, '6', w.resetsAt - 1)).entries).toHaveLength(1)
    expect((await get(s, '6', w.resetsAt)).entries).toHaveLength(0)
    expect(s.m.has(rankKey('2026-12-28', '6'))).toBe(true)
    expect([...s.m.keys()]).toEqual(['rank:2026-12-28:6:10x10'])
  })

  it.each([
    ['정답이 기준 미만', run('민수', 50000, RANK_RULES.minCorrect - 1)],
    ['정답이 카드 수 초과', run('민수', 50000, N + 1)],
    ['너무 빠른 시간', run('민수', 1000)],
    ['제한 시간 초과', run('민수', N * 10000 + 1)],
    ['빈 닉네임', run('   ', 50000)],
    ['긴 닉네임', run('가나다라마바사아자차카', 50000)],
    ['태그 문자', run('<b>x</b>', 50000)],
    ['잘못된 줄', run('민수', 50000, N, '4')],
    ['문자열 시간', { ...run('민수', 50000), timeMs: '50000' }],
  ])('거부: %s', async (_name, body) => {
    const s = memStore()
    const res = await post(s, body)
    expect(res.status).toBe(400)
    expect(s.m.size).toBe(0)
  })

  it('잘못된 요청', async () => {
    const s = memStore()
    expect((await handleRanking(new Request('http://x/api/ranking?string=7'), s, NOW)).status).toBe(400)
    expect((await handleRanking(new Request('http://x/api/ranking', { method: 'POST', body: 'x' }), s, NOW)).status).toBe(400)
    expect((await handleRanking(new Request('http://x/api/ranking', { method: 'DELETE' }), s, NOW)).status).toBe(405)
    expect((await handleRanking(new Request('http://x/api/other'), s, NOW)).status).toBe(404)
  })
})
