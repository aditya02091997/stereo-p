// Makes the phone's Back button close the top thing she opened, instead of the whole app.
// Every open screen, panel or menu is a layer. The browser's history holds one step per layer,
// and the address never changes, because Spotify sign-in needs an exact match.
import { useEffect, useRef } from 'react'

/** Higher levels close first, whatever order they opened in. */
export const LEVEL = { tab: 1, list: 2, player: 3, wake: 4, premium: 5, menu: 6, sheet: 7 } as const

type Layer = { level: number; close: () => void }
let layers: Layer[] = []
let running = false
let queued = false
let rewinding: ReturnType<typeof setTimeout> | undefined // set while our own step back is on its way

const depth = () => Number((history.state as { depth?: number } | null)?.depth ?? 0)

/** Makes the history match what is open. */
function match() {
  queued = false
  if (!running || rewinding !== undefined) return
  const extra = depth() - layers.length
  for (let i = extra; i < 0; i++) history.pushState({ depth: depth() + 1 }, '')
  if (extra <= 0) return
  rewinding = setTimeout(() => (rewinding = undefined), 1000) // in case the browser never answers
  history.go(-extra)
}
// Waits for React to finish, so closing one thing while opening another counts as one change.
function matchSoon() {
  if (queued) return
  queued = true
  queueMicrotask(match)
}

function onPop() {
  if (rewinding !== undefined) {
    clearTimeout(rewinding)
    rewinding = undefined
    return match()
  }
  while (layers.length > depth()) {
    const top = layers.reduce((a, b) => (b.level >= a.level ? b : a))
    layers = layers.filter((layer) => layer !== top)
    top.close()
  }
  matchSoon()
}

/** Listens for Back while the app is on screen. */
export function startBack() {
  running = true
  window.addEventListener('popstate', onPop)
  window.addEventListener('pageshow', matchSoon)
  matchSoon()
  return () => {
    running = false
    clearTimeout(rewinding)
    rewinding = undefined
    window.removeEventListener('popstate', onPop)
    window.removeEventListener('pageshow', matchSoon)
  }
}

/** While `open` is true, Back calls `close`. */
export function useBack(open: boolean, level: number, close: () => void) {
  const latest = useRef(close)
  useEffect(() => {
    latest.current = close
  })
  useEffect(() => {
    if (!open) return
    const layer: Layer = { level, close: () => latest.current() }
    layers = [...layers, layer]
    matchSoon()
    return () => {
      layers = layers.filter((other) => other !== layer)
      matchSoon()
    }
  }, [open, level])
}

const LENGTH_KEY = 'remote.steps'
/** Call just before leaving for Spotify, so its pages can be skipped afterwards. */
export function rememberSteps() {
  history.pushState({ depth: depth() + 1 }, '') // drops any forward steps, so the length is exact
  sessionStorage.setItem(LENGTH_KEY, String(history.length))
}
/** After sign-in, goes back to the page she left from, so Back never reopens Spotify's sign-in. */
export function skipSignInPages(): boolean {
  const before = Number(sessionStorage.getItem(LENGTH_KEY))
  sessionStorage.removeItem(LENGTH_KEY)
  // Browsers stop counting at 50. A shorter history means sign-in came back in another window.
  if (!before || history.length <= before || history.length >= 50) return false
  history.go(before - 1 - history.length)
  return true
}
