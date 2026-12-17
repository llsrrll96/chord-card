import { splitNote } from '../lib/deck.js'

// "F♯" → 알파벳은 크게, 기호(♯ ♭)는 오른쪽 위에 작게
export default function NoteGlyph({ note, className = '' }) {
  const { letter, accidental } = splitNote(note)
  return (
    <span className={`note ${className}`} aria-label={note}>
      {letter}
      {accidental && <sup className="acc">{accidental}</sup>}
    </span>
  )
}
