// 주간 랭킹: 규칙 · 주(週) 계산 · 점수 · 검증 · 순위 갱신.
// 브라우저와 Worker(서버)가 같은 코드를 쓰도록 의존성 없는 순수 함수로만 둔다.

// ───────── 랭킹 규칙 ─────────
// 기본값. 서버(Worker)의 환경변수 RANK_COUNT / RANK_SECONDS / RANK_MIN_CORRECT / RANK_PENALTY_SEC 로 바꿀 수 있고,
// 화면은 서버가 알려 주는 값을 그대로 따른다. (음 종류·연습 방식은 고정)
export const DEFAULT_RULES = {
  practice: 'fretboard', // 지판 누르기
  noteSet: 'full', // 음 종류: 전체(기본음 + 샵 + 플랫)
  count: 10, // 카드 10장
  seconds: 10, // 카드당 제한 시간 10초
  minCorrect: 8, // 정답이 이 개수 이상이어야 기록 (기본: 카드 수의 80%)
  penaltySec: 5, // 오답 · 시간 초과 · 건너뜀 1건당 더해지는 초
}
const BOUNDS = { count: [1, 100], seconds: [1, 60], minCorrect: [1, 100], penaltySec: [0, 60] }

// 값이 숫자가 아니거나 범위를 벗어나면 기본값으로 되돌린다. (서버 환경변수·서버 응답 둘 다 이걸로 걸러 쓴다)
export function sanitizeRules(raw = {}) {
  const pick = (key, fallback) => {
    const n = typeof raw[key] === 'string' && raw[key].trim() === '' ? NaN : Number(raw[key])
    const [min, max] = BOUNDS[key]
    return Number.isInteger(n) && n >= min && n <= max ? n : fallback
  }
  const count = pick('count', DEFAULT_RULES.count)
  // 최소 정답을 따로 안 정하면 카드 수의 80%, 정했더라도 카드 수를 넘을 수는 없다
  const minCorrect = Math.min(count, pick('minCorrect', Math.ceil(count * 0.8)))
  return {
    ...DEFAULT_RULES,
    count,
    seconds: pick('seconds', DEFAULT_RULES.seconds),
    minCorrect,
    penaltySec: pick('penaltySec', DEFAULT_RULES.penaltySec),
  }
}
export const rulesFromEnv = (env = {}) =>
  sanitizeRules({
    count: env.RANK_COUNT,
    seconds: env.RANK_SECONDS,
    minCorrect: env.RANK_MIN_CORRECT,
    penaltySec: env.RANK_PENALTY_SEC,
  })

// 순위표를 가르는 규칙 표지: 장수·제한 시간이 다르면 다른 순위표(다른 파일)를 쓴다
export const ruleTag = (rules) => `${rules.count}x${rules.seconds}`
export const RANK_STRINGS = ['6', '5', 'both']
export const STRING_LABEL = { 6: '6번줄', 5: '5번줄', both: '둘 다' }
export const NICK_MAX = 10
export const TOP_N = 50 // 화면에 내려 주는 순위 수
export const MAX_ENTRIES = 200 // 한 파일에 보관하는 최대 기록 수
export const MIN_CARD_MS = 250 // 정답 한 장에 이보다 빠를 수는 없다(조작 방지용 하한)
export const KEEP_SECONDS = 60 * 60 * 24 * 21 // 지난 주 파일은 3주 뒤 자동 삭제

// ───────── 주(週) 계산: 월요일 00:00(한국 시간)에 초기화 ─────────
const HOUR = 3600 * 1000
const DAY = 24 * HOUR
const KST = 9 * HOUR

export function weekInfo(now = Date.now()) {
  const kstDay = Math.floor((now + KST) / DAY) // 1970-01-01(목)부터 센 날짜 번호
  const mondayDay = kstDay - ((kstDay + 3) % 7) // 목요일이 0일째 → 월요일로 되돌리기
  const startsAt = mondayDay * DAY - KST
  return {
    key: new Date(mondayDay * DAY).toISOString().slice(0, 10), // 그 주 월요일 날짜
    startsAt,
    resetsAt: startsAt + 7 * DAY,
  }
}

// 초기화까지 남은 시간: "3일 4시간" / "5시간 12분" / "12분"
export function formatCountdown(ms) {
  const m = Math.max(0, Math.floor(ms / 60000))
  const d = Math.floor(m / 1440)
  const h = Math.floor((m % 1440) / 60)
  const min = m % 60
  if (d > 0) return `${d}일 ${h}시간`
  if (h > 0) return `${h}시간 ${min}분`
  return `${min}분`
}

// ───────── 점수 ─────────
// 기록(t) = 카드별 반응 시간의 합 + (정답이 아닌 카드 수 × 패널티 초). 순위는 정답 수가 먼저, 시간은 그다음.
export function scoreRun({ cardMs, correct, rules = DEFAULT_RULES }) {
  const timeMs = Math.round(cardMs.reduce((a, b) => a + b, 0))
  const misses = Math.max(0, rules.count - correct)
  const penaltyMs = misses * rules.penaltySec * 1000
  return { timeMs, misses, penaltyMs, totalMs: timeMs + penaltyMs, correct }
}

// 한 판이 기록 대상인지: 끝까지 했고, 힌트를 안 썼고, 정답이 기준 이상
export function qualifyRun({ done, completed, stats }, rules = DEFAULT_RULES) {
  if (!completed || done !== rules.count) return { ok: false, reason: 'incomplete' }
  if (stats.hinted > 0) return { ok: false, reason: 'hint' }
  if (stats.correct < rules.minCorrect) return { ok: false, reason: 'few-correct' }
  return { ok: true }
}

export const formatTotal = (ms) => `${(ms / 1000).toFixed(1)}초`

// ───────── 서버 검증 ─────────
export function cleanNickname(raw) {
  if (typeof raw !== 'string') return null
  const nick = raw.normalize('NFC').replace(/\s+/g, ' ').trim()
  const len = Array.from(nick).length
  if (len < 1 || len > NICK_MAX) return null
  if (!/^[\p{L}\p{N}_\-. ]+$/u.test(nick)) return null // 글자·숫자·_ - . 공백만
  return nick
}

// 클라이언트가 보낸 값을 믿지 않고 합계는 서버가 다시 계산한다
export function validateSubmission(body, now = Date.now(), rules = DEFAULT_RULES) {
  if (!body || typeof body !== 'object') return { error: 'bad-request' }
  const nickname = cleanNickname(body.nickname)
  if (!nickname) return { error: 'bad-nickname' }
  const string = String(body.string)
  if (!RANK_STRINGS.includes(string)) return { error: 'bad-string' }
  // 화면이 알고 있는 규칙과 서버 규칙이 다르면(그 사이에 바뀜) 엉뚱한 순위표에 들어가지 않게 막는다
  if (body.rules !== ruleTag(rules)) return { error: 'rules-changed' }
  const { count, minCorrect, seconds } = rules
  const correct = body.correct
  if (!Number.isInteger(correct) || correct < minCorrect || correct > count) return { error: 'bad-correct' }
  const timeMs = body.timeMs
  if (!Number.isFinite(timeMs)) return { error: 'bad-time' }
  const floor = correct * MIN_CARD_MS
  const ceil = count * seconds * 1000
  if (timeMs < floor || timeMs > ceil) return { error: 'bad-time' }
  const { totalMs } = scoreRun({ cardMs: [timeMs], correct, rules })
  return { entry: { n: nickname, t: totalMs, c: correct, d: now }, string }
}

// ───────── 순위 ─────────
// 1) 정답이 많은 쪽 먼저 → 2) 정답 수가 같으면 시간(t)이 빠른 쪽 → 3) 그래도 같으면 먼저 낸 쪽
// (정답 수가 같으면 패널티도 같으므로, 2)는 사실상 누른 시간이 빠른 순이다)
export const compareEntries = (a, b) => b.c - a.c || a.t - b.t || a.d - b.d

const sameNick = (a, b) => a.n.toLowerCase() === b.n.toLowerCase()

// 한 닉네임당 최고 기록 하나만 남긴다.
export function upsertEntry(entries, entry) {
  const list = Array.isArray(entries) ? entries : []
  const prev = list.find((e) => sameNick(e, entry))
  const improved = !prev || compareEntries(entry, prev) < 0
  const kept = improved ? [...list.filter((e) => !sameNick(e, entry)), entry] : [...list]
  kept.sort(compareEntries)
  const mine = improved ? entry : prev
  return {
    entries: kept,
    improved,
    best: mine,
    rank: kept.findIndex((e) => sameNick(e, mine)) + 1,
    total: kept.length,
  }
}
