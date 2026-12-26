import type { Track } from '../spotify'

export type Era = 'turntable' | 'radio' | 'cassette' | 'cd' | 'wheel' | 'modern'
export const ERA_NAMES: Record<Era, string> = {
  turntable: 'Turntable',
  radio: 'Transistor radio',
  cassette: 'Cassette player',
  cd: 'CD player',
  wheel: 'Click-wheel player',
  modern: 'Touchscreen player',
}

/** Spotify sends 1977, 1977-05 or 1977-05-20, and sometimes nothing (or 0000 for an unknown year). */
export function yearOf(track: Pick<Track, 'album'> | null | undefined): number | null {
  const year = Number(/^\d{4}/.exec(track?.album?.release_date ?? '')?.[0])
  return year > 0 ? year : null
}

/** The only place the era years are written down. */
export function eraOf(year: number | null): Era {
  if (!year || year >= 2016) return 'modern'
  if (year < 1970) return 'turntable'
  if (year < 1980) return 'radio'
  if (year < 1990) return 'cassette'
  return year < 2000 ? 'cd' : 'wheel'
}
