import type { Track } from './spotify'

export const artistsOf = (track: Track) =>
  track.artists?.map((artist) => artist.name).join(', ') ?? track.show?.name ?? ''

/** Smallest cover that is still sharp at the given pixel size. Spotify lists the largest first. */
export function artOf(track: Track, size: number) {
  const images = track.album?.images ?? track.images ?? []
  return (images.findLast((image) => (image.width ?? 0) >= size) ?? images[0])?.url
}

export function clock(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
