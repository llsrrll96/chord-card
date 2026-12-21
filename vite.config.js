import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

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

export default defineConfig({
  plugins: [react(), themeImagesPlugin()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    // Windows + Docker 볼륨에서 파일 변경 감지를 위해 polling 사용
    watch: { usePolling: true },
  },
  test: {
    environment: 'node',
  },
})
