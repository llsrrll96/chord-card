import { IconCheck, IconReplay, IconTune } from './Icons.jsx'

const fmtTime = (ms) => {
  const s = Math.round(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function End({ result, onAgain, onSetup }) {
  const { done, completed, elapsedMs, stats, practice, seconds, label } = result
  const isFret = practice === 'fretboard'

  const items = [
    { value: done, label: '카드' },
    isFret
      ? { value: `${stats.correct}/${done}`, label: '정답' }
      : { value: seconds > 0 ? `${seconds}초` : '없음', label: '카드당' },
    { value: fmtTime(elapsedMs), label: '총 시간' },
  ]

  return (
    <section className="panel done">
      <div className="done-icon">
        <IconCheck />
      </div>
      <h2>{completed ? '연습 완료!' : '수고했어요!'}</h2>
      <p>
        {label} {done}장을 {isFret ? '연습했어요' : '확인했어요'}.
      </p>

      <div className="stats">
        {items.map((it) => (
          <div key={it.label} className="stat">
            <strong>{it.value}</strong>
            <span>{it.label}</span>
          </div>
        ))}
      </div>

      {isFret && (stats.wrong > 0 || stats.timeout > 0 || stats.skipped > 0) && (
        <p className="stat-detail">
          오답 {stats.wrong} · 시간 초과 {stats.timeout} · 건너뜀 {stats.skipped}
        </p>
      )}

      <button type="button" className="primary" onClick={onAgain}>
        <IconReplay /> 다시 하기
      </button>
      <button type="button" className="ghost" onClick={onSetup}>
        <IconTune /> 설정 변경
      </button>
    </section>
  )
}
