// 테마: 배경 그림만 바뀌고 UI(카드·버튼·운지표 색)는 그대로다
export const THEMES = [
  { id: 'default', name: '기본', desc: '보라·청록 오로라가 있는 어두운 배경' },
  { id: 'ninja', name: '닌자 마을', desc: '지붕 너머로 해가 지는 노을, 흩날리는 나뭇잎' },
  { id: 'crayon', name: '크레용 낙서', desc: '밤색 도화지에 크레용으로 끄적인 별·하트·구름' },
]
export const THEME_KEY = 'chord-card:theme'
export const IMAGE_KEY = 'chord-card:theme-image'
export const MAX_IMAGE_SIDE = 1280

const ids = () => [...THEMES.map((t) => t.id), 'custom']

export function loadTheme(storage = globalThis.localStorage) {
  try {
    const id = storage.getItem(THEME_KEY)
    const image = storage.getItem(IMAGE_KEY)
    if (id === 'custom') return image ? 'custom' : 'default'
    if (ids().includes(id)) return id
  } catch {
    /* 저장소를 쓸 수 없는 환경 */
  }
  return 'default'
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
