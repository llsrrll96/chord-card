import { useCallback, useState } from 'react'
import Setup from './components/Setup.jsx'
import Play from './components/Play.jsx'
import End from './components/End.jsx'
import { NOTE_SETS, buildDeck } from './lib/deck.js'
import { buildFretDeck } from './lib/fretboard.js'
import useMediaQuery from './hooks/useMediaQuery.js'

export default function App() {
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

  return (
    <div className={`app ${horizontal ? 'wide' : ''}`}>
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
