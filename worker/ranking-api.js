// 주간 랭킹 API. 저장소(store)만 바꿔 끼우면 어디서든 돈다.
//   · 배포: Cloudflare KV   · 개발(vite): .data/ranking.json 파일   · 테스트: Map
// 저장 형태: 주(월요일 날짜) × 줄(6/5/both)마다 JSON 한 덩어리  →  key "rank:2026-12-28:6"
import {
  DEFAULT_RULES,
  KEEP_SECONDS,
  MAX_ENTRIES,
  RANK_STRINGS,
  TOP_N,
  ruleTag,
  upsertEntry,
  validateSubmission,
  weekInfo,
} from '../src/lib/ranking.js'

const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS })

// 규칙(장수×제한시간)이 다르면 파일도 다르다: rank:<주 월요일>:<줄>:<장수>x<초>
export const rankKey = (week, string, rules = DEFAULT_RULES) => `rank:${week}:${string}:${ruleTag(rules)}`

// Cloudflare KV를 store 모양으로 감싼다
export const kvStore = (kv) => ({
  get: (key) => kv.get(key, 'json'),
  put: (key, value, ttlSec) => kv.put(key, JSON.stringify(value), { expirationTtl: ttlSec }),
})

export async function handleRanking(request, store, now = Date.now(), rules = DEFAULT_RULES) {
  const url = new URL(request.url)
  if (url.pathname !== '/api/ranking') return reply({ error: 'not-found' }, 404)
  const week = weekInfo(now)

  if (request.method === 'GET') {
    const string = url.searchParams.get('string')
    if (!RANK_STRINGS.includes(string)) return reply({ error: 'bad-string' }, 400)
    const data = (await store.get(rankKey(week.key, string, rules))) ?? { entries: [] }
    return reply({
      week: week.key,
      resetsAt: week.resetsAt,
      string,
      rules,
      total: data.entries.length,
      entries: data.entries.slice(0, TOP_N),
    })
  }

  if (request.method === 'POST') {
    const text = await request.text()
    if (text.length > 2000) return reply({ error: 'too-large' }, 413)
    let body
    try {
      body = JSON.parse(text)
    } catch {
      return reply({ error: 'bad-request' }, 400)
    }
    const v = validateSubmission(body, now, rules)
    if (v.error) return reply({ error: v.error }, v.error === 'rules-changed' ? 409 : 400)

    const key = rankKey(week.key, v.string, rules)
    const data = (await store.get(key)) ?? { entries: [] }
    const r = upsertEntry(data.entries, v.entry)
    if (r.improved) await store.put(key, { entries: r.entries.slice(0, MAX_ENTRIES) }, KEEP_SECONDS)
    return reply({
      ok: true,
      week: week.key,
      resetsAt: week.resetsAt,
      string: v.string,
      improved: r.improved,
      rank: r.rank,
      total: r.total,
      best: r.best,
    })
  }

  return reply({ error: 'method-not-allowed' }, 405)
}
