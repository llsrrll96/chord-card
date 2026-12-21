import { useState } from 'react'
import ChordDiagram from './ChordDiagram.jsx'
import { IconChecklist, IconCheck, IconClose, IconCards, IconArrowRight } from './Icons.jsx'
import { CHORDS, CHORD_TYPES, FILTERS, chordsOfType } from '../lib/chords.js'
import { statusOf } from '../lib/chordProgress.js'

const STATUS_LABEL = ['학습 전', '연습 중', '암기 완료']

function StatusDots({ status }) {
  return (
    <span className={`cs-dots s${status}`} role="img" aria-label={STATUS_LABEL[status]}>
      <i />
      <i />
      <i />
    </span>
  )
}

export default function ChordList({ progress, type, onType, onOpen, onQuiz, onCards, onToggleKnown, topSlot, quizMode, onQuizMode }) {
  const [sheet, setSheet] = useState(false)
  const list = chordsOfType(type)
  const memorizedCount = list.filter((c) => statusOf(c.name, progress) === 2).length

  return (
    <section className="cs cs-list">
      {topSlot}
      <header className="cs-head">
        <div className="cs-row">
          <h1 className="cs-title">코드 외우기</h1>
          <button type="button" className="cs-chipbtn" onClick={() => setSheet(true)}>
            <IconChecklist />
            <span>아는 코드 체크</span>
          </button>
        </div>
        <div className="cs-row sub">
          <div className="cs-filter" role="tablist" aria-label="코드 유형 필터">
            {FILTERS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={t === type}
                className={`cs-chip ${t === type ? 'on' : ''}`}
                onClick={() => onType(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <span className="cs-summary" data-testid="summary">
          {memorizedCount} / {list.length} 외움
        </span>
      </header>

      <div className="cs-grid" data-testid="grid">
        {list.map((c, i) => {
          const status = statusOf(c.name, progress)
          return (
            <button key={c.name} type="button" className="cs-card" onClick={() => onOpen(list, i)} aria-label={`${c.name} 코드`}>
              <div className="cs-card-top">
                <span className="cs-card-name">
                  {c.name}
                  {progress.memorized[c.name] && (
                    <span className="cs-known" title="아는 코드">
                      <IconCheck />
                    </span>
                  )}
                </span>
                <StatusDots status={status} />
              </div>
              <ChordDiagram chord={c} size="mini" />
            </button>
          )
        })}
      </div>

      <footer className="cs-bar">
        <div className="cs-modeseg" role="radiogroup" aria-label="퀴즈 방식">
          {[
            ['name', '운지표 → 이름'],
            ['diagram', '이름 → 운지표'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={quizMode === key}
              className={quizMode === key ? 'on' : ''}
              onClick={() => onQuizMode(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="cs-btn soft" onClick={() => onCards(list)}>
          <IconCards />
          <span>플래시카드</span>
        </button>
        <button type="button" className="cs-btn grad" onClick={() => onQuiz(list)}>
          <span>퀴즈 시작</span>
          <IconArrowRight />
        </button>
      </footer>

      {sheet && (
        <>
          <div className="cs-backdrop" onClick={() => setSheet(false)} />
          <section className="cs-sheet" role="dialog" aria-modal="true" aria-labelledby="known-title">
            <div className="cs-row">
              <div>
                <h2 id="known-title" className="cs-sheet-title">
                  아는 코드 체크
                </h2>
                <p className="cs-sub">이미 알고 있는 코드를 선택해 주세요</p>
              </div>
              <button type="button" className="icon-btn" aria-label="닫기" onClick={() => setSheet(false)}>
                <IconClose />
              </button>
            </div>
            <div className="cs-sheet-list">
              {CHORD_TYPES.map((t) => (
                <div key={t} className="cs-group">
                  <span className="cs-group-name">{t}</span>
                  <div className="cs-checks">
                    {CHORDS.filter((c) => c.type === t).map((c) => (
                      <label key={c.name} className="cs-check">
                        <span>{c.name}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(progress.memorized[c.name])}
                          onChange={(e) => onToggleKnown(c.name, e.target.checked)}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button type="button" className="cs-btn grad full" onClick={() => setSheet(false)}>
              완료
            </button>
          </section>
        </>
      )}
    </section>
  )
}
