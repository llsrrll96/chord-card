import { useEffect } from 'react'
import ChordDiagram from './ChordDiagram.jsx'
import { IconBack, IconBulb, IconChevronL, IconChevronR, IconCheckCircle } from './Icons.jsx'
import { FINGERS, notesLabel, stars } from '../lib/chords.js'

const pad = (n) => String(n).padStart(2, '0')

export default function ChordDetail({ deck, index, memorized, onToggle, onSeen, onIndex, onBack }) {
  const chord = deck[index]
  useEffect(() => {
    onSeen(chord.name)
  }, [chord.name, onSeen])

  return (
    <section className="cs cs-detail">
      <header className="cs-nav">
        <button type="button" className="icon-btn big" aria-label="코드 목록으로" onClick={onBack}>
          <IconBack />
        </button>
        <span className="cs-label">CHORD CARD</span>
        <span className="cs-count" data-testid="detail-index">
          {pad(index + 1)} / {pad(deck.length)}
        </span>
      </header>

      <div className="cs-name-block">
        <h1 className="cs-name" data-testid="chord-title">
          {chord.name}
        </h1>
        <p className="cs-notes">{notesLabel(chord)}</p>
        <p className="cs-pop" aria-label={`자주 쓰는 정도 ${chord.popularity}/3`}>
          <span>자주 쓰는 정도</span> <b>{stars(chord.popularity)}</b>
        </p>
      </div>

      <div className="cs-dia-card">
        <ChordDiagram chord={chord} size="lg" />
      </div>

      <div className="cs-legend" aria-label="손가락 번호 안내">
        {FINGERS.map((f) => (
          <span key={f.n} className="cs-legend-chip">
            <i style={{ background: f.color }}>{f.n}</i>
            {f.name}
          </span>
        ))}
      </div>

      <div className="cs-tip">
        <IconBulb />
        <p>{chord.tip}</p>
      </div>

      <footer className="cs-foot">
        <div className="cs-two">
          <button type="button" className="cs-btn soft" disabled={index === 0} onClick={() => onIndex(index - 1)}>
            <IconChevronL />
            <span>이전 코드</span>
          </button>
          <button type="button" className="cs-btn soft" disabled={index === deck.length - 1} onClick={() => onIndex(index + 1)}>
            <span>다음 코드</span>
            <IconChevronR />
          </button>
        </div>
        <button
          type="button"
          className={`cs-btn full ${memorized ? 'done' : 'grad'}`}
          aria-pressed={memorized}
          onClick={() => onToggle(chord.name, !memorized)}
        >
          <IconCheckCircle />
          <span>{memorized ? '외웠어요 · 완료됨' : '외웠어요'}</span>
        </button>
      </footer>
    </section>
  )
}
