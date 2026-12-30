import { useCallback, useEffect, useRef, useState } from 'react'
import NoteGlyph from './NoteGlyph.jsx'
import Fretboard from './Fretboard.jsx'
import { IconPause, IconPlay, IconNext, IconStop, IconClose, IconEye } from './Icons.jsx'
import { fretsFor, isCorrect, prefersFlat } from '../lib/fretboard.js'

// 피드백을 보여 준 뒤 다음 카드로 넘어가기까지의 시간(ms)
const FEEDBACK_MS = { correct: 600, wrong: 1700, timeout: 1700 }

const FEEDBACK_TEXT = {
  correct: '정답!',
  wrong: '여기예요',
  timeout: '시간 초과 · 여기예요',
}

// blur: 버튼을 눌러도 키보드 단축키(Enter/Space)가 계속 먹도록 포커스를 해제
const press = (fn) => (e) => {
  e.currentTarget.blur()
  fn()
}

export default function Play({ deck, practice, orientation = 'vertical', setLabel, seconds, ranked = false, onFinish }) {
  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [left, setLeft] = useState(seconds)
  const [feedback, setFeedback] = useState(null)
  const [hint, setHint] = useState(false) // 지판 힌트(프렛별 음 이름) 보기

  const elapsedRef = useRef(0) // 현재 카드에서 흐른 시간(ms)
  const statsRef = useRef({ correct: 0, wrong: 0, timeout: 0, skipped: 0, hinted: 0 })
  const cardMsRef = useRef([]) // 카드별 반응 시간(ms) — 랭킹 기록용
  const lastTickRef = useRef(0) // 타이머가 마지막으로 갱신된 시각
  const startRef = useRef(performance.now())
  const pausedMsRef = useRef(0)
  const pauseStartRef = useRef(0)
  const finishedRef = useRef(false)

  const finished = idx >= deck.length
  const card = deck[idx]
  const isFret = practice === 'fretboard'

  const finish = useCallback(
    (done, completed) => {
      if (finishedRef.current) return
      finishedRef.current = true
      const now = performance.now()
      const pausedMs = pausedMsRef.current + (pauseStartRef.current ? now - pauseStartRef.current : 0)
      onFinish({
        done,
        completed,
        elapsedMs: Math.max(0, now - startRef.current - pausedMs),
        stats: { ...statsRef.current },
        cardMs: [...cardMsRef.current],
      })
    },
    [onFinish]
  )

  // 일시정지 중이던 시간을 총 시간 계산에서 제외
  const endPause = () => {
    if (pauseStartRef.current) {
      pausedMsRef.current += performance.now() - pauseStartRef.current
      pauseStartRef.current = 0
    }
  }

  const goNext = useCallback(() => {
    endPause()
    elapsedRef.current = 0
    setLeft(seconds)
    setFeedback(null)
    setPaused(false)
    setIdx((i) => i + 1)
  }, [seconds])

  // 지금 카드에서 흐른 시간(ms). 일시정지·피드백 중에는 늘지 않는다.
  const liveMs = useCallback(() => {
    const running = seconds > 0 && !paused && !feedback
    const extra = running ? performance.now() - lastTickRef.current : 0
    return Math.min(seconds * 1000, Math.max(0, elapsedRef.current + extra))
  }, [seconds, paused, feedback])

  const skip = useCallback(() => {
    if (isFret && !feedback) {
      statsRef.current.skipped += 1
      cardMsRef.current.push(liveMs())
    }
    goNext()
  }, [isFret, feedback, goNext, liveMs])

  const togglePause = useCallback(() => {
    if (seconds === 0 || feedback) return
    if (paused) endPause()
    else pauseStartRef.current = performance.now()
    setPaused(!paused)
  }, [seconds, feedback, paused])

  const quit = useCallback(() => finish(idx, false), [finish, idx])

  // 랭킹 판에서는 힌트를 쓸 수 없다
  const toggleHint = useCallback(() => {
    if (!ranked) setHint((h) => !h)
  }, [ranked])

  const tap = (fret) => {
    if (feedback || paused || finished) return
    const ok = isCorrect(card.note, card.string, fret)
    cardMsRef.current.push(liveMs())
    statsRef.current[ok ? 'correct' : 'wrong'] += 1
    if (hint) statsRef.current.hinted += 1
    setFeedback({ type: ok ? 'correct' : 'wrong', fret })
  }

  // 모든 카드를 끝냈을 때
  useEffect(() => {
    if (finished) finish(deck.length, true)
  }, [finished, finish, deck.length])

  // 피드백을 보여 준 뒤 자동으로 다음 카드
  useEffect(() => {
    if (!feedback) return
    const t = setTimeout(goNext, FEEDBACK_MS[feedback.type])
    return () => clearTimeout(t)
  }, [feedback, goNext])

  // 카드별 타이머
  useEffect(() => {
    if (finished || seconds === 0 || paused || feedback) return
    let raf
    let last = performance.now()
    lastTickRef.current = last
    const tick = (now) => {
      elapsedRef.current += now - last
      last = now
      lastTickRef.current = now
      const remain = Math.max(0, seconds * 1000 - elapsedRef.current)
      setLeft(remain / 1000)
      if (remain <= 0) {
        if (isFret) {
          statsRef.current.timeout += 1
          cardMsRef.current.push(seconds * 1000)
          setFeedback({ type: 'timeout' })
        } else {
          goNext()
        }
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [idx, paused, feedback, seconds, finished, isFret, goNext])

  // 키보드: → / Enter 다음, Space 일시정지, Esc 종료
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('button, input')) return
      if (e.key === 'ArrowRight' || e.key === 'Enter') skip()
      else if (e.key === ' ') {
        e.preventDefault()
        togglePause()
      } else if (e.key === 'Escape') quit()
      else if (isFret && (e.key === 'h' || e.key === 'H')) toggleHint()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [skip, togglePause, quit, toggleHint, isFret])

  if (finished) return null

  const counter = `${String(idx + 1).padStart(2, '0')} / ${String(deck.length).padStart(2, '0')}`
  const ratio = seconds > 0 ? left / seconds : 1
  const bar = (
    <div className="bar" aria-hidden="true">
      <i style={{ transform: `scaleX(${ratio})` }} />
    </div>
  )

  if (!isFret) {
    return (
      <section className="play play-note">
        <div className="aura" aria-hidden="true" />
        <header className="play-head">
          {seconds > 0 ? bar : <div className="bar" />}
          <div className="meta">
            <span className="mono">{counter}</span>
            <span className="tag">{setLabel}</span>
          </div>
        </header>

        <main className="stage">
          <NoteGlyph note={card.note} className="note-hero" />
          <span className="timer mono">{seconds > 0 ? `${left.toFixed(1)}s` : '\u00A0'}</span>
        </main>

        <footer className="dock-wrap">
          <div className="dock">
            <button type="button" className="dock-btn" aria-label="종료" onClick={press(quit)}>
              <IconStop />
            </button>
            <button
              type="button"
              className="dock-btn main"
              aria-label={paused ? '계속' : '일시정지'}
              disabled={seconds === 0}
              onClick={press(togglePause)}
            >
              {paused ? <IconPlay /> : <IconPause />}
            </button>
            <button type="button" className="dock-btn" aria-label="다음 음" onClick={press(skip)}>
              <IconNext />
            </button>
          </div>
        </footer>
      </section>
    )
  }

  const answerFrets = fretsFor(card.note, card.string)
  const board = (
    <Fretboard
      orientation={orientation}
      activeString={card.string}
      feedback={feedback}
      answerFrets={answerFrets}
      disabled={paused || Boolean(feedback)}
      onTap={tap}
      hint={hint}
      preferFlat={prefersFlat(card.note)}
    />
  )
  const msg = (
    <p className={`prompt-msg ${feedback ? feedback.type : ''}`} aria-live="polite">
      {feedback ? FEEDBACK_TEXT[feedback.type] : '지판에서 이 음을 눌러 보세요'}
    </p>
  )
  const pauseBtn = (
    <button
      type="button"
      className="btn-soft"
      disabled={seconds === 0 || Boolean(feedback)}
      onClick={press(togglePause)}
    >
      {paused ? <IconPlay /> : <IconPause />}
      <span>{paused ? '계속' : '일시정지'}</span>
    </button>
  )
  const skipBtn = (
    <button type="button" className="btn-light" onClick={press(skip)}>
      <span>건너뛰기</span>
      <IconNext />
    </button>
  )
  const hintIcon = (
    <button
      type="button"
      className={`icon-btn ${hint ? 'on' : ''}`}
      aria-label="힌트 보기"
      aria-pressed={hint}
      title="힌트: 각 프렛의 음 이름 (H)"
      onClick={press(toggleHint)}
    >
      <IconEye />
    </button>
  )
  const hintBtn = (
    <button
      type="button"
      className={`btn-soft ${hint ? 'on' : ''}`}
      aria-label="힌트 보기"
      aria-pressed={hint}
      title="각 프렛의 음 이름 (H)"
      onClick={press(toggleHint)}
    >
      <IconEye />
      <span>힌트</span>
    </button>
  )
  const closeBtn = (
    <button type="button" className="icon-btn" aria-label="종료" onClick={press(quit)}>
      <IconClose />
    </button>
  )

  // 가로: 연주자 시점(넛이 왼쪽, 1번줄이 위). 노트와 버튼을 위쪽 한 줄에 둔다.
  if (orientation === 'horizontal') {
    return (
      <section className="play play-fret play-fret-h">
        <header className="play-head">
          <div className="fh-top">
            <div className="fh-prompt">
              <NoteGlyph note={card.note} className="note-prompt-h" />
              <div className="fh-info">
                <div className="fh-meta">
                  <span className="mono strong">{counter}</span>
                  <span className="pill">{card.string}번줄</span>
                  {ranked && <span className="pill rk-pill">랭킹</span>}
                </div>
                {msg}
              </div>
            </div>
            <div className="fh-actions">
              {!ranked && hintBtn}
              {pauseBtn}
              {skipBtn}
              {closeBtn}
            </div>
          </div>
          {seconds > 0 ? bar : <div className="bar" />}
        </header>
        <main className="fret-main">{board}</main>
      </section>
    )
  }

  return (
    <section className="play play-fret">
      <header className="play-head">
        <div className="meta">
          <span className="mono strong">{counter}</span>
          <span className="pill">{card.string}번줄</span>
          {ranked && <span className="pill rk-pill">랭킹</span>}
          <div className="meta-actions">
            {!ranked && hintIcon}
            {closeBtn}
          </div>
        </div>
        {seconds > 0 ? bar : <div className="bar" />}
      </header>

      <div className="prompt">
        <NoteGlyph note={card.note} className="note-prompt" />
        {msg}
      </div>

      <main className="fret-main">{board}</main>

      <footer className="foot">
        {pauseBtn}
        {skipBtn}
      </footer>
    </section>
  )
}
