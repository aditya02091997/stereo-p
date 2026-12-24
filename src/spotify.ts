import { getAccessToken } from './auth'

export type Image = { url: string; width: number | null }
export type Track = {
  id: string
  uri: string
  name: string
  duration_ms: number
  explicit: boolean
  external_urls: { spotify?: string }
  artists?: { name: string }[]
  album?: { name: string; images: Image[] }
  // Podcast episodes use these instead of artists and album.
  show?: { name: string }
  images?: Image[]
}
export type Device = {
  id: string | null
  name: string
  type: string
  is_active: boolean
  is_restricted: boolean
  supports_volume: boolean
  volume_percent: number | null
}
export type Repeat = 'off' | 'context' | 'track'
export type Playback = {
  device: Device
  is_playing: boolean
  progress_ms: number | null
  item: Track | null
  shuffle_state: boolean
  repeat_state: Repeat
  actions?: { disallows?: Record<string, boolean> }
}

export class ApiError extends Error {
  status: number
  retryAfter: number
  constructor(message: string, status: number, retryAfter = 0) {
    super(message)
    this.status = status
    this.retryAfter = retryAfter
  }
}

async function toError(response: Response) {
  const body = await response.json().catch(() => ({}))
  const reason: string | undefined = body.error?.reason
  const { status } = response
  if (status === 429) {
    const wait = Math.max(Number(response.headers.get('Retry-After')) || 5, 1)
    const text =
      reason === 'QUOTA_EXCEEDED'
        ? 'The app has used up its Spotify requests for now. Your music keeps playing. Try again later.'
        : 'Too many requests at once. Wait a few seconds and try again.'
    return new ApiError(text, status, wait)
  }
  if (status === 404) return new ApiError('Spotify can’t find that device. Open Spotify on it, then choose it here.', status)
  if (status === 403) {
    const text =
      reason === 'PREMIUM_REQUIRED'
        ? 'This Spotify account needs Premium to control playback.'
        : 'Spotify blocked that. Check that this account has Premium and is on the app’s user list. Some items also can’t be skipped.'
    return new ApiError(text, status)
  }
  return new ApiError(body.error?.message || `Spotify returned an error (${status}).`, status)
}

async function request(method: string, path: string, body?: unknown, signal?: AbortSignal) {
  const send = (token: string) =>
    fetch(`https://api.spotify.com/v1${path}`, {
      method,
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })

  const token = await getAccessToken()
  let response = await send(token)
  if (response.status === 401) response = await send(await getAccessToken(token))
  if (!response.ok) throw await toError(response)
  return response
}

const on = (device: string | null, extra: Record<string, string> = {}) => {
  const params = new URLSearchParams({ ...extra, ...(device ? { device_id: device } : {}) }).toString()
  return params ? `?${params}` : ''
}

export async function getPlayback(): Promise<Playback | null> {
  const response = await request('GET', '/me/player?additional_types=episode')
  return response.status === 204 ? null : response.json()
}

export async function getDevices(): Promise<Device[]> {
  return (await (await request('GET', '/me/player/devices')).json()).devices
}

export const PAGE_SIZE = 10 // the most Spotify allows per search request

export type Page = { tracks: Track[]; hasMore: boolean }
const cache = new Map<string, Page>()

export async function searchTracks(query: string, offset: number, signal?: AbortSignal): Promise<Page> {
  const key = `${offset}:${query.toLowerCase()}`
  const cached = cache.get(key)
  if (cached) return cached
  const params = new URLSearchParams({ q: query, type: 'track', limit: String(PAGE_SIZE), offset: String(offset) })
  const { tracks } = await (await request('GET', `/search?${params}`, undefined, signal)).json()
  const page = { tracks: tracks.items.filter(Boolean) as Track[], hasMore: tracks.next !== null }
  cache.set(key, page)
  return page
}

export const playTracks = (device: string | null, uris: string[], position: number) =>
  request('PUT', `/me/player/play${on(device)}`, { uris, offset: { position } })
export const resume = (device: string | null) => request('PUT', `/me/player/play${on(device)}`)
export const pause = (device: string | null) => request('PUT', `/me/player/pause${on(device)}`)
export const next = (device: string | null) => request('POST', `/me/player/next${on(device)}`)
export const previous = (device: string | null) => request('POST', `/me/player/previous${on(device)}`)
export const seek = (device: string | null, ms: number) =>
  request('PUT', `/me/player/seek${on(device, { position_ms: String(Math.round(ms)) })}`)
export const setVolume = (device: string | null, percent: number) =>
  request('PUT', `/me/player/volume${on(device, { volume_percent: String(percent) })}`)
export const setShuffle = (device: string | null, state: boolean) =>
  request('PUT', `/me/player/shuffle${on(device, { state: String(state) })}`)
export const setRepeat = (device: string | null, state: Repeat) =>
  request('PUT', `/me/player/repeat${on(device, { state })}`)
export const transfer = (device: string) => request('PUT', '/me/player', { device_ids: [device] })
