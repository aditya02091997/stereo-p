import { useCallback, useEffect, useRef, useState } from 'react'
import { SignedOutError } from './auth'
import * as api from './spotify'
import { ApiError, type Device, type Playback, type Repeat, type Track } from './spotify'

const POLL_MS = 10_000 // Spotify doesn't push changes, so ask now and then
const SETTLE_MS = 500 // Spotify takes a moment to report a change after a command

/** Playback plus the moment it was read, so the progress bar can move between reads. */
export type Snapshot = Playback & { readAt: number }
type Command = (device: string | null) => Promise<unknown>

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function positionOf(p: Snapshot, now: number) {
  const elapsed = p.is_playing ? now - p.readAt : 0
  return Math.min((p.progress_ms ?? 0) + elapsed, p.item?.duration_ms ?? 0)
}

export function usePlayer(onSignedOut: (message: string) => void) {
  const [playback, setPlayback] = useState<Snapshot | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [devices, setDevices] = useState<Device[] | null>(null) // null means still looking
  const [pickerOpen, setPickerOpen] = useState(false)

  const latest = useRef<Snapshot | null>(null)
  const version = useRef(0) // a read that started before the newest command is out of date
  const pausedUntil = useRef(0)
  const waiting = useRef<Command | null>(null) // what to do once a device is chosen

  const show = useCallback((value: Snapshot | null) => {
    latest.current = value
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

  const refresh = useCallback(async () => {
    if (Date.now() < pausedUntil.current) return
    const started = version.current
    try {
      const value = await api.getPlayback()
      if (started === version.current) show(value && { ...value, readAt: Date.now() })
    } catch (cause) {
      fail(cause)
    } finally {
      setLoaded(true)
    }
  }, [fail, show])

  useEffect(() => {
    const read = () => {
      if (!document.hidden) void refresh()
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
      if (!document.hidden) void refresh()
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

  const send = useCallback(
    async (command: Command, device: string | null, preview?: Partial<Playback>) => {
      const mine = ++version.current
      setError(null)
      const before = latest.current
      if (before && preview) {
        const now = Date.now()
        show({ ...before, progress_ms: positionOf(before, now), readAt: now, ...preview })
      }
      try {
        await command(device)
      } catch (cause) {
        if (mine === version.current) show(before)
        if (cause instanceof ApiError && cause.status === 404) {
          waiting.current = command
          setPickerOpen(true)
          void loadDevices()
        } else {
          fail(cause)
        }
        return
      }
      await wait(SETTLE_MS)
      if (mine === version.current) await refresh()
    },
    [fail, loadDevices, refresh, show],
  )

  /** Runs a command on the current device, or finds one first. */
  const run = useCallback(
    async (command: Command, preview?: Partial<Playback>) => {
      const current = latest.current?.device
      if (current) return send(command, current.id, preview)

      const found = await loadDevices()
      if (!found) return
      const usable = found.filter((d) => d.id && !d.is_restricted)
      const target = usable.find((d) => d.is_active) ?? (usable.length === 1 ? usable[0] : undefined)
      if (target) return send(command, target.id, preview)
      waiting.current = command
      setPickerOpen(true)
    },
    [loadDevices, send],
  )

  const chooseDevice = (device: Device) => {
    const command = waiting.current
    waiting.current = null
    setPickerOpen(false)
    if (command) return send(command, device.id)
    return send(() => api.transfer(device.id!), device.id, { device })
  }

  return {
    playback,
    loaded,
    error,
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
    playFrom: (tracks: Track[], index: number) =>
      run((d) => api.playTracks(d, tracks.map((t) => t.uri), index), {
        item: tracks[index],
        is_playing: true,
        progress_ms: 0,
      }),
    toggle: () => (latest.current?.is_playing ? run(api.pause, { is_playing: false }) : run(api.resume, { is_playing: true })),
    next: () => run(api.next),
    previous: () => run(api.previous),
    seek: (ms: number) => run((d) => api.seek(d, ms), { progress_ms: ms }),
    setVolume: (percent: number) =>
      run((d) => api.setVolume(d, percent), {
        device: { ...latest.current!.device, volume_percent: percent },
      }),
    toggleShuffle: () => {
      const state = !latest.current?.shuffle_state
      return run((d) => api.setShuffle(d, state), { shuffle_state: state })
    },
    cycleRepeat: () => {
      const order: Repeat[] = ['off', 'context', 'track']
      const state = order[(order.indexOf(latest.current?.repeat_state ?? 'off') + 1) % 3]
      return run((d) => api.setRepeat(d, state), { repeat_state: state })
    },
  }
}

export type Player = ReturnType<typeof usePlayer>
