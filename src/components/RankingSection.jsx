import { useCallback, useState } from 'react'
import Play from './Play.jsx'
import RankBoard from './RankBoard.jsx'
import RankResult from './RankResult.jsx'
import ThemeSwitcher from './ThemeSwitcher.jsx'
import { NOTE_SETS } from '../lib/deck.js'
import { buildFretDeck } from '../lib/fretboard.js'
import { DEFAULT_RULES } from '../lib/ranking.js'
import useMediaQuery from '../hooks/useMediaQuery.js'

// 랭킹: 순위표 → (고정 규칙으로 한 판) → 결과·닉네임 등록
export default function RankingSection({ topSlot }) {
  const [view, setView] = useState('board') // board | play | end
  const [string, setString] = useState('6')
  const [deck, setDeck] = useState([])
  const [runId, setRunId] = useState(0)
  const [result, setResult] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)
  // 규칙(장수·제한 시간 등)은 서버가 알려 주는 값을 따른다. 아직 못 받았으면 기본값.
  const [rules, setRules] = useState(DEFAULT_RULES)
  const [runRules, setRunRules] = useState(DEFAULT_RULES) // 이번 판을 시작할 때의 규칙(판 도중 바뀌어도 그대로)
  const wide = useMediaQuery('(min-width: 640px)')

  const start = () => {
    setRunRules(rules)
    setDeck(buildFretDeck(NOTE_SETS[rules.noteSet].pool, rules.count, string))
    setRunId((n) => n + 1)
    setView('play')
  }
  const handleFinish = useCallback((r) => {
    setResult(r)
    setView('end')
  }, [])
  const backToBoard = () => {
    setRefreshKey((n) => n + 1)
    setView('board')
  }

  return (
    <div className={`app ${view === 'play' && wide ? 'wide' : ''}`}>
      <ThemeSwitcher hideTab={view === 'play'} />
      {view === 'board' && topSlot}
      <h1>Chord Card</h1>
      {view === 'board' && (
        <RankBoard
          string={string}
          onString={setString}
          refreshKey={refreshKey}
          rules={rules}
          onRules={setRules}
          onStart={start}
        />
      )}
      {view === 'play' && (
        <Play
          key={runId}
          deck={deck}
          practice="fretboard"
          ranked
          orientation={wide ? 'horizontal' : 'vertical'}
          setLabel={NOTE_SETS[runRules.noteSet].label}
          seconds={runRules.seconds}
          onFinish={handleFinish}
        />
      )}
      {view === 'end' && (
        <RankResult
          key={runId}
          result={result}
          string={string}
          rules={runRules}
          onAgain={start}
          onBoard={backToBoard}
        />
      )}
    </div>
  )
}
