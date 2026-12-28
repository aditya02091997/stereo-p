import { getAccessToken } from './auth'

export type Image = { url: string; width: number | null }
export type Track = {
  id: string | null
  uri: string
  type?: string
  name: string
  duration_ms: number
  explicit: boolean
  external_urls: { spotify?: string }
  artists?: { name: string }[]
  album?: { name: string; images: Image[]; release_date?: string | null }
  is_local?: boolean
  is_playable?: boolean
  /** The song that was asked for, when Spotify played another release of it. */
  linked_from?: { uri: string }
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
  context?: { uri: string } | null
  shuffle_state: boolean
  repeat_state: Repeat
  actions?: { disallows?: Record<string, boolean> }
}

export class ApiError extends Error {
  status: number
  retryAfter: number
  kind?: 'no-device' | 'premium'
  constructor(message: string, status: number, retryAfter = 0, kind?: ApiError['kind']) {
    super(message)
    this.status = status
    this.retryAfter = retryAfter
    this.kind = kind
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
  if (status === 404) {
    const about: string = body.error?.message ?? ''
    if (reason === 'NO_ACTIVE_DEVICE' || !about || /device/i.test(about)) {
      return new ApiError('Spotify can’t find that device. Open Spotify on it, then choose it here.', status, 0, 'no-device')
    }
    return new ApiError('Spotify couldn’t find that. It may have been removed.', status)
  }
  if (status === 403) {
    const text =
      reason === 'PREMIUM_REQUIRED'
        ? 'This Spotify account needs Premium to control playback.'
        : 'Spotify blocked that. Check that this account has Premium and is on the app’s user list. Some items also can’t be skipped.'
    return new ApiError(text, status, 0, reason === 'PREMIUM_REQUIRED' ? 'premium' : undefined)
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

export const SEARCH_PAGE = 10 // the most Spotify allows per search request

export type Page = { tracks: Track[]; hasMore: boolean }
const cache = new Map<string, Page>()
export const clearSearches = () => cache.clear()

export async function searchTracks(query: string, offset: number, signal?: AbortSignal): Promise<Page> {
  const key = `${offset}:${query.toLowerCase()}`
  const cached = cache.get(key)
  if (cached) return cached
  const params = new URLSearchParams({ q: query, type: 'track', limit: String(SEARCH_PAGE), offset: String(offset) })
  const { tracks } = await (await request('GET', `/search?${params}`, undefined, signal)).json()
  const page = { tracks: tracks.items.filter(isPlayable) as Track[], hasMore: tracks.next !== null }
  cache.set(key, page)
  return page
}

/** Lists can hold gaps, local files, podcasts and songs that aren't available where she is. */
export const isPlayable = (item: Track | null | undefined): item is Track =>
  !!item && !item.is_local && item.is_playable !== false && item.uri.startsWith('spotify:track:')

export type Playlist = { id: string; uri: string; name: string; images: Image[] | null; items?: { total: number } }
/** One page of a longer list. `next` is where the following page starts, or null at the end. */
export type ListPage<T> = { items: T[]; next: number | null; total: number }
type RawPage<T> = { items: (T | null)[]; next: string | null; total: number }

async function listPage<Raw, T>(path: string, limit: number, offset: number, pick: (raw: Raw) => T | null): Promise<ListPage<T>> {
  const join = path.includes('?') ? '&' : '?'
  const page: RawPage<Raw> = await (await request('GET', `${path}${join}limit=${limit}&offset=${offset}`)).json()
  return {
    items: page.items.flatMap((raw) => (raw ? (pick(raw) ?? []) : [])),
    next: page.next === null ? null : offset + limit, // counts the skipped entries too
    total: page.total,
  }
}
const song = (item: Track | null | undefined) => (isPlayable(item) ? item : null)

/** Songs she plays most, over roughly the last six months. */
export const getTopTracks = () => listPage<Track, Track>('/me/top/tracks?time_range=medium_term', 24, 0, song)
export const getLikedSongs = (offset: number) => listPage<{ track: Track | null }, Track>('/me/tracks', 50, offset, (entry) => song(entry.track))
export const getPlaylists = (offset: number) => listPage<Playlist, Playlist>('/me/playlists', 50, offset, (playlist) => playlist)
export const getPlaylistSongs = (id: string, offset: number) =>
  listPage<{ item: Track | null }, Track>(`/playlists/${encodeURIComponent(id)}/items`, 50, offset, (entry) => song(entry.item))

export async function getQueue(): Promise<Track[]> {
  const body: { currently_playing: Track | null; queue: (Track | null)[] } = await (await request('GET', '/me/player/queue')).json()
  return [body.currently_playing, ...body.queue].filter(isPlayable)
}

const from = (positionMs?: number) => (positionMs === undefined ? {} : { position_ms: Math.round(positionMs) })

export const playTracks = (device: string | null, uris: string[], position: number, positionMs?: number) =>
  request('PUT', `/me/player/play${on(device)}`, { uris, offset: { position }, ...from(positionMs) })
/** Plays a whole playlist, from the start or from one of its songs. */
export const playContext = (device: string | null, contextUri: string, songUri?: string, positionMs?: number) =>
  request('PUT', `/me/player/play${on(device)}`, { context_uri: contextUri, ...(songUri ? { offset: { uri: songUri } } : {}), ...from(positionMs) })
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
