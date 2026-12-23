import { describe, it, expect } from 'vitest'
import { CHORDS, CHORD_TYPES, FILTERS, chordsOfType, spellChord, findBarre, soundedPcs, notesLabel, isCore, stars } from './chords.js'
import { noteToPc } from './fretboard.js'
import { SHARP, FLAT } from './deck.js'

const byName = (n) => CHORDS.find((c) => c.name === n)

describe('코드 데이터', () => {
  it('이름이 중복되지 않고 모든 유형이 있다', () => {
    const names = CHORDS.map((c) => c.name)
    expect(new Set(names).size).toBe(names.length)
    for (const t of CHORD_TYPES) expect(chordsOfType(t).length).toBeGreaterThan(0)
    expect(chordsOfType('기본').map((c) => c.name)).toEqual(['C', 'A', 'G', 'E', 'D', 'Am', 'Em', 'Dm'])
    expect(chordsOfType('전체')).toHaveLength(CHORDS.length)
    expect(FILTERS).toEqual(['전체', '핵심', '기본', '7th', 'm7', 'maj7', 'sus4', '바레'])
    expect(chordsOfType('m7').map((c) => c.name)).toEqual(['Am7', 'Em7', 'Dm7', 'Bm7'])
    expect(chordsOfType('maj7').map((c) => c.name)).toEqual(['Cmaj7', 'Gmaj7', 'Fmaj7', 'Dmaj7', 'Amaj7'])
  })

  it('모든 코드의 운지가 서로 달라서 운지표로 구분할 수 있다', () => {
    const shapes = CHORDS.map((c) => c.frets.join(','))
    expect(new Set(shapes).size).toBe(CHORDS.length)
  })

  it('운지 배열이 6줄이고 규칙에 맞다', () => {
    for (const c of CHORDS) {
      expect(c.frets).toHaveLength(6)
      expect(c.fingers).toHaveLength(6)
      c.frets.forEach((f, i) => {
        expect(f).toBeGreaterThanOrEqual(-1)
        expect(f).toBeLessThanOrEqual(5)
        // 프렛을 누르는 줄에만 손가락 번호가 있다
        if (f > 0) expect(c.fingers[i]).toBeGreaterThan(0)
        else expect(c.fingers[i]).toBe(0)
      })
      expect(c.tip.length).toBeGreaterThan(5)
    }
  })

  it('실제로 소리 나는 음이 모두 코드 구성음 안에 있다', () => {
    for (const c of CHORDS) {
      const tones = new Set(c.notes.map(noteToPc))
      for (const pc of soundedPcs(c)) {
        if (pc !== null) expect(tones.has(pc), `${c.name} 에 없는 음 ${pc}`).toBe(true)
      }
    }
  })

  it('가장 낮은 줄이 근음이고, 3도(또는 4도)가 들어 있다', () => {
    for (const c of CHORDS) {
      const pcs = soundedPcs(c).filter((p) => p !== null)
      expect(pcs[0], `${c.name} 베이스`).toBe(noteToPc(c.root))
      expect(pcs).toContain(noteToPc(c.notes[1]))
    }
  })
})

describe('m7 / maj7 구성음', () => {
  it('철자', () => {
    expect(notesLabel(byName('Am7'))).toBe('A · C · E · G')
    expect(notesLabel(byName('Em7'))).toBe('E · G · B · D')
    expect(notesLabel(byName('Bm7'))).toBe(`B · D · F${SHARP} · A`)
    expect(notesLabel(byName('Cmaj7'))).toBe('C · E · G · B')
    expect(notesLabel(byName('Dmaj7'))).toBe(`D · F${SHARP} · A · C${SHARP}`)
    expect(notesLabel(byName('Fmaj7'))).toBe('F · A · C · E')
    expect(notesLabel(byName('Amaj7'))).toBe(`A · C${SHARP} · E · G${SHARP}`)
  })
})

describe('자주 쓰는 정도 / 핵심', () => {
  it('모든 코드에 1~3 점수가 있다', () => {
    for (const c of CHORDS) expect([1, 2, 3], c.name).toContain(c.popularity)
    expect(stars(3)).toBe('★★★')
    expect(stars(1)).toBe('★☆☆')
  })

  it('핵심은 ★★★ 이면서 바레가 아닌 코드 (F, Bm 은 제외)', () => {
    const core = chordsOfType('핵심').map((c) => c.name)
    expect(core).toEqual(['C', 'A', 'G', 'E', 'D', 'Am', 'Em', 'Dm', 'A7', 'G7', 'E7'])
    expect(core).not.toContain('F')
    expect(core).not.toContain('Bm')
    expect(byName('F').popularity).toBe(3) // 통계상 매우 흔하지만 바레라서 따로
    expect(isCore(byName('F'))).toBe(false)
  })
})

describe('구성음 표기', () => {
  it('기본 코드', () => {
    expect(notesLabel(byName('A'))).toBe(`A · C${SHARP} · E`)
    expect(notesLabel(byName('Am'))).toBe('A · C · E')
    expect(notesLabel(byName('Dm'))).toBe('D · F · A')
    expect(notesLabel(byName('E'))).toBe(`E · G${SHARP} · B`)
  })

  it('7th / sus4 / 플랫 철자', () => {
    expect(notesLabel(byName('C7'))).toBe(`C · E · G · B${FLAT}`)
    expect(notesLabel(byName('G7'))).toBe('G · B · D · F')
    expect(notesLabel(byName('A7'))).toBe(`A · C${SHARP} · E · G`)
    expect(notesLabel(byName('Asus4'))).toBe('A · D · E')
    expect(notesLabel(byName('Fm'))).toBe(`F · A${FLAT} · C`)
    expect(notesLabel(byName('B'))).toBe(`B · D${SHARP} · F${SHARP}`)
    expect(spellChord('F', 'maj')).toEqual(['F', 'A', 'C'])
  })
})

describe('F♯m7', () => {
  it('구성음 F♯ A C♯ E, 베이스는 F♯, 2프렛 풀 바레', () => {
    const c = byName('F♯m7')
    expect(c.notes).toEqual(['F♯', 'A', `C${SHARP}`, 'E'])
    expect(findBarre(c)).toEqual({ finger: 1, fret: 2, from: 0, to: 5 })
  })
})

describe('바레 감지', () => {
  it('F 계열 / B / Bm / B♭ 은 바레, Dm7 은 두 줄짜리 미니 바레', () => {
    expect(findBarre(byName('Dm7'))).toEqual({ finger: 1, fret: 1, from: 4, to: 5 })
    expect(findBarre(byName('F'))).toEqual({ finger: 1, fret: 1, from: 0, to: 5 })
    expect(findBarre(byName('Fm'))).toEqual({ finger: 1, fret: 1, from: 0, to: 5 })
    expect(findBarre(byName('Bm'))).toEqual({ finger: 1, fret: 2, from: 1, to: 5 })
    expect(findBarre(byName('B'))).toEqual({ finger: 1, fret: 2, from: 1, to: 5 })
    const barres = CHORDS.filter((c) => findBarre(c)).map((c) => c.name)
    expect(barres.sort()).toEqual(['B', 'Bm', 'B♭', 'Dm7', 'F', 'F7', 'Fm', 'Fm7', 'F♯m7'].sort())
  })
})

describe('손가락 색', () => {
  it('1~4번이 빨·주·노·초 순서의 서로 다른 색', async () => {
    const { FINGERS } = await import('./chords.js')
    expect(FINGERS.map((f) => f.n)).toEqual([1, 2, 3, 4])
    expect(FINGERS.map((f) => f.name)).toEqual(['검지', '중지', '약지', '소지'])
    expect(new Set(FINGERS.map((f) => f.color)).size).toBe(4)
    expect(FINGERS.map((f) => f.color)).toEqual(['#FF5A5F', '#FF9F43', '#FFD93D', '#4ADE80'])
  })
})
