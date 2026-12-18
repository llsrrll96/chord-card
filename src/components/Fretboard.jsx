import { MAX_FRET, noteNameAt } from '../lib/fretboard.js'
import { splitNote } from '../lib/deck.js'

const V_ORDER = [6, 5, 4, 3, 2, 1] // 세로: 왼쪽(낮은 E) → 오른쪽(높은 E)
const H_ORDER = [1, 2, 3, 4, 5, 6] // 가로: 위(높은 E) → 아래(낮은 E), 연주자 시점
const OPEN_NOTE = { 6: 'E', 5: 'A', 4: 'D', 3: 'G', 2: 'B', 1: 'E' }
const FRETS = Array.from({ length: MAX_FRET }, (_, i) => i + 1) // 1..12
const SINGLE_DOTS = [3, 5, 7, 9]
const GAUGE = { 6: 3, 5: 2.5, 4: 2, 3: 1.5, 2: 1.25, 1: 1 } // 줄 굵기(px)
const isWound = (s) => s >= 4 // 6·5·4번줄은 감은 줄(청동색)

function Tap({ fret, state, disabled, onTap }) {
  return (
    <button
      type="button"
      className={`fb-tap ${state}`}
      disabled={disabled}
      aria-label={fret === 0 ? '개방현' : `${fret}프렛`}
      onClick={() => onTap(fret)}
    >
    </button>
  )
}

// activeString: 지금 누를 줄
// feedback: null | { type: 'correct' | 'wrong' | 'timeout', fret?: number }
// answerFrets: 정답 프렛 목록
// hint: true면 각 프렛 위치에 음 이름을 보여 준다 (preferFlat: ♭ 표기로)
export default function Fretboard({
  orientation,
  activeString,
  feedback,
  answerFrets,
  disabled,
  onTap,
  hint = false,
  preferFlat = false,
}) {
  const stateOf = (fret) => {
    if (!feedback) return ''
    if (feedback.fret === fret) return feedback.type === 'correct' ? 'correct' : 'wrong'
    if (feedback.type !== 'correct' && answerFrets.includes(fret)) return 'reveal'
    return ''
  }
  const labelOf = (fret) => (hint ? splitNote(noteNameAt(activeString, fret, preferFlat)) : null)
  const props = { activeString, stateOf, labelOf, hint, disabled, onTap }
  return orientation === 'horizontal' ? <HorizontalNeck {...props} /> : <VerticalNeck {...props} />
}

/* ------------------------------ 세로 (헤드스톡이 위) ------------------------------ */

// 튜닝 핀 위치(왼쪽 6·5·4, 오른쪽 3·2·1)와 넛 슬롯 x좌표 (viewBox 300×112)
const NUT_X = { 6: 25, 5: 75, 4: 125, 3: 175, 2: 225, 1: 275 }
const POSTS = {
  6: { x: 54, y: 64, labelX: 70, anchor: 'start' },
  5: { x: 76, y: 42, labelX: 92, anchor: 'start' },
  4: { x: 98, y: 20, labelX: 114, anchor: 'start' },
  3: { x: 202, y: 20, labelX: 186, anchor: 'end' },
  2: { x: 224, y: 42, labelX: 208, anchor: 'end' },
  1: { x: 246, y: 64, labelX: 230, anchor: 'end' },
}
const PEGS = [
  [14, 16], [12, 38], [10, 60], // 왼쪽
  [264, 16], [266, 38], [268, 60], // 오른쪽
]

function Headstock({ activeString }) {
  return (
    <svg viewBox="0 0 300 112" className="vn-headstock" aria-hidden="true">
      <defs>
        <linearGradient id="active-string-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="112">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="50%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      {PEGS.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="22" height="8" rx="3" fill="#363345" stroke="#8C869C" strokeWidth="1" />
      ))}
      <path d="M36 10 Q150 2 264 10 L278 74 Q282 94 294 112 L6 112 Q18 94 22 74 Z" fill="#17151F" stroke="#363345" strokeWidth="1.5" />
      {V_ORDER.map((s) => {
        const p = POSTS[s]
        const active = s === activeString
        const stroke = active ? 'url(#active-string-grad)' : isWound(s) ? '#B8844A' : '#94A3B8'
        const width = active ? 3.2 : Math.max(1, GAUGE[s] - 0.3)
        return (
          <line
            key={s}
            x1={p.x}
            y1={p.y}
            x2={NUT_X[s]}
            y2="112"
            stroke={stroke}
            strokeWidth={width}
            strokeOpacity={active ? 1 : 0.6}
            strokeLinecap="round"
          />
        )
      })}
      {V_ORDER.map((s) => {
        const p = POSTS[s]
        const active = s === activeString
        return (
          <g key={s}>
            <circle cx={p.x} cy={p.y} r="6" fill="#252330" stroke={active ? '#4CD7F6' : '#94A3B8'} strokeWidth="1.5" />
            <circle cx={p.x} cy={p.y} r="2.2" fill="#E2E8F0" />
            <text
              x={p.labelX}
              y={p.y + 3.5}
              textAnchor={p.anchor}
              fill={active ? '#4CD7F6' : '#8C869C'}
              fontFamily="Space Mono, monospace"
              fontSize="10"
              fontWeight="700"
            >
              {s} {OPEN_NOTE[s]}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

// 프렛 번호 밑에 표시되는 힌트(음 이름)
function HintName({ label, fret }) {
  if (!label) return null
  return (
    <span className="fb-hint" data-f={fret} data-hint={label.letter + label.accidental}>
      {label.letter}
      {label.accidental && <sup>{label.accidental}</sup>}
    </span>
  )
}

function VerticalNeck({ activeString, stateOf, labelOf, hint, disabled, onTap }) {
  const tap = (fret, s) =>
    s === activeString && (
      <Tap fret={fret} state={stateOf(fret)} disabled={disabled} onTap={onTap} />
    )

  return (
    <div className={`vn ${hint ? 'hint-on' : ''}`} role="group" aria-label={`${activeString}번줄 지판`}>
      <div className="vn-row">
        <span className="fb-label">
          0
          <HintName label={labelOf(0)} fret={0} />
        </span>
        <div className="vn-head-box">
          <Headstock activeString={activeString} />
          <div className="vn-open">
            {V_ORDER.map((s) => (
              <div key={s} className="fb-cell">
                {tap(0, s)}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="vn-row">
        <span className="fb-label" />
        <div className="vn-nut" />
      </div>

      <div className="vn-neck">
        <div className="vn-strings">
          {V_ORDER.map((s, i) => (
            <div
              key={s}
              className={`vn-string ${s === activeString ? 'active' : isWound(s) ? 'wound' : 'silver'}`}
              style={{ '--i': i, '--g': `${GAUGE[s]}px` }}
            />
          ))}
        </div>
        {FRETS.map((f) => (
          <div key={f} className="vn-row vn-fret">
            <span className="fb-label">
              {f}
              <HintName label={labelOf(f)} fret={f} />
            </span>
            <div className="vn-wood">
              {SINGLE_DOTS.includes(f) && <span className="inlay single" />}
              {f === MAX_FRET && (
                <>
                  <span className="inlay double a" />
                  <span className="inlay double b" />
                </>
              )}
              {V_ORDER.map((s) => (
                <div key={s} className="fb-cell">
                  {tap(f, s)}
                </div>
              ))}
              <i className="fret-wire" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------ 가로 (넛이 왼쪽) ------------------------------ */

function HorizontalNeck({ activeString, stateOf, labelOf, hint, disabled, onTap }) {
  const tap = (fret, s) =>
    s === activeString && (
      <Tap fret={fret} state={stateOf(fret)} disabled={disabled} onTap={onTap} />
    )

  return (
    <div className={`hn ${hint ? 'hint-on' : ''}`} role="group" aria-label={`${activeString}번줄 지판`}>
      <div className="hn-main">
        <div className="hn-head">
          <div className="hn-pegs top">
            <i /> <i /> <i />
          </div>
          <div className="hn-head-body">
            {H_ORDER.map((s) => (
              <span key={s} className={s === activeString ? 'on' : ''}>
                {s} {OPEN_NOTE[s]}
              </span>
            ))}
          </div>
          <div className="hn-pegs bottom">
            <i /> <i /> <i />
          </div>
        </div>

        <div className="hn-neck">
          <div className="hn-open">
            {H_ORDER.map((s) => (
              <div key={s} className="fb-cell">
                {tap(0, s)}
              </div>
            ))}
          </div>
          <div className="hn-nut" />
          <div className="hn-wood">
            {FRETS.map((f) => (
              <div key={f} className="hn-col">
                {SINGLE_DOTS.includes(f) && <span className="inlay single" />}
                {f === MAX_FRET && (
                  <>
                    <span className="inlay double a" />
                    <span className="inlay double b" />
                  </>
                )}
                {H_ORDER.map((s) => (
                  <div key={s} className="fb-cell">
                    {tap(f, s)}
                  </div>
                ))}
                <i className="fret-wire" />
              </div>
            ))}
          </div>
          <div className="hn-strings">
            {H_ORDER.map((s, i) => (
              <div
                key={s}
                className={`hn-string ${s === activeString ? 'active' : isWound(s) ? 'wound' : 'silver'}`}
                style={{ '--i': i, '--g': `${GAUGE[s]}px` }}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="hn-nums">
        <span />
        <span>
          0
          <HintName label={labelOf(0)} fret={0} />
        </span>
        <span />
        <div>
          {FRETS.map((f) => (
            <span key={f}>
              {f}
              <HintName label={labelOf(f)} fret={f} />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
