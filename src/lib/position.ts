import { useSyncExternalStore } from 'react'

/**
 * Where the song is right now, kept outside React so that each second only redraws the parts that move.
 * While she drags the slider or circles the wheel, everything shows the dragged time instead.
 */
let song = { at: 0, readAt: 0, playing: false, length: 0 }
let drag: number | null = null
let timer: ReturnType<typeof setInterval> | undefined
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())

function clockwork() {
  const needed = song.playing && listeners.size > 0
  if (needed && !timer) timer = setInterval(() => document.hidden || tell(), 250)
  if (!needed && timer) {
    clearInterval(timer)
    timer = undefined
  }
}

export const position = {
  set(next: typeof song) {
    song = next
    clockwork()
    tell()
  },
  drag(ms: number | null) {
    drag = ms
    tell()
  },
  /** Milliseconds into the song. */
  now: () => drag ?? Math.min(song.at + (song.playing ? Date.now() - song.readAt : 0), song.length),
  subscribe(listener: () => void) {
    listeners.add(listener)
    clockwork()
    return () => {
      listeners.delete(listener)
      clockwork()
    }
  },
}

/** Whole seconds, so a part using this redraws once a second at most. */
export const useSeconds = () => useSyncExternalStore(position.subscribe, () => Math.floor(position.now() / 1000))
