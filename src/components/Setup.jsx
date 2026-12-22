import { useState } from 'react'
import { NOTE_SETS } from '../lib/deck.js'
import Stepper from './Stepper.jsx'
import { IconNote } from './Icons.jsx'

const clamp = (v, min, max) => Math.min(max, Math.max(min, Number.isFinite(v) ? v : min))

const PRACTICE = {
  note: { label: '음 카드', sub: '음 이름 보고 기타 잡기' },
  fretboard: { label: '지판 누르기', sub: '지판에서 위치 탭하기' },
}
// 객체는 숫자 키가 먼저 정렬되므로(5, 6 순) 순서를 보장하려고 배열로 둔다
const STRINGS = [
  ['6', '6번줄'],
  ['5', '5번줄'],
  ['both', '둘 다'],
]
// 음 카드는 짧게(2초), 지판은 누를 시간이 필요해서 길게 시작
const DEFAULT_SECONDS = { note: 2, fretboard: 8 }

export default function Setup({ initial, onStart }) {
  const [practice, setPractice] = useState(initial?.practice ?? 'note')
  const [noteSet, setNoteSet] = useState(initial?.noteSet ?? 'natural')
  const [stringChoice, setStringChoice] = useState(initial?.stringChoice ?? '6')
  const [count, setCount] = useState(initial?.count ?? NOTE_SETS.natural.pool.length)
  const [seconds, setSeconds] = useState(initial?.seconds ?? DEFAULT_SECONDS.note)
  const [secondsTouched, setSecondsTouched] = useState(Boolean(initial))

  const pickPractice = (p) => {
    setPractice(p)
    if (!secondsTouched) setSeconds(DEFAULT_SECONDS[p])
  }
  const pickNoteSet = (key) => {
    setNoteSet(key)
    setCount(NOTE_SETS[key].pool.length)
  }

  return (
    <section className="panel setup">
      <div className="setup-head">
        <span className="logo">
          <IconNote />
        </span>
        <div>
          <h2>연습 설정</h2>
          <p>음 종류와 속도를 정해 보세요.</p>
        </div>
      </div>

      <div className="field">
        <label>연습 방식</label>
        <div className="seg seg-2">
          {Object.entries(PRACTICE).map(([key, p]) => (
            <button
              key={key}
              type="button"
              className={practice === key ? 'on' : ''}
              onClick={() => pickPractice(key)}
            >
              <strong>{p.label}</strong>
              <small>{p.sub}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label>음 종류</label>
        <div className="options">
          {Object.entries(NOTE_SETS).map(([key, s]) => (
            <button
              key={key}
              type="button"
              className={`option ${noteSet === key ? 'on' : ''}`}
              onClick={() => pickNoteSet(key)}
            >
              <span>
                <strong>{s.label}</strong>
                <small>{s.sample}</small>
              </span>
              <span className="badge">{s.pool.length}</span>
            </button>
          ))}
        </div>
      </div>

      {practice === 'fretboard' && (
        <div className="field">
          <label>연습할 줄</label>
          <div className="seg seg-3">
            {STRINGS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={stringChoice === key ? 'on' : ''}
                onClick={() => setStringChoice(key)}
              >
                <strong>{label}</strong>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="steppers">
        <Stepper
          id="count"
          label="카드 개수"
          value={count}
          min={1}
          max={200}
          bigStep={5}
          suffix="장"
          onChange={setCount}
        />
        <Stepper
          id="sec"
          label="카드당 시간"
          value={seconds}
          min={0}
          max={60}
          bigStep={5}
          suffix="초"
          onChange={(v) => {
            setSecondsTouched(true)
            setSeconds(v)
          }}
        />
      </div>
      <div className="hint hint-wide">
        {Number(seconds) === 0
          ? '0초: 타이머 없이 직접 넘겨요.'
          : practice === 'fretboard'
            ? '시간이 지나면 정답 위치를 보여 주고 다음 카드로 넘어가요.'
            : '시간이 지나면 다음 카드로 넘어가요.'}
      </div>

      <button
        type="button"
        className="primary"
        onClick={() =>
          onStart({
            practice,
            noteSet,
            stringChoice,
            count: clamp(Number(count), 1, 200),
            seconds: clamp(Number(seconds), 0, 60),
          })
        }
      >
        연습 시작
      </button>
    </section>
  )
}
