import { findBarre, FINGER_COLOR, FINGER_TEXT } from '../lib/chords.js'

const MUTE = '#8C869C'
const NUT = '#F5F3FA'
const FRET_LINE = '#363345'

// 코드 운지표. size="lg" (상세·퀴즈) 또는 "mini" (목록·결과)
export default function ChordDiagram({ chord, size = 'lg', label }) {
  const lg = size === 'lg'
  // 줄 x 좌표(6번줄 → 1번줄), 프렛 높이, 위쪽 여백
  const g = lg
    ? { w: 272, h: 288, sx: [42, 82, 122, 162, 202, 242], top: 41, fh: 44, frets: 5, r: 17, left: 25, right: 259 }
    : { w: 102, h: 86, sx: [22, 35, 48, 61, 74, 87], top: 18, fh: 15, frets: 4, r: 6.5, left: 15, right: 94 }
  const bottom = g.top + g.frets * g.fh
  const barre = findBarre(chord)
  const yOf = (fret) => g.top + (fret - 0.5) * g.fh

  return (
    <svg
      viewBox={`0 0 ${g.w} ${g.h}`}
      className={`chord-dia ${size}`}
      role="img"
      aria-label={label ?? `${chord.name} 코드 운지표`}
    >
      {/* 개방현(○) · 뮤트(×) */}
      {chord.frets.map((f, i) =>
        f < 0 ? (
          <text
            key={`m${i}`}
            x={g.sx[i]}
            y={lg ? 24 : 12}
            textAnchor="middle"
            fill={MUTE}
            fontFamily="Space Mono, monospace"
            fontSize={lg ? 18 : 11}
            fontWeight="700"
          >
            ×
          </text>
        ) : f === 0 ? (
          <circle
            className="dia-open"
            key={`o${i}`}
            cx={g.sx[i]}
            cy={lg ? 18 : 8.5}
            r={lg ? 7.5 : 3.2}
            fill="none"
            stroke={lg ? NUT : '#C9C5D6'}
            strokeWidth={lg ? 2.2 : 1.5}
          />
        ) : null
      )}

      {/* 넛 */}
      <rect
        className="dia-nut"
        x={g.left}
        y={g.top - (lg ? 7 : 2)}
        width={g.right - g.left}
        height={lg ? 7 : 4}
        rx={lg ? 3 : 1.5}
        fill={NUT}
      />

      {/* 프렛 선 + 프렛 번호 */}
      {Array.from({ length: g.frets }, (_, k) => k + 1).map((r) => {
        const y = g.top + r * g.fh
        return (
          <g key={`f${r}`}>
            <line className="dia-fretline" x1={g.sx[0]} y1={y} x2={g.sx[5]} y2={y} stroke={FRET_LINE} strokeWidth={lg ? 2 : 1.2} />
            <text
              x={lg ? 20 : 10}
              y={y - g.fh / 2 + (lg ? 5 : 3)}
              textAnchor="middle"
              fill={MUTE}
              fillOpacity="0.7"
              fontFamily="Space Mono, monospace"
              fontSize={lg ? 13 : 8}
              fontWeight="700"
            >
              {r}
            </text>
          </g>
        )
      })}

      {/* 줄 */}
      {g.sx.map((x, i) => (
        <line
          key={`s${i}`}
          x1={x}
          y1={g.top}
          x2={x}
          y2={bottom}
          stroke={MUTE}
          strokeOpacity={lg ? 0.8 : 0.7}
          strokeWidth={lg ? (i < 3 ? 3 - i * 0.45 : 1.6 - (i - 3) * 0.25) : i < 3 ? 1.6 : 1.1}
        />
      ))}

      {/* 바레: 한 손가락이 여러 줄을 누르는 막대 */}
      {barre && (
        <g data-barre>
          <rect
            x={g.sx[barre.from] - g.r}
            y={yOf(barre.fret) - g.r}
            width={g.sx[barre.to] - g.sx[barre.from] + g.r * 2}
            height={g.r * 2}
            rx={g.r}
            fill={FINGER_COLOR[barre.finger]}
          />
          {lg && (
            <text
              x={g.sx[barre.from]}
              y={yOf(barre.fret) + 5.5}
              textAnchor="middle"
              fill={FINGER_TEXT}
              fontFamily="Space Mono, monospace"
              fontSize="15"
              fontWeight="700"
            >
              {barre.finger}
            </text>
          )}
        </g>
      )}

      {/* 손가락 점 (바레에 포함된 점은 막대로 대신한다) */}
      {chord.frets.map((f, i) => {
        const fin = chord.fingers[i]
        if (f <= 0 || fin <= 0) return null
        if (barre && fin === barre.finger && f === barre.fret) return null
        const cy = yOf(f)
        return (
          <g key={`d${i}`} data-finger={fin}>
            <circle cx={g.sx[i]} cy={cy} r={g.r} fill={FINGER_COLOR[fin]} />
            {lg && (
              <text
                x={g.sx[i]}
                y={cy + 5.5}
                textAnchor="middle"
                fill={FINGER_TEXT}
                fontFamily="Space Mono, monospace"
                fontSize="15"
                fontWeight="700"
              >
                {fin}
              </text>
            )}
          </g>
        )
      })}

      {/* 줄 번호 */}
      {lg &&
        ['6', '5', '4', '3', '2', '1'].map((n, i) => (
          <text
            key={`n${i}`}
            x={g.sx[i]}
            y={280}
            textAnchor="middle"
            fill={MUTE}
            fontFamily="Space Mono, monospace"
            fontSize="11"
            fontWeight="700"
          >
            {n}
          </text>
        ))}
    </svg>
  )
}
