import { useCallback, useEffect, useRef, useState } from 'react'
import ChordDiagram from './ChordDiagram.jsx'
import { IconClose, IconCheckCircle, IconCancel, IconArrowRight } from './Icons.jsx'
import { CHORDS, notesLabel } from '../lib/chords.js'

export const QUIZ_SECONDS = 10
const pad = (n) => String(n).padStart(2, '0')

// questions: [{ chord, options, answer }]
// mode: 'name' 운지표 → 이름 고르기 / 'diagram' 이름 → 운지표 고르기
export default function ChordQuiz({ questions, mode = 'name', seconds = QUIZ_SECONDS, onAnswer, onFinish, onClose }) {
  const [idx, setIdx] = useState(0)
  const [picked, setPicked] = useState(null) // null | 선택한 이름 | '' (시간 초과)
  const [elapsed, setElapsed] = useState(0)
  const results = useRef([])
  const startedAt = useRef(Date.now())
  const answered = picked !== null
  const byDiagram = mode === 'diagram'
  const q = questions[idx]

  const answer = useCallback(
    (name) => {
      setPicked(name)
      const ok = name === q.answer
      results.current.push({ chord: q.chord, ok, timeout: name === '' })
      onAnswer(q.chord.name, ok)
    },
    [q, onAnswer]
  )

  // 문제당 제한 시간
  useEffect(() => {
    if (answered) return
    const t0 = Date.now()
    setElapsed(0)
    const id = setInterval(() => {
      const e = Date.now() - t0
      if (e >= seconds * 1000) {
        clearInterval(id)
        setElapsed(seconds * 1000)
        answer('')
      } else setElapsed(e)
    }, 100)
    return () => clearInterval(id)
  }, [idx, answered, seconds, answer])

  const next = useCallback(() => {
    if (idx + 1 >= questions.length) {
      onFinish({ results: results.current, elapsedMs: Date.now() - startedAt.current })
    } else {
      setIdx(idx + 1)
      setPicked(null)
    }
  }, [idx, questions.length, onFinish])

  // 키보드: 1~4 선택, Enter/→ 다음
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input')) return
      if (!answered && /^[1-4]$/.test(e.key)) answer(q.options[Number(e.key) - 1])
      else if (answered && (e.key === 'Enter' || e.key === 'ArrowRight')) {
        e.preventDefault()
        next()
      } else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [answered, answer, next, onClose, q])

  const left = Math.max(0, 1 - elapsed / (seconds * 1000))

  return (
    <section className="cs cs-quiz">
      <header className="cs-quizhead">
        <div className="cs-nav">
          <span className="cs-label">CHORD CARD</span>
          <span className="cs-count on" data-testid="quiz-index">
            {pad(idx + 1)} / {pad(questions.length)}
          </span>
          <button type="button" className="icon-btn big" aria-label="퀴즈 종료" onClick={onClose}>
            <IconClose />
          </button>
        </div>
        <div className="cs-timer" role="progressbar" aria-label="남은 시간" aria-valuenow={Math.round(left * 100)}>
          <div style={{ width: `${left * 100}%` }} />
        </div>
      </header>

      <main className="cs-quizmain">
        {byDiagram ? (
          <div className="cs-ask-name">
            <span className="cs-reveal-label">{answered && picked === '' ? '시간 초과' : '이 코드의 운지표는?'}</span>
            <h1 className="cs-name" data-testid="ask-name">
              {q.answer}
            </h1>
            <p className="cs-notes">{notesLabel(q.chord)}</p>
          </div>
        ) : (
          <>
            {answered && (
              <div className="cs-reveal">
                <span className="cs-reveal-label">{picked === '' ? '시간 초과 · 정답 코드' : '정답 코드'}</span>
                <h1 className="cs-name" data-testid="reveal">
                  {q.answer}
                </h1>
              </div>
            )}
            <div className="cs-dia-card">
              <ChordDiagram chord={q.chord} size="lg" label="코드 운지표 문제" />
            </div>
            {!answered && <h2 className="cs-ask">이 코드의 이름은?</h2>}
          </>
        )}
      </main>

      <footer className="cs-quizfoot">
        <div className={`cs-opts ${byDiagram ? 'diagram' : ''}`} aria-label={answered ? '정답 확인' : '정답 선택'}>
          {q.options.map((o, i) => {
            const state = !answered ? '' : o === q.answer ? 'right' : o === picked ? 'wrong' : 'dim'
            if (byDiagram) {
              const chord = CHORDS.find((c) => c.name === o)
              return (
                <button
                  key={o}
                  type="button"
                  className={`cs-dopt ${state}`}
                  data-option={o}
                  aria-label={`보기 ${i + 1}`}
                  disabled={answered}
                  onClick={() => answer(o)}
                >
                  <ChordDiagram chord={chord} size="mini" label={answered ? `${o} 운지표` : `보기 ${i + 1} 운지표`} />
                  {answered && (
                    <span className="cs-dopt-name">
                      {state === 'right' && <IconCheckCircle />}
                      {state === 'wrong' && <IconCancel />}
                      {o}
                    </span>
                  )}
                </button>
              )
            }
            return (
              <button key={o} type="button" className={`cs-opt ${state}`} disabled={answered} onClick={() => answer(o)}>
                {state === 'right' && <IconCheckCircle />}
                {state === 'wrong' && <IconCancel />}
                <span>{o}</span>
              </button>
            )
          })}
        </div>
        {answered && (
          <button type="button" className="cs-btn grad full" onClick={next} autoFocus>
            <span>{idx + 1 >= questions.length ? '결과 보기' : '다음'}</span>
            <IconArrowRight />
          </button>
        )}
      </footer>
    </section>
  )
}
