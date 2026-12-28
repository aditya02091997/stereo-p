import type { Device, Playback, Track } from '../spotify'
import { COVER, SONGS } from './prototype-data.js'

/** A pretend Spotify with the prototype's made-up songs. For tests and `npm run dev:fake` only. */
export type FakeOptions = {
  history?: 'full' | 'little' | 'none'
  liked?: boolean
  devices?: 'phone' | 'many' | 'none'
  premium?: boolean
  online?: boolean
  slow?: number
  broken?: boolean
  /** Extra songs with awkward names, to test layouts. */
  awkward?: boolean
}

const cover = (name: string) =>
  'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" width="640" height="640">${COVER[name]()}</svg>`)

export const makeTrack = (id: string, name: string, artists: string[], date: string | null, seconds: number, art: string): Track => ({
  id,
  uri: `spotify:track:${id}`,
  type: 'track',
  name,
  duration_ms: seconds * 1000,
  explicit: false,
  external_urls: { spotify: `https://open.spotify.com/track/${id}` },
  artists: artists.map((artist) => ({ name: artist })),
  album: { name, images: [{ url: cover(art), width: 640 }], release_date: date },
})

export const tracks = SONGS.map((s, i) => makeTrack(`fake${i}`, s.n, s.a.split(', '), s.y === null ? null : [`${s.y}`, `${s.y}-05`, `${s.y}-05-20`][i % 3], s.len, s.c))
/** What the small pictures in the player sheet show. Never real album art. */
export const sampleTrack = makeTrack('sample', 'Song name', ['Artist'], null, 200, 'sample')
export const awkwardTracks = [
  makeTrack('odd0', 'लग जा गले', ['Lata Mangeshkar'], '1964', 258, 'saffron'),
  makeTrack('odd1', 'तुझसे नाराज़ नहीं ज़िंदगी, हैरान हूँ मैं (From “Masoom”)', ['Anup Ghoshal', 'R. D. Burman'], '1983-01-01', 330, 'ferry'),
  makeTrack('odd2', 'The Extraordinarily Long and Winding Title of a Ballad (2011 Remastered Version) [Live]', ['First Artist With A Long Name', 'Second Artist', 'Third Artist', 'Fourth'], '1995', 612, 'lanterns'),
  makeTrack('odd3', 'पहला नशा & Déjà Vu / Señorita ♥', ['Udit Narayan', 'Sadhana Sargam', 'Someone Else Entirely'], '2004-02', 291, 'marine'),
  makeTrack('odd4', 'Supercalifragilisticexpialidocious (feat. Everyone Who Was Around That Day)', ['Zoë Ångström', 'মৌসুমী ভৌমিক', '椎名林檎'], '2022-11-04', 3725, 'cup'),
  makeTrack('odd6', "Don't Go Breaking My Heart", ['Elton John', 'Kiki Dee'], '1975-10-04', 275, 'kites'),
  makeTrack('odd7', 'पल पल दिल के पास तुम रहती हो जीवन मीठी प्यास ये कहती हो', ['Kishore Kumar'], '1973', 325, 'ferry'),
  makeTrack('odd8', 'A Very Long Seventies Title That Goes On (Single Version) - Remastered', ['An Artist With A Long Name', 'Another Artist'], '1979', 301, 'cup'),
  makeTrack('odd9', "They Don't Care About Us (Remastered Version)", ['Michael Jackson'], '1995-06-16', 284, 'lanterns'),
  makeTrack('odd10', 'कभी अलविदा ना कहना - The Whole Long Title Track (Extended Version)', ['Someone', 'Someone Else'], '2006', 305, 'marine'),
  makeTrack('odd5', 'Señorita Déjà Vu #1 (50%)', ['Beyoncé & Björk'], '1985', 201, 'train'),
]

const LISTS: { id: string; name: string; songs: number[] }[] = [
  { id: 'sundays', name: 'Slow Sundays', songs: [9, 22, 3, 20, 0, 10, 15] },
  { id: 'rain', name: 'Rain on the window', songs: [8, 20, 21, 7, 19, 1] },
  { id: 'drives', name: 'Long drives', songs: [6, 18, 5, 17, 2, 14, 13] },
  { id: 'lanterns', name: 'Lantern evenings', songs: [4, 16, 11, 0] },
  { id: 'old', name: 'Old favourites', songs: [1, 12, 0, 10, 3, 2, 13] },
]
const LIKED = [8, 6, 13, 0, 4, 21, 9, 2, 18, 5, 12, 15, 20, 7, 1, 16, 22, 3, 10, 17, 19, 14, 11, 23]
const MOST = [6, 8, 2, 4, 0, 9, 7, 13, 1, 5, 23, 16]

const device = (id: string, name: string, type: string): Device => ({ id, name, type, is_active: false, is_restricted: false, supports_volume: false, volume_percent: null })
const DEVICES = { phone: device('phone', 'My phone', 'Smartphone'), laptop: device('laptop', 'MacBook', 'Computer'), speaker: device('speaker', 'Kitchen speaker', 'Speaker') }

const reply = (body: unknown, status = 200, headers = {}) => new Response(body === null ? null : JSON.stringify(body), { status, headers })
const refuse = (status: number, message: string, reason?: string) => reply({ error: { status, message, reason } }, status)

export function createFakeSpotify(start: FakeOptions = {}) {
  const options = { history: 'full', liked: true, devices: 'phone', premium: true, online: true, slow: 0, broken: false, awkward: false, ...start } as Required<FakeOptions>
  const all = options.awkward ? [...awkwardTracks, ...tracks] : tracks
  const requests: { method: string; path: string; body: Record<string, unknown> | null }[] = []
  const state = { queue: [] as Track[], at: 0, playing: false, ms: 0, since: Date.now(), shuffle: false, repeat: 'off' as Playback['repeat_state'], device: null as string | null, context: null as string | null }

  const devices = () => {
    const found = options.devices === 'none' ? [] : options.devices === 'phone' ? [DEVICES.phone] : Object.values(DEVICES)
    return found.map((d) => ({ ...d, is_active: d.id === state.device }))
  }
  const settle = () => {
    const now = Date.now()
    if (state.playing) state.ms += now - state.since
    state.since = now
    while (state.playing && state.queue.length && state.ms >= state.queue[state.at].duration_ms) {
      state.ms -= state.queue[state.at].duration_ms
      if (state.repeat === 'track') continue
      if (state.at === state.queue.length - 1 && state.repeat === 'off') {
        Object.assign(state, { playing: false, ms: 0 })
        break
      }
      state.at = (state.at + 1) % state.queue.length
    }
  }
  const songsOf = (id: string) => LISTS.find((list) => list.id === id)?.songs.map((i) => tracks[i])
  const begin = (songs: Track[], at: number, context: string | null = null) => Object.assign(state, { queue: songs, at, playing: true, ms: 0, since: Date.now(), context })
  const page = (items: unknown[], params: URLSearchParams, fallback = 20) => {
    const limit = Number(params.get('limit') ?? fallback)
    const offset = Number(params.get('offset') ?? 0)
    return reply({ items: items.slice(offset, offset + limit), next: offset + limit < items.length ? 'more' : null, total: items.length })
  }

  function player(method: string, path: string, params: URLSearchParams, body: Record<string, unknown> | null): Response {
    settle()
    if (path === '/me/player/devices') return reply({ devices: devices() })
    if (path === '/me/player/queue') return reply({ currently_playing: state.queue[state.at] ?? null, queue: state.queue.slice(state.at + 1, state.at + 21) })
    if (method === 'GET') {
      const active = devices().find((d) => d.is_active)
      if (!active || !state.queue.length) return reply(null, 204)
      return reply({ device: active, is_playing: state.playing, progress_ms: state.ms, item: state.queue[state.at], shuffle_state: state.shuffle, repeat_state: state.repeat, context: state.context ? { uri: state.context } : null, actions: {} } satisfies Playback)
    }
    if (!options.premium) return refuse(403, 'Player command failed: Premium required', 'PREMIUM_REQUIRED')
    const wanted = params.get('device_id') ?? (body?.device_ids as string[])?.[0] ?? state.device
    if (!devices().some((d) => d.id === wanted)) return refuse(404, 'Device not found', wanted ? undefined : 'NO_ACTIVE_DEVICE')
    state.device = wanted
    const from = Number(body?.position_ms ?? 0)
    const n = state.queue.length || 1
    if (path.endsWith('/play') && body?.uris) {
      const songs = (body.uris as string[]).map((uri) => all.find((t) => t.uri === uri)!)
      begin(songs, (body.offset as { position: number })?.position ?? 0)
      state.ms = from
    } else if (path.endsWith('/play') && body?.context_uri) {
      const songs = songsOf(String(body.context_uri).split(':')[2])
      if (!songs) return refuse(404, 'Resource not found')
      const uri = (body.offset as { uri: string })?.uri
      begin(songs, uri ? songs.findIndex((t) => t.uri === uri) : 0, String(body.context_uri))
      state.ms = from
    } else if (path.endsWith('/play')) state.playing = true
    else if (path.endsWith('/pause')) state.playing = false
    else if (path.endsWith('/next')) Object.assign(state, { at: (state.at + 1) % n, ms: 0, playing: true })
    else if (path.endsWith('/previous')) Object.assign(state, { at: (state.at - 1 + n) % n, ms: 0, playing: true })
    else if (path.endsWith('/seek')) state.ms = Number(params.get('position_ms'))
    else if (path.endsWith('/shuffle')) state.shuffle = params.get('state') === 'true'
    else if (path.endsWith('/repeat')) state.repeat = params.get('state') as Playback['repeat_state']
    return reply(null, 204)
  }

  async function fetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
    const url = new URL(String(input))
    if (options.slow) await new Promise((resolve) => setTimeout(resolve, options.slow))
    if (init.signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    if (!options.online) throw new TypeError('Failed to fetch')
    const path = url.pathname.replace('/v1', '')
    const method = init.method ?? 'GET'
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : null
    requests.push({ method, path, body })
    if (path.startsWith('/me/player')) return player(method, path, url.searchParams, body)
    if (options.broken) return refuse(500, 'Spotify is having a moment. Try again soon.')
    if (path === '/me/top/tracks') {
      const most = options.awkward ? awkwardTracks : options.history === 'full' ? MOST.map((i) => tracks[i]) : options.history === 'little' ? [tracks[6], tracks[8]] : []
      return page(most, url.searchParams)
    }
    if (path === '/me/tracks') return page(options.liked && options.history !== 'none' ? LIKED.map((i) => ({ added_at: '', track: tracks[i] })) : [], url.searchParams)
    if (path === '/me/playlists') {
      return page(LISTS.map((l) => ({ id: l.id, uri: `spotify:playlist:${l.id}`, name: l.name, images: [{ url: tracks[l.songs[0]].album!.images[0].url, width: null }], items: { total: l.songs.length } })), url.searchParams)
    }
    const list = /^\/playlists\/([^/]+)\/items$/.exec(path)
    if (list) {
      const songs = songsOf(list[1])
      // Real playlists have holes, local files and podcasts in them.
      const local = { ...tracks[0], id: null, uri: 'spotify:local:a:b:c:1', is_local: true }
      return songs ? page([null, { item: null }, ...songs.map((item) => ({ item })), { item: local }, { item: { ...tracks[0], uri: 'spotify:episode:1' } }], url.searchParams) : refuse(404, 'Resource not found')
    }
    if (path === '/search') {
      const q = url.searchParams.get('q')!.toLowerCase()
      const found = all.filter((t) => `${t.name} ${t.artists!.map((a) => a.name)}`.toLowerCase().includes(q))
      const limit = Number(url.searchParams.get('limit'))
      const offset = Number(url.searchParams.get('offset'))
      return reply({ tracks: { items: found.slice(offset, offset + limit), next: offset + limit < found.length ? 'more' : null } })
    }
    return refuse(404, 'Not found')
  }
  return { fetch, options, requests, state, all, begin }
}
