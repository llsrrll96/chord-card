import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { handleRanking } from './worker/ranking-api.js'
import { rulesFromEnv } from './src/lib/ranking.js'

// public/themes 안의 이미지 목록(themes/index.json)을 만든다.
// 정적 호스팅에서는 폴더 목록을 읽을 수 없어서, 개발 서버에서는 요청 때마다, 빌드할 때는 한 번 만들어 둔다.
const IMAGE_RE = /\.(jpe?g|png|webp)$/i
function listThemeImages(root) {
  const dir = join(root, 'public', 'themes')
  const out = []
  const walk = (d) => {
    let names = []
    try {
      names = readdirSync(d)
    } catch {
      return
    }
    for (const n of names) {
      const full = join(d, n)
      if (statSync(full).isDirectory()) walk(full)
      else if (IMAGE_RE.test(n)) out.push(relative(dir, full).split('\\').join('/'))
    }
  }
  walk(dir)
  return out.sort()
}
function themeImagesPlugin() {
  let root = process.cwd()
  return {
    name: 'theme-images-manifest',
    configResolved: (c) => (root = c.root),
    configureServer(server) {
      server.middlewares.use('/themes/index.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        res.end(JSON.stringify(listThemeImages(root)))
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'themes/index.json', source: JSON.stringify(listThemeImages(root)) })
    },
  }
}

// 개발·미리보기용 랭킹 API: 배포(Cloudflare KV)와 같은 코드를 쓰고, 저장만 .data/ranking.json 파일에 한다.
function rankingDevPlugin() {
  let file = ''
  let rules = rulesFromEnv({})
  const read = () => {
    try {
      return JSON.parse(readFileSync(file, 'utf8'))
    } catch {
      return {}
    }
  }
  const store = {
    get: async (key) => read()[key] ?? null,
    put: async (key, value) => {
      mkdirSync(join(file, '..'), { recursive: true })
      const all = read()
      all[key] = value
      writeFileSync(file, JSON.stringify(all, null, 2))
    },
  }
  const mount = (middlewares) =>
    middlewares.use('/api/ranking', async (req, res) => {
      const chunks = []
      for await (const c of req) chunks.push(c)
      const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
      const request = new Request(`http://localhost${req.originalUrl}`, {
        method: req.method,
        headers: { 'content-type': req.headers['content-type'] ?? 'application/json' },
        body: hasBody ? Buffer.concat(chunks) : undefined,
      })
      const r = await handleRanking(request, store, Date.now(), rules)
      res.statusCode = r.status
      r.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(await r.text())
    })
  return {
    name: 'ranking-dev-api',
    configResolved(c) {
      file = process.env.RANKING_FILE || join(c.root, '.data', 'ranking.json')
      // 셸 환경변수(docker compose 포함)와 .env 파일 모두에서 RANK_* 를 읽는다
      rules = rulesFromEnv({ ...loadEnv(c.mode, c.root, 'RANK_'), ...process.env })
    },
    configureServer(server) {
      mount(server.middlewares) // 값을 반환하면 Vite가 후처리 훅으로 오해하므로 반환하지 않는다
    },
    configurePreviewServer(server) {
      mount(server.middlewares)
    },
  }
}

export default defineConfig({
  plugins: [react(), themeImagesPlugin(), rankingDevPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Windows + Docker 볼륨에서 파일 변경 감지를 위해 polling 사용
    watch: { usePolling: true, ignored: ['**/.data/**'] },
  },
  test: {
    environment: 'node',
  },
})
