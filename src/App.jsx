import { useCallback, useState } from 'react'
import Setup from './components/Setup.jsx'
import Play from './components/Play.jsx'
import End from './components/End.jsx'
import ChordStudy from './components/ChordStudy.jsx'
import RankingSection from './components/RankingSection.jsx'
import ThemeSwitcher from './components/ThemeSwitcher.jsx'
import { NOTE_SETS, buildDeck } from './lib/deck.js'
import { buildFretDeck } from './lib/fretboard.js'
import useMediaQuery from './hooks/useMediaQuery.js'

// 맨 위 탭: 음·지판 연습 / 코드 외우기
function SectionTabs({ section, onChange }) {
  return (
    <nav className="tabs" aria-label="학습 종류">
      {[
        ['notes', '음 · 지판'],
        ['chords', '코드 외우기'],
        ['ranking', '랭킹'],
      ].map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-current={section === key ? 'page' : undefined}
          className={section === key ? 'on' : ''}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </nav>
  )
}

export default function App() {
  const [section, setSection] = useState('notes') // notes | chords | ranking
  const [phase, setPhase] = useState('setup') // setup | play | end
  const [config, setConfig] = useState(null)
  const [deck, setDeck] = useState([])
  const [runId, setRunId] = useState(0)
  const [result, setResult] = useState(null)
  // 화면이 넓으면(폰 가로·태블릿·PC) 지판을 가로로 보여 준다
  const wide = useMediaQuery('(min-width: 640px)')
  const horizontal = phase === 'play' && config?.practice === 'fretboard' && wide

  const start = (cfg) => {
    const pool = NOTE_SETS[cfg.noteSet].pool
    const nextDeck =
      cfg.practice === 'fretboard'
        ? buildFretDeck(pool, cfg.count, cfg.stringChoice)
        : buildDeck(pool, cfg.count).map((note) => ({ note }))
    setConfig(cfg)
    setDeck(nextDeck)
    setRunId((n) => n + 1)
    setPhase('play')
  }

  const handleFinish = useCallback(
    (r) => {
      setResult({
        ...r,
        practice: config.practice,
        seconds: config.seconds,
        label: NOTE_SETS[config.noteSet].label,
      })
      setPhase('end')
    },
    [config]
  )

  const tabs = <SectionTabs section={section} onChange={setSection} />

  if (section === 'ranking') return <RankingSection topSlot={tabs} />

  if (section === 'chords') {
    return (
      <div className="app">
        <ThemeSwitcher />
        <ChordStudy topSlot={tabs} />
      </div>
    )
  }

  return (
    <div className={`app ${horizontal ? 'wide' : ''}`}>
      <ThemeSwitcher hideTab={phase === 'play'} />
      {phase === 'setup' && tabs}
      <h1>Chord Card</h1>
      {phase === 'setup' && <Setup initial={config} onStart={start} />}
      {phase === 'play' && (
        <Play
          key={runId}
          deck={deck}
          practice={config.practice}
          orientation={wide ? 'horizontal' : 'vertical'}
          setLabel={NOTE_SETS[config.noteSet].label}
          seconds={config.seconds}
          onFinish={handleFinish}
        />
      )}
      {phase === 'end' && (
        <End result={result} onAgain={() => start(config)} onSetup={() => setPhase('setup')} />
      )}
    </div>
  )
}
