import { useState } from 'react'
import { IconCheck, IconReplay, IconTrophy } from './Icons.jsx'
import { errorText, loadNickname, saveNickname, submitRanking } from '../lib/rankingApi.js'
import {
  NICK_MAX,
  STRING_LABEL,
  cleanNickname,
  formatTotal,
  qualifyRun,
  ruleTag,
  scoreRun,
} from '../lib/ranking.js'

const whyText = (reason, rules) =>
  ({
    incomplete: `${rules.count}장을 끝까지 마쳐야 기록돼요.`,
    hint: '힌트를 쓰면 기록되지 않아요.',
    'few-correct': `정답이 ${rules.minCorrect}장 이상이어야 기록돼요.`,
  })[reason]

export default function RankResult({ result, string, rules, onAgain, onBoard }) {
  const { stats, cardMs, done } = result
  const q = qualifyRun(result, rules)
  const score = scoreRun({ cardMs, correct: stats.correct, rules })
  const [nick, setNick] = useState(loadNickname)
  const [phase, setPhase] = useState('idle') // idle | sending | done
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(null)

  const clean = cleanNickname(nick)
  const submit = async (e) => {
    e.preventDefault()
    if (!clean || phase !== 'idle') return
    setPhase('sending')
    setError('')
    const r = await submitRanking({ nickname: clean, string, correct: stats.correct, timeMs: score.timeMs, rules: ruleTag(rules) })
    if (!r.ok) {
      setError(errorText(r.error))
      setPhase('idle')
      return
    }
    saveNickname(clean)
    setSaved(r)
    setPhase('done')
  }

  return (
    <section className="panel done rk-result">
      <div className="done-icon">{q.ok ? <IconTrophy /> : <IconCheck />}</div>
      <h2>{q.ok ? formatTotal(score.totalMs) : '도전 끝!'}</h2>
      <p>
        {STRING_LABEL[string]} · {done}장 중 정답 {stats.correct}장
      </p>

      <div className="stats">
        <div className="stat">
          <strong>{stats.correct}/{rules.count}</strong>
          <span>정답</span>
        </div>
        <div className="stat">
          <strong>{formatTotal(score.timeMs)}</strong>
          <span>누른 시간</span>
        </div>
        <div className="stat">
          <strong>+{score.misses * rules.penaltySec}초</strong>
          <span>패널티</span>
        </div>
      </div>

      {!q.ok && (
        <p className="rk-note" role="status">
          {whyText(q.reason, rules)} {q.reason === 'few-correct' && `(이번 ${stats.correct}장)`}
        </p>
      )}

      {q.ok && phase !== 'done' && (
        <form className="rk-form" onSubmit={submit}>
          <label htmlFor="rk-nick">닉네임으로 이번 주 랭킹에 등록</label>
          <div className="rk-formrow">
            <input
              id="rk-nick"
              value={nick}
              maxLength={NICK_MAX}
              autoComplete="nickname"
              placeholder="닉네임 (최대 10자)"
              onChange={(e) => setNick(e.target.value)}
            />
            <button type="submit" disabled={!clean || phase === 'sending'}>
              {phase === 'sending' ? '등록 중…' : '등록'}
            </button>
          </div>
          {nick && !clean && <small className="rk-err">글자·숫자·_ - . 만 쓸 수 있어요.</small>}
          {error && (
            <small className="rk-err" role="alert">
              {error}
            </small>
          )}
        </form>
      )}

      {phase === 'done' && saved && (
        <p className="rk-note ok" role="status">
          {saved.improved ? (
            <>
              이번 주 {STRING_LABEL[string]} <b>{saved.rank}위</b> 등록! ({saved.total}명 중)
            </>
          ) : (
            <>
              내 기존 기록(정답 {saved.best.c}장 · {formatTotal(saved.best.t)})이 더 좋아요. 현재 <b>{saved.rank}위</b>
            </>
          )}
        </p>
      )}

      <button type="button" className="primary" onClick={onBoard}>
        <IconTrophy /> 순위표 보기
      </button>
      <button type="button" className="ghost" onClick={onAgain}>
        <IconReplay /> 다시 도전
      </button>
    </section>
  )
}
