import ChordDiagram from './ChordDiagram.jsx'
import { IconReplay, IconChevronR } from './Icons.jsx'
import { notesLabel } from '../lib/chords.js'

const fmt = (ms) => {
  const s = Math.round(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export default function ChordResult({ results, elapsedMs, onRetryMissed, onList, onReview }) {
  const total = results.length
  const correct = results.filter((r) => r.ok).length
  const missed = results.filter((r) => !r.ok).map((r) => r.chord)
  const pct = total ? Math.round((correct / total) * 100) : 0

  return (
    <section className="cs cs-result">
      <header>
        <span className="cs-label left">CHORD CARD</span>
        <h1 className="cs-title">{missed.length === 0 ? '모두 맞혔어요!' : '연습 완료!'}</h1>
      </header>

      <div className="cs-metrics">
        <article className="cs-metric">
          <span>정확도</span>
          <div>
            <strong className="acc" data-testid="accuracy">
              {correct}/{total}
            </strong>
            <small>{pct}%</small>
          </div>
        </article>
        <article className="cs-metric">
          <span>총 소요 시간</span>
          <strong>{fmt(elapsedMs)}</strong>
        </article>
      </div>

      {missed.length > 0 && (
        <section className="cs-missed" aria-label="틀린 코드 목록">
          <div className="cs-row">
            <h2>틀린 코드</h2>
            <span className="cs-count miss">{missed.length}개</span>
          </div>
          {missed.map((c) => (
            <article key={c.name} className="cs-missed-item">
              <div className="cs-missed-info">
                <ChordDiagram chord={c} size="mini" />
                <div>
                  <span className="cs-card-name">{c.name}</span>
                  <span className="cs-notes small">{notesLabel(c)}</span>
                </div>
              </div>
              <button type="button" className="cs-pill" onClick={() => onReview(missed, c)}>
                다시 보기
                <IconChevronR />
              </button>
            </article>
          ))}
        </section>
      )}

      <footer className="cs-foot">
        {missed.length > 0 && (
          <button type="button" className="cs-btn grad full" onClick={() => onRetryMissed(missed)}>
            <IconReplay />
            <span>틀린 코드만 다시</span>
          </button>
        )}
        <button type="button" className="cs-btn soft full" onClick={onList}>
          목록으로
        </button>
      </footer>
    </section>
  )
}
