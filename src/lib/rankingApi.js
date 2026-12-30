// 랭킹 API 호출 (브라우저). 실패해도 앱이 멈추지 않도록 항상 { ok, ... } 로 돌려준다.
const URL_PATH = '/api/ranking'
export const NICK_KEY = 'chord-card:nickname'

export const loadNickname = () => {
  try {
    return localStorage.getItem(NICK_KEY) ?? ''
  } catch {
    return ''
  }
}
export const saveNickname = (v) => {
  try {
    localStorage.setItem(NICK_KEY, v)
  } catch {
    /* 저장 불가(사생활 보호 모드 등)는 무시 */
  }
}

const ERROR_TEXT = {
  'storage-unavailable': '랭킹 저장소가 아직 연결되지 않았어요.',
  'bad-nickname': '닉네임은 1~10자, 글자·숫자·_ - . 만 쓸 수 있어요.',
  'rules-changed': '랭킹 규칙이 바뀌었어요. 순위표로 돌아가 다시 도전해 주세요.',
  'bad-time': '기록이 올바르지 않아요.',
  'bad-correct': '기록이 올바르지 않아요.',
  network: '서버에 연결할 수 없어요.',
}
export const errorText = (code) => ERROR_TEXT[code] ?? '요청을 처리하지 못했어요.'

async function call(url, init) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 8000)
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal })
    const type = res.headers.get('content-type') ?? ''
    // 정적 호스팅(SPA 폴백)은 /api 에도 HTML을 돌려주므로, JSON이 아니면 "서버 없음"으로 본다
    if (!type.includes('application/json')) return { ok: false, error: 'storage-unavailable' }
    const data = await res.json()
    return res.ok ? { ok: true, ...data } : { ok: false, error: data.error ?? 'unknown' }
  } catch {
    return { ok: false, error: 'network' }
  } finally {
    clearTimeout(timer)
  }
}

export const fetchRanking = (string) => call(`${URL_PATH}?string=${encodeURIComponent(string)}`)

export const submitRanking = ({ nickname, string, correct, timeMs, rules }) =>
  call(URL_PATH, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ nickname, string, correct, timeMs, rules }),
  })
