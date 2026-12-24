import { useEffect, useRef } from 'react'
import { artistsOf } from '../format'
import { mix, type Theme } from '../lib/themes'
import { Icon } from '../parts'
import type { Track } from '../spotify'
import { isSameSong } from '../usePlayer'

const ROW = 33

/** The click-wheel player's song list. Real buttons in a scrolling list, so it also works by touch, keys and screen reader. */
export function SongMenu({ songs, selected, current, theme, onPick }: { songs: Track[] | null; selected: number; current: Track; theme: Theme; onPick: (index: number) => void }) {
  const list = useRef<HTMLUListElement>(null)
  useEffect(() => {
    const box = list.current
    if (!box) return
    const top = selected * ROW
    if (top < box.scrollTop || top + ROW > box.scrollTop + box.clientHeight) box.scrollTop = top - 5 * ROW
  }, [selected, songs])

  if (!songs?.length) return <p className="menu note">{songs ? 'No list to show for this song.' : 'Loading songs…'}</p>
  const bar = `linear-gradient(${mix(theme.key, '#FFFFFF', 0.32)}, ${theme.key} 50%, ${mix(theme.key, theme.keyLip, 0.6)})`
  return (
    <ul className="menu" ref={list} aria-label="Songs">
      {songs.map((song, i) => {
        const chosen = i === selected
        const now = isSameSong(current, song)
        return (
          <li key={i}>
            <button type="button" onClick={() => onPick(i)} style={chosen ? { background: bar, color: '#fff' } : undefined} aria-label={`Play ${song.name} by ${artistsOf(song)}${now ? ', playing now' : ''}`}>
              <span>{song.name}</span>
              {now && <Icon name="play" size={15} colour={chosen ? '#fff' : theme.key} />}
              <svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6" fill="none" stroke={chosen ? '#fff' : '#7D838D'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
