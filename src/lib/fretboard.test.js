import { describe, it, expect } from 'vitest'
import { FULL, NATURAL, SHARP, FLAT } from './deck.js'
import {
  noteToPc,
  fretsFor,
  isCorrect,
  buildFretDeck,
  noteNameAt,
  prefersFlat,
  STRING_OPEN_PC,
} from './fretboard.js'

describe('noteToPc', () => {
  it('기본음', () => {
    expect(NATURAL.map(noteToPc)).toEqual([0, 2, 4, 5, 7, 9, 11])
  })

  it('샵/플랫 (이명동음 포함)', () => {
    expect(noteToPc(`F${SHARP}`)).toBe(6)
    expect(noteToPc(`B${FLAT}`)).toBe(10)
    expect(noteToPc(`E${SHARP}`)).toBe(noteToPc('F'))
    expect(noteToPc(`B${SHARP}`)).toBe(noteToPc('C'))
    expect(noteToPc(`C${FLAT}`)).toBe(noteToPc('B'))
    expect(noteToPc(`F${FLAT}`)).toBe(noteToPc('E'))
  })

  it('알 수 없는 음은 에러', () => {
    expect(() => noteToPc('H')).toThrow()
  })
})

describe('fretsFor', () => {
  it('6번줄: C=8프렛, F♯=2프렛, B♭=6프렛', () => {
    expect(fretsFor('C', 6)).toEqual([8])
    expect(fretsFor(`F${SHARP}`, 6)).toEqual([2])
    expect(fretsFor(`B${FLAT}`, 6)).toEqual([6])
  })

  it('5번줄: C=3프렛, A=개방현+12프렛', () => {
    expect(fretsFor('C', 5)).toEqual([3])
    expect(fretsFor('A', 5)).toEqual([0, 12])
  })

  it('6번줄 E는 개방현과 12프렛', () => {
    expect(fretsFor('E', 6)).toEqual([0, 12])
  })

  it('이명동음은 같은 위치: E♯=F(1프렛), B♯=C(8프렛), C♭=B(7프렛), F♭=E', () => {
    expect(fretsFor(`E${SHARP}`, 6)).toEqual(fretsFor('F', 6))
    expect(fretsFor(`E${SHARP}`, 6)).toEqual([1])
    expect(fretsFor(`B${SHARP}`, 6)).toEqual([8])
    expect(fretsFor(`C${FLAT}`, 6)).toEqual([7])
    expect(fretsFor(`F${FLAT}`, 6)).toEqual([0, 12])
  })

  it('21개 음 모두 6번줄, 5번줄에서 최소 한 곳은 있다', () => {
    for (const s of [6, 5]) {
      for (const n of FULL) expect(fretsFor(n, s).length).toBeGreaterThan(0)
    }
  })

  it('모든 줄의 계산이 서로 일치한다 (개방현+프렛 = 음)', () => {
    for (const s of Object.keys(STRING_OPEN_PC)) {
      for (const n of FULL) {
        for (const f of fretsFor(n, Number(s))) {
          expect((STRING_OPEN_PC[s] + f) % 12).toBe(noteToPc(n))
        }
      }
    }
  })
})

describe('isCorrect', () => {
  it('정답/오답 판정', () => {
    expect(isCorrect('C', 6, 8)).toBe(true)
    expect(isCorrect('C', 6, 7)).toBe(false)
    expect(isCorrect('E', 6, 12)).toBe(true)
    expect(isCorrect(`E${SHARP}`, 6, 1)).toBe(true)
  })
})

describe('buildFretDeck', () => {
  it('개수와 줄 범위', () => {
    const six = buildFretDeck(FULL, 30, '6')
    expect(six).toHaveLength(30)
    expect(new Set(six.map((c) => c.string))).toEqual(new Set([6]))

    const five = buildFretDeck(FULL, 30, '5')
    expect(new Set(five.map((c) => c.string))).toEqual(new Set([5]))
  })

  it('둘 다: 6번줄과 5번줄이 섞여 나온다', () => {
    const both = buildFretDeck(FULL, 200, 'both')
    const strings = new Set(both.map((c) => c.string))
    expect(strings).toEqual(new Set([6, 5]))
  })

  it('연속으로 같은 음이 나오지 않는다', () => {
    for (let t = 0; t < 100; t++) {
      const d = buildFretDeck(NATURAL, 40, 'both')
      for (let i = 1; i < d.length; i++) expect(d[i].note).not.toBe(d[i - 1].note)
    }
  })
})

describe('noteNameAt (힌트)', () => {
  it('6번줄: 개방현 E, 1프렛 F, 2프렛 F♯, 12프렛 E', () => {
    expect(noteNameAt(6, 0)).toBe('E')
    expect(noteNameAt(6, 1)).toBe('F')
    expect(noteNameAt(6, 2)).toBe(`F${SHARP}`)
    expect(noteNameAt(6, 12)).toBe('E')
  })

  it('5번줄: 개방현 A, 3프렛 C', () => {
    expect(noteNameAt(5, 0)).toBe('A')
    expect(noteNameAt(5, 3)).toBe('C')
  })

  it('♭ 선호: 6번줄 2프렛은 G♭, 5번줄 1프렛은 B♭', () => {
    expect(noteNameAt(6, 2, true)).toBe(`G${FLAT}`)
    expect(noteNameAt(5, 1, true)).toBe(`B${FLAT}`)
  })

  it('prefersFlat', () => {
    expect(prefersFlat(`B${FLAT}`)).toBe(true)
    expect(prefersFlat(`F${SHARP}`)).toBe(false)
    expect(prefersFlat('C')).toBe(false)
  })

  it('정답 프렛의 힌트 이름은 문제 음과 같은 음이다 (이명동음 포함)', () => {
    for (const s of [6, 5]) {
      for (const n of FULL) {
        for (const f of fretsFor(n, s)) {
          const name = noteNameAt(s, f, prefersFlat(n))
          expect(noteToPc(name)).toBe(noteToPc(n))
        }
      }
    }
  })

  it('♭ 문제의 정답 위치 힌트는 ♭ 이름 그대로 나온다', () => {
    const [f] = fretsFor(`B${FLAT}`, 6)
    expect(noteNameAt(6, f, prefersFlat(`B${FLAT}`))).toBe(`B${FLAT}`)
  })
})
