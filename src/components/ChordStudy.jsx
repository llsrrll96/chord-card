import { useCallback, useEffect, useRef, useState } from 'react'
import ChordList from './ChordList.jsx'
import ChordDetail from './ChordDetail.jsx'
import ChordQuiz from './ChordQuiz.jsx'
import ChordResult from './ChordResult.jsx'
import { CHORDS } from '../lib/chords.js'
import {
  buildQuiz,
  loadProgress,
  markSeen,
  recordAnswer,
  saveProgress,
  setMemorized,
} from '../lib/chordProgress.js'

// 코드 외우기: 목록 → (상세 / 퀴즈 → 결과)
export default function ChordStudy({ topSlot }) {
  const [progress, setProgress] = useState(loadProgress)
  const [type, setType] = useState('핵심')
  const [quizMode, setQuizMode] = useState('name') // name: 운지표→이름 · diagram: 이름→운지표
  const [view, setView] = useState({ name: 'list' })
  const [runId, setRunId] = useState(0)
  const progressRef = useRef(progress)
  progressRef.current = progress

  useEffect(() => {
    saveProgress(progress)
  }, [progress])

  const toggleMemorized = useCallback((name, value) => setProgress((p) => setMemorized(p, name, value)), [])
  const seen = useCallback((name) => setProgress((p) => markSeen(p, name)), [])
  const answer = useCallback((name, ok) => setProgress((p) => recordAnswer(p, name, ok)), [])

  const startQuiz = (deckChords, pool, mode = quizMode) => {
    const questions = buildQuiz({ deckChords, pool, progress: progressRef.current })
    setRunId((n) => n + 1)
    setView({ name: 'quiz', questions, pool, mode })
  }
  const toList = () => setView({ name: 'list' })

  if (view.name === 'detail') {
    const chord = view.deck[view.index]
    return (
      <ChordDetail
        key={chord.name}
        deck={view.deck}
        index={view.index}
        memorized={Boolean(progress.memorized[chord.name])}
        onToggle={toggleMemorized}
        onSeen={seen}
        onIndex={(i) => setView({ ...view, index: i })}
        onBack={() => (view.from === 'result' ? setView(view.back) : toList())}
      />
    )
  }
  if (view.name === 'quiz') {
    return (
      <ChordQuiz
        key={runId}
        questions={view.questions}
        mode={view.mode}
        onAnswer={answer}
        onClose={toList}
        onFinish={(r) => setView({ name: 'result', ...r, pool: view.pool, mode: view.mode })}
      />
    )
  }
  if (view.name === 'result') {
    return (
      <ChordResult
        results={view.results}
        elapsedMs={view.elapsedMs}
        onList={toList}
        onRetryMissed={(missed) => startQuiz(missed, view.pool, view.mode)}
        onReview={(missed, c) =>
          setView({ name: 'detail', deck: missed, index: missed.indexOf(c), from: 'result', back: view })
        }
      />
    )
  }
  return (
    <ChordList
      progress={progress}
      type={type}
      onType={setType}
      topSlot={topSlot}
      onOpen={(deck, index) => setView({ name: 'detail', deck, index, from: 'list' })}
      onCards={(deck) => setView({ name: 'detail', deck, index: 0, from: 'list' })}
      quizMode={quizMode}
      onQuizMode={setQuizMode}
      onQuiz={(deck) => startQuiz(deck, deck.length >= 4 ? deck : CHORDS)}
      onToggleKnown={toggleMemorized}
    />
  )
}
