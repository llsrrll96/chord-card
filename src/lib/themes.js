// 테마: 배경 그림만 바뀌고 UI(카드·버튼·운지표 색)는 그대로다
export const THEMES = [
  { id: 'winter', name: '겨울', desc: '눈 내리는 밤, 눈 쌓인 얼음빛 버튼' },
  { id: 'default', name: '오로라', desc: '보라·청록 오로라가 있는 어두운 배경' },
  { id: 'ninja', name: '닌자 마을', desc: '지붕 너머로 해가 지는 노을, 흩날리는 나뭇잎' },
  { id: 'crayon', name: '크레용 낙서', desc: '밤색 도화지에 크레용으로 끄적인 별·하트·구름' },
  // 아래 둘은 사용자가 public/themes/ 폴더에 직접 넣은 이미지를 배경으로 쓴다 (file = 파일 이름, 확장자 제외)
  { id: 'naruto', name: '나루토', desc: '내가 넣은 이미지', file: 'naruto' },
  { id: 'jjanggu', name: '짱구', desc: '내가 넣은 이미지', file: 'jjanggu' },
]
export const themeById = (id) => THEMES.find((t) => t.id === id)
export const isFileTheme = (id) => Boolean(themeById(id)?.file)
export const themeImageHint = (file) => `public/themes/${file}/ 폴더에 이미지를 넣어 주세요`

// manifest(public/themes 안 이미지 경로 목록)에서 테마 하나에 속한 이미지를 고른다.
//  - public/themes/<file>/아무이름.jpg   (폴더, 여러 장 가능)
//  - public/themes/<file>.jpg, <file>2.png …   (파일 이름이 <file> 로 시작)
export function imagesForTheme(file, manifest, base = '/') {
  const key = file.toLowerCase()
  return manifest
    .filter((path) => {
      const parts = path.split('/')
      if (parts.length > 1) return parts[0].toLowerCase() === key
      return parts[0].toLowerCase().startsWith(key)
    })
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((path) => `${base}themes/${path.split('/').map(encodeURIComponent).join('/')}`)
}

export const DEFAULT_THEME = 'winter' // 처음 열었을 때(저장된 선택이 없을 때)의 테마
export const THEME_KEY = 'chord-card:theme'
export const IMAGE_KEY = 'chord-card:theme-image'
export const MAX_IMAGE_SIDE = 1280

const ids = () => [...THEMES.map((t) => t.id), 'custom']

export function loadTheme(storage = globalThis.localStorage) {
  try {
    const id = storage.getItem(THEME_KEY)
    const image = storage.getItem(IMAGE_KEY)
    if (id === 'custom') return image ? 'custom' : DEFAULT_THEME
    if (ids().includes(id)) return id
  } catch {
    /* 저장소를 쓸 수 없는 환경 */
  }
  return DEFAULT_THEME
}

export function saveTheme(id, storage = globalThis.localStorage) {
  try {
    storage.setItem(THEME_KEY, id)
    return true
  } catch {
    return false
  }
}

export const loadImage = (storage = globalThis.localStorage) => {
  try {
    return storage.getItem(IMAGE_KEY)
  } catch {
    return null
  }
}

export function saveImage(dataUrl, storage = globalThis.localStorage) {
  try {
    if (dataUrl) storage.setItem(IMAGE_KEY, dataUrl)
    else storage.removeItem(IMAGE_KEY)
    return true
  } catch {
    return false // 용량 초과 등
  }
}

// 긴 변이 max 를 넘지 않게 줄인 크기 (확대는 하지 않는다)
export function fitSize(w, h, max = MAX_IMAGE_SIDE) {
  const scale = Math.min(1, max / Math.max(w, h))
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) }
}

// 사용자가 고른 이미지 파일 → 줄인 JPEG dataURL (이 기기 안에서만 처리, 서버로 보내지 않는다)
export async function fileToDataUrl(file) {
  if (!file || !file.type.startsWith('image/')) throw new Error('이미지 파일만 고를 수 있어요')
  const bmp = await createImageBitmap(file)
  const { width, height } = fitSize(bmp.width, bmp.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d').drawImage(bmp, 0, 0, width, height)
  bmp.close?.()
  return canvas.toDataURL('image/jpeg', 0.8)
}

// 이미지 목록 불러오기. 실패하면 빈 목록 (SPA 설정 때문에 없는 경로는 html 이 와서 JSON 해석에 실패한다)
export async function loadThemeManifest() {
  const base = import.meta.env?.BASE_URL ?? '/'
  try {
    const res = await fetch(`${base}themes/index.json`, { cache: 'no-store' })
    const list = await res.json()
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

// 테마별로 고른 이미지 기억
export const PICK_KEY = (id) => `chord-card:theme-pick:${id}`
export function loadPick(id, urls, storage = globalThis.localStorage) {
  try {
    const saved = storage.getItem(PICK_KEY(id))
    if (saved && urls.includes(saved)) return saved
  } catch {
    /* 무시 */
  }
  return urls[0] ?? null
}
export function savePick(id, url, storage = globalThis.localStorage) {
  try {
    storage.setItem(PICK_KEY(id), url)
  } catch {
    /* 무시 */
  }
}
