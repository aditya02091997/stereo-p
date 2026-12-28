import { useCallback, useEffect, useRef, useState } from 'react'
import { SignedOutError } from './auth'
import { position } from './lib/position'
import * as api from './spotify'
import { ApiError, type Device, type Playback, type Repeat, type Track } from './spotify'

const POLL_MS = 10_000 // Spotify doesn't push changes, so ask now and then
const SETTLE_MS = 500 // Spotify takes a moment to report a change after a command
const CATCH_UP_MS = 3000 // how long Spotify may keep reporting the old song after a new one starts
const RESTART_AFTER_MS = 3000 // later than this, Previous restarts the song
const WAKE_MS = 10_000 // a phone can take a few seconds to appear after Spotify opens
const WAKE_GAP_MS = 1500

/** Playback plus the moment it was read, so the progress bar can move between reads. */
export type Snapshot = Playback & { readAt: number }
type Command = (device: string | null) => Promise<unknown>
type Job = {
  command: Command
  preview?: Partial<Playback>
  accept?: (value: Playback | null) => boolean
  onStart?: () => void
  /** Only for starting songs: the playlist, if any, and the same command from part-way through the song. */
  start?: { contextUri?: string; from: (positionMs: number) => Command }
  /** Set on a job started from "Wake up Spotify": what to keep there if it fails. */
  held?: Job
}
/** The list this app last started. */
export type Started = { tracks: Track[]; contextUri?: string }

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function positionOf(p: Snapshot, now: number) {
  const elapsed = p.is_playing ? now - p.readAt : 0
  return Math.min((p.progress_ms ?? 0) + elapsed, p.item?.duration_ms ?? 0)
}

/** Spotify sometimes plays another release of the same song, and names the one that was asked for. */
export const isSameSong = (item: Track | null | undefined, wanted: Track) =>
  !!item && (item.uri === wanted.uri || item.linked_from?.uri === wanted.uri || wanted.linked_from?.uri === item.uri)

/**
 * She may have started the music in Spotify herself. Then it should carry on, not start again.
 * A playlist, or a song she had paused, needs nothing sent if it is already going. A song on its own is sent again
 * from the same place, so that the rest of her list follows it.
 */
function carryOn(job: Job, now: Playback | null, readAt: number): Job {
  if (!now?.is_playing || !now.item || !job.preview?.is_playing) return job
  const { start, preview } = job
  if (preview.item && !isSameSong(now.item, preview.item)) return job
  const at = () => (now.progress_ms ?? 0) + Date.now() - readAt
  const going = { ...preview, item: now.item, progress_ms: at() }
  if (!start || (start.contextUri && now.context?.uri === start.contextUri)) return { ...job, command: async () => {}, preview: going }
  return preview.item ? { ...job, command: (device) => start.from(at())(device), preview: going } : job
}

/** Worth trying again soon: no connection, too many requests, or trouble at Spotify. */
const passing = (cause: unknown) => cause instanceof TypeError || (cause instanceof ApiError && (cause.status === 429 || cause.status >= 500))

const usable = (devices: Device[]) => devices.filter((d) => d.id && !d.is_restricted)
const best = (devices: Device[]) => devices.find((d) => d.is_active) ?? (devices.length === 1 ? devices[0] : undefined)

export function usePlayer(onSignedOut: (message: string) => void) {
  const [playback, setPlayback] = useState<Snapshot | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [devices, setDevices] = useState<Device[] | null>(null) // null means still looking
  const [pickerOpen, setPickerOpen] = useState(false)
  const [wake, setWake] = useState<{ track: Track | null; contextUri?: string } | null>(null) // no device: ask her to open Spotify
  const [needsPremium, setNeedsPremium] = useState(false)
  const [started, setStarted] = useState<Started | null>(null)

  const latest = useRef<Snapshot | null>(null)
  const version = useRef(0) // a read that started before the newest command is out of date
  const pausedUntil = useRef(0)
  const waiting = useRef<Job | null>(null) // what to do once a device, or Premium, is there
  const looking = useRef(false)
  const lookUntil = useRef(0)

  const show = useCallback((value: Snapshot | null) => {
    latest.current = value
    position.set({
      at: value?.progress_ms ?? 0,
      readAt: value?.readAt ?? 0,
      playing: value?.is_playing ?? false,
      length: value?.item?.duration_ms ?? 0,
    })
    setPlayback(value)
  }, [])

  const fail = useCallback(
    (cause: unknown) => {
      if (cause instanceof SignedOutError) return onSignedOut(cause.message)
      if (cause instanceof ApiError && cause.status === 429) {
        pausedUntil.current = Date.now() + cause.retryAfter * 1000
      }
      const offline = cause instanceof TypeError
      setError(offline ? 'No connection to Spotify. Check your internet.' : (cause as Error).message)
    },
    [onSignedOut],
  )

  /** Reads what is playing. Returns false when the answer was still the old song. */
  const refresh = useCallback(
    async (accept?: Job['accept'], quiet = false) => {
      if (Date.now() < pausedUntil.current) return true
      const mine = version.current
      try {
        const value = await api.getPlayback()
        if (mine !== version.current) return true
        if (accept && !accept(value)) return false
        show(value && { ...value, readAt: Date.now() })
      } catch (cause) {
        // A background read that fails while offline says nothing: she didn't ask for anything.
        if (!(quiet && cause instanceof TypeError)) fail(cause)
      } finally {
        setLoaded(true)
      }
      return true
    },
    [fail, show],
  )

  useEffect(() => {
    const read = () => {
      if (!document.hidden) void refresh(undefined, true)
    }
    read()
    const timer = setInterval(read, POLL_MS)
    document.addEventListener('visibilitychange', read)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', read)
    }
  }, [refresh])

  // Read again just after the current song should have ended.
  useEffect(() => {
    if (!playback?.is_playing || !playback.item) return
    const left = playback.item.duration_ms - positionOf(playback, Date.now())
    if (left <= 0) return
    const timer = setTimeout(() => {
      if (!document.hidden) void refresh(undefined, true)
    }, left + SETTLE_MS)
    return () => clearTimeout(timer)
  }, [playback, refresh])

  const loadDevices = useCallback(async () => {
    try {
      const found = await api.getDevices()
      setDevices(found)
      return found
    } catch (cause) {
      setDevices([])
      fail(cause)
      return null
    }
  }, [fail])

  const openPicker = useCallback(() => {
    waiting.current = null
    setPickerOpen(true)
    void loadDevices()
  }, [loadDevices])

  /** Keeps the job, then shows either the device list or "Wake up Spotify". */
  const holdFor = useCallback((job: Job, found: Device[]) => {
    waiting.current = job
    if (usable(found).length > 0) setPickerOpen(true)
    else {
      const contextUri = job.start?.contextUri
      // A whole playlist has no first song yet, so don't show whatever played before.
      setWake({ track: job.preview?.item ?? (contextUri ? null : (latest.current?.item ?? null)), contextUri })
    }
  }, [])

  const send = useCallback(
    async function attempt(job: Job, device: Device | null, retried = false): Promise<void> {
      const mine = ++version.current
      setError(null)
      const before = latest.current
      const base: Playback | null = before ?? (device && { device, is_playing: false, progress_ms: 0, item: null, shuffle_state: false, repeat_state: 'off' })
      if (base && job.preview) {
        const now = Date.now()
        show({ ...base, progress_ms: before ? positionOf(before, now) : 0, ...(device ? { device } : {}), readAt: now, ...job.preview })
      }
      job.onStart?.()
      try {
        await job.command(device?.id ?? null)
      } catch (cause) {
        const newest = mine === version.current
        const kept = job.held ?? job // without a place in the song, which would be out of date by then
        if (newest) show(before)
        if (newest && job.held && passing(cause)) holdFor(kept, [])
        if (!(cause instanceof ApiError)) return fail(cause)
        if (cause.kind === 'premium') {
          waiting.current = kept
          return setNeedsPremium(true)
        }
        if (cause.kind !== 'no-device') return fail(cause)
        if (!newest) return
        // The device went to sleep. Use another if the choice is obvious, otherwise ask.
        const found = await loadDevices()
        if (!found || mine !== version.current) return
        const other = best(usable(found))
        if (other && other.id !== device?.id && !retried) return attempt({ ...kept, held: job.held }, other, true)
        return holdFor(kept, found.filter((d) => d.id !== device?.id || d.is_active))
      }
      // After a new song starts, Spotify can report the old one for a moment. Don't flip back to it.
      const until = Date.now() + CATCH_UP_MS
      await wait(SETTLE_MS)
      while (mine === version.current) {
        if (await refresh(Date.now() < until ? job.accept : undefined)) return
        await wait(SETTLE_MS)
      }
    },
    [fail, holdFor, loadDevices, refresh, show],
  )

  /** Runs a job on the current device, or finds one first. */
  const run = useCallback(
    async (job: Job) => {
      const current = latest.current?.device
      if (current) return send(job, current)
      const found = await loadDevices()
      if (!found) return
      const target = best(usable(found))
      return target ? send(job, target) : holdFor(job, found)
    },
    [holdFor, loadDevices, send],
  )

  /** Looks for her phone again, for as long as given, and starts the waiting song if it has appeared. */
  const lookAgain = useCallback(
    async (forMs = 0) => {
      lookUntil.current = Math.max(lookUntil.current, Date.now() + forMs)
      if (looking.current) return
      looking.current = true
      setError(null)
      try {
        for (;;) {
          const job = waiting.current
          if (!job || document.hidden) return
          let found: Device[]
          try {
            found = await api.getDevices()
          } catch (cause) {
            if (waiting.current !== job) return
            // Phones often lose the connection for a moment while switching apps.
            const left = lookUntil.current - Date.now()
            const pause = cause instanceof ApiError ? cause.retryAfter * 1000 : 0
            if (!passing(cause) || left <= pause) return fail(cause)
            await wait(Math.max(pause, Math.min(left, WAKE_GAP_MS)))
            continue
          }
          if (waiting.current !== job) return
          setDevices(found)
          const here = usable(found)
          if (here.length === 0) {
            const left = lookUntil.current - Date.now()
            if (left <= 0) return setError('Still can’t find your phone. Play something in Spotify first.')
            await wait(Math.min(left, WAKE_GAP_MS))
            continue
          }
          const target = best(here)
          const now = target ? await api.getPlayback().catch(() => wait(SETTLE_MS).then(api.getPlayback)).catch(() => null) : null // if this fails twice, just start her song
          const readAt = Date.now()
          if (waiting.current !== job) return
          setWake(null)
          if (!target) return setPickerOpen(true)
          waiting.current = null
          void send({ ...carryOn(job, now, readAt), held: job }, target)
          return
        }
      } finally {
        looking.current = false
      }
    },
    [fail, send],
  )

  // Coming back from Spotify is enough. She doesn't have to pick the song again.
  useEffect(() => {
    if (!wake) return
    const look = () => {
      if (!document.hidden) void lookAgain(WAKE_MS)
    }
    document.addEventListener('visibilitychange', look)
    window.addEventListener('focus', look)
    return () => {
      document.removeEventListener('visibilitychange', look)
      window.removeEventListener('focus', look)
    }
  }, [wake, lookAgain])

  const chooseDevice = (device: Device) => {
    const job = waiting.current
    waiting.current = null
    setPickerOpen(false)
    return send(job ?? { command: () => api.transfer(device.id!), preview: { device }, accept: (p) => p?.device.id === device.id }, device)
  }

  const play = (from: (positionMs?: number) => Command, track: Track, list: Started, onStart?: () => void) =>
    run({
      command: from(),
      start: { contextUri: list.contextUri, from },
      preview: { item: track, is_playing: true, progress_ms: 0 },
      accept: (p) => isSameSong(p?.item, track),
      onStart: () => {
        setStarted(list)
        onStart?.()
      },
    })

  const skip = (command: Command) => {
    const old = latest.current?.item?.uri
    return run({ command, accept: (p) => p?.item?.uri !== old })
  }

  return {
    playback,
    loaded,
    error,
    setError,
    dismissError: () => setError(null),
    devices,
    pickerOpen,
    openPicker,
    closePicker: () => {
      waiting.current = null
      setPickerOpen(false)
    },
    loadDevices,
    chooseDevice,
    wake,
    lookAgain,
    forgetWake: () => {
      waiting.current = null
      setError(null)
      setWake(null)
    },
    needsPremium,
    closePremium: () => {
      waiting.current = null
      setNeedsPremium(false)
    },
    retryPremium: () => {
      const job = waiting.current
      waiting.current = null
      setNeedsPremium(false)
      return job ? run(job) : refresh()
    },
    started,
    /** Plays the songs loaded in a list, starting at one of them. */
    playFrom: (tracks: Track[], index: number, onStart?: () => void) =>
      play((ms) => (d) => api.playTracks(d, tracks.map((t) => t.uri), index, ms), tracks[index], { tracks }, onStart),
    /** Plays a whole playlist, including songs that aren't loaded here. */
    playList: (contextUri: string, tracks: Track[], index: number | null, onStart?: () => void) => {
      const from = (ms?: number): Command => (d) => api.playContext(d, contextUri, index === null ? undefined : tracks[index].uri, ms)
      if (index !== null) return play(from, tracks[index], { tracks, contextUri }, onStart)
      // With shuffle on, Spotify picks the first song, so don't guess which one.
      const old = latest.current?.item?.uri
      return run({
        command: from(),
        start: { contextUri, from },
        preview: { is_playing: true },
        accept: (p) => p?.context?.uri === contextUri || (!!p?.item && p.item.uri !== old),
        onStart: () => {
          setStarted({ tracks, contextUri })
          onStart?.()
        },
      })
    },
    toggle: () => {
      const playing = !!latest.current?.is_playing
      return run({ command: playing ? api.pause : api.resume, preview: { is_playing: !playing }, accept: (p) => !!p?.is_playing === !playing })
    },
    next: () => skip(api.next),
    previous: () => {
      if (position.now() > RESTART_AFTER_MS) return run({ command: (d) => api.seek(d, 0), preview: { progress_ms: 0 } })
      return skip(api.previous)
    },
    seek: (ms: number) => run({ command: (d) => api.seek(d, ms), preview: { progress_ms: ms } }),
    toggleShuffle: () => {
      const state = !latest.current?.shuffle_state
      return run({ command: (d) => api.setShuffle(d, state), preview: { shuffle_state: state }, accept: (p) => p?.shuffle_state === state })
    },
    cycleRepeat: () => {
      const order: Repeat[] = ['off', 'context', 'track']
      const state = order[(order.indexOf(latest.current?.repeat_state ?? 'off') + 1) % 3]
      return run({ command: (d) => api.setRepeat(d, state), preview: { repeat_state: state }, accept: (p) => p?.repeat_state === state })
    },
  }
}

export type Player = ReturnType<typeof usePlayer>
