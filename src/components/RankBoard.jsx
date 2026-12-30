import { useEffect, useState } from 'react'
import { IconTrophy, IconRefresh, IconArrowRight } from './Icons.jsx'
import { fetchRanking, errorText, loadNickname } from '../lib/rankingApi.js'
import {
  RANK_STRINGS,
  STRING_LABEL,
  formatCountdown,
  formatTotal,
  sanitizeRules,
  weekInfo,
} from '../lib/ranking.js'

const SHOW = 20

export default function RankBoard({ string, onString, refreshKey, rules, onRules, onStart }) {
  const [state, setState] = useState({ status: 'loading', entries: [] })
  const [tick, setTick] = useState(0)
  const me = loadNickname().trim().toLowerCase()

  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, status: 'loading' }))
    fetchRanking(string).then((r) => {
      if (!alive) return
      if (r.ok && r.rules) onRules(sanitizeRules(r.rules)) // 서버의 현재 규칙을 따른다
      setState(r.ok ? { status: 'ok', entries: r.entries, total: r.total } : { status: 'error', entries: [], error: r.error })
    })
    return () => {
      alive = false
    }
    }, [string, refreshKey, tick])

  const { resetsAt } = weekInfo()
  const left = formatCountdown(resetsAt - Date.now())
  const rows = state.entries.map((e, i) => ({ ...e, rank: i + 1, mine: e.n.toLowerCase() === me }))
  const shown = rows.slice(0, SHOW)
  const mineBeyond = rows.slice(SHOW).find((r) => r.mine)

  const row = (r) => (
    <li key={r.n} className={`rk-row ${r.mine ? 'me' : ''} ${r.rank <= 3 ? `top top${r.rank}` : ''}`}>
      <span className="rk-rank mono">{r.rank}</span>
      <span className="rk-name">{r.n}</span>
      <span className="rk-acc mono">
        {r.c}/{rules.count}
      </span>
      <strong className="rk-time mono">{formatTotal(r.t)}</strong>
    </li>
  )

  return (
    <section className="panel rk">
      <div className="setup-head">
        <span className="logo">
          <IconTrophy />
        </span>
        <div>
          <h2>주간 랭킹</h2>
          <p>지판 누르기 · 정답 많은 순 → 빠른 순</p>
        </div>
      </div>

      <ul className="rk-rules" aria-label="랭킹 규칙">
        <li>전체 음</li>
        <li>{rules.count}장</li>
        <li>장당 {rules.seconds}초</li>
        <li>힌트 없음</li>
      </ul>

      <div className="seg seg-3 rk-seg" role="tablist" aria-label="줄 선택">
        {RANK_STRINGS.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={string === s}
            className={string === s ? 'on' : ''}
            onClick={() => onString(s)}
          >
            <strong>{STRING_LABEL[s]}</strong>
          </button>
        ))}
      </div>

      <div className="rk-meta">
        <span>매주 월요일 00:00 초기화 · {left} 남음</span>
        <button type="button" className="rk-refresh" aria-label="새로고침" onClick={() => setTick((n) => n + 1)}>
          <IconRefresh />
        </button>
      </div>

      {state.status === 'loading' && <p className="rk-empty">불러오는 중…</p>}
      {state.status === 'error' && (
        <p className="rk-empty rk-err" role="alert">
          {errorText(state.error)}
          <small>그래도 도전해서 내 기록은 확인할 수 있어요.</small>
        </p>
      )}
      {state.status === 'ok' && rows.length === 0 && (
        <p className="rk-empty">이번 주 첫 기록의 주인공이 되어 보세요!</p>
      )}
      {state.status === 'ok' && rows.length > 0 && (
        <ol className="rk-list" aria-label={`${STRING_LABEL[string]} 순위`}>
          {shown.map(row)}
          {mineBeyond && (
            <>
              <li className="rk-gap" aria-hidden="true">
                ⋯
              </li>
              {row(mineBeyond)}
            </>
          )}
        </ol>
      )}

      <button type="button" className="primary rk-go" onClick={onStart}>
        {STRING_LABEL[string]} 도전하기 <IconArrowRight />
      </button>

      <details className="rk-howto">
        <summary>기록은 어떻게 계산돼요?</summary>
        <p>
          순위는 <b>정답을 많이 맞힌 순</b>으로 먼저 정하고, 정답 수가 같으면 <b>시간이 빠른 순</b>이에요.
          시간은 카드마다 누르는 데 걸린 시간의 합에 오답·시간 초과·건너뛴 카드 1장마다{' '}
          <b>+{rules.penaltySec}초</b>를 더한 값이에요. 정답이 <b>{rules.minCorrect}장 이상</b>이어야
          기록되고, 끝까지 마쳐야 해요. 닉네임 하나당 가장 좋은 기록 하나만 남아요.
        </p>
      </details>
    </section>
  )
}
