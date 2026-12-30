// Cloudflare Worker 진입점. /api/* 요청만 여기로 오고(wrangler.jsonc의 run_worker_first),
// 나머지 정적 파일은 Cloudflare가 직접 내려 준다.
import { handleRanking, kvStore } from './ranking-api.js'
import { rulesFromEnv } from '../src/lib/ranking.js'

const json = (body, status) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/ranking') {
      // KV를 아직 연결하지 않은 배포에서는 화면에 "준비 중"으로 보이도록 503을 돌려준다
      if (!env.RANKING) return json({ error: 'storage-unavailable' }, 503)
      // 규칙은 wrangler.jsonc 의 vars(RANK_COUNT 등)에서 읽는다
      return handleRanking(request, kvStore(env.RANKING), Date.now(), rulesFromEnv(env))
    }
    if (pathname.startsWith('/api/')) return json({ error: 'not-found' }, 404)
    return env.ASSETS.fetch(request)
  },
}
