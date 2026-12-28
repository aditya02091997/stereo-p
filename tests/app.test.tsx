import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createFakeSpotify, tracks, type FakeOptions } from '../src/dev/fakeSpotify'

let hidden = false
Object.defineProperty(document, 'hidden', { get: () => hidden, configurable: true })
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }

async function open(options: FakeOptions = {}, prepare?: (fake: ReturnType<typeof createFakeSpotify>) => void, scope?: string) {
  vi.resetModules()
  const { SCOPES } = await import('../src/auth')
  localStorage.setItem('remote.tokens', JSON.stringify({ access: 'a', refresh: 'r', expiresAt: Date.now() + 1e9, scope: scope ?? SCOPES.join(' ') }))
  localStorage.setItem('remote.colour', 'lilac')
  const fake = createFakeSpotify(options)
  prepare?.(fake)
  vi.stubGlobal('fetch', fake.fetch)
  const { default: App } = await import('../src/App')
  render(<App />)
  return fake
}
/** A screen shows a moment before it listens for her return. On a slow computer, a test can get in between. */
const listening = () => act(() => new Promise<void>((done) => setTimeout(() => setTimeout(done))))
const comeBack = async (whileAway: () => void) => {
  if (!vi.isFakeTimers()) await listening()
  hidden = true
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
  whileAway()
  hidden = false
  await act(async () => void document.dispatchEvent(new Event('visibilitychange')))
}
const era = () => document.querySelector<HTMLElement>('.stage')?.dataset.era
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const playing = (index: number) => (fake: ReturnType<typeof createFakeSpotify>) => {
  fake.begin(tracks, index)
  fake.state.device = 'phone'
}

beforeEach(() => {
  localStorage.clear()
  hidden = false
})
afterEach(() => {
  vi.useRealTimers()
  cleanup()
  vi.unstubAllGlobals()
})

it('opens on her songs, and plays the rest of the list from the one she taps', async () => {
  const fake = await open()
  fireEvent.click(await screen.findByRole('button', { name: /Play Late Train Home/ }))
  await waitFor(() => expect(era()).toBe('cassette'))
  const sent = fake.requests.find((r) => r.path === '/me/player/play')!
  expect((sent.body!.uris as string[]).length).toBe(12)
  expect(sent.body!.offset).toEqual({ position: 2 })
})

it('opens on the player when music is already on', async () => {
  await open({}, playing(4))
  await waitFor(() => expect(era()).toBe('cd'))
})

it('asks her to connect again when permissions are missing', async () => {
  await open({}, undefined, 'user-read-playback-state user-modify-playback-state')
  expect(await screen.findByRole('heading', { name: 'Connect Spotify again' })).toBeTruthy()
})

it('phone not found: keeps the song, then starts it when she returns', async () => {
  const fake = await open({ devices: 'none' })
  fireEvent.click(await screen.findByRole('button', { name: /Play Saffron Sky/ }))
  expect(await screen.findByRole('heading', { name: 'Wake up Spotify' })).toBeTruthy()
  expect(screen.getByText('Saffron Sky')).toBeTruthy()

  await comeBack(() => { fake.options.devices = 'phone' })
  await waitFor(() => expect(era()).toBe('turntable'))
  expect(fake.state.queue[fake.state.at].name).toBe('Saffron Sky')
  expect(fake.state.playing).toBe(true)
})

it('phone not found: still waits when she returns without waking it, and can go back', async () => {
  const fake = await open({ devices: 'none' })
  fireEvent.click(await screen.findByRole('button', { name: /Play Saffron Sky/ }))
  await screen.findByRole('heading', { name: 'Wake up Spotify' })
  tap('Look again')
  expect(await screen.findByText('Still can’t find your phone. Play something in Spotify first.')).toBeTruthy()
  tap('Back to songs')
  expect(await screen.findByRole('heading', { name: 'Your most played' })).toBeTruthy()
  await comeBack(() => { fake.options.devices = 'phone' })
  expect(fake.state.playing).toBe(false) // she changed her mind, so nothing starts by itself
})

const openSpotify = () => screen.getAllByRole<HTMLAnchorElement>('button', { name: 'Open Spotify' })
const wakeFor = async (name: RegExp) => {
  const fake = await open({ devices: 'none' })
  fireEvent.click(await screen.findByRole('button', { name }))
  await screen.findByRole('heading', { name: 'Wake up Spotify' })
  await listening()
  return fake
}
const plays = (fake: ReturnType<typeof createFakeSpotify>) => fake.requests.filter((r) => r.path === '/me/player/play')

it('the Open Spotify row and button both open the song she picked, also with the Space key', async () => {
  await wakeFor(/Play Saffron Sky/)
  const song = tracks.find((t) => t.name === 'Saffron Sky')!
  expect(openSpotify().map((a) => a.href)).toEqual([song.external_urls.spotify, song.external_urls.spotify])
  for (const control of openSpotify()) {
    const pressed = vi.fn((event: Event) => event.preventDefault())
    control.addEventListener('click', pressed)
    fireEvent.keyDown(control, { key: ' ' })
    expect(pressed).toHaveBeenCalledTimes(1)
  }
})

it('a whole playlist opens in Spotify, without showing an unrelated song', async () => {
  const fake = await open({}, playing(8))
  await waitFor(() => expect(era()).toBe('modern'))
  tap('Back to songs')
  tap('Library')
  fake.options.devices = 'none'
  fireEvent.click(await screen.findByRole('button', { name: 'Play Long drives' }))
  await screen.findByRole('heading', { name: 'Wake up Spotify' })
  expect(openSpotify().map((a) => a.href)).toEqual(Array(2).fill('https://open.spotify.com/playlist/drives'))
  expect(screen.queryByText('Starts when you’re back')).toBeNull()
})

it('keeps looking for a phone that takes 8 seconds to appear', async () => {
  const fake = await wakeFor(/Play Saffron Sky/)
  vi.useFakeTimers()
  await comeBack(() => {})
  await act(() => vi.advanceTimersByTimeAsync(8000))
  expect(fake.state.playing).toBe(false)
  fake.options.devices = 'phone'
  await act(() => vi.advanceTimersByTimeAsync(2000))
  expect(fake.state.queue[fake.state.at].name).toBe('Saffron Sky')
  expect(era()).toBe('turntable')
})

it('says so after 10 seconds without a phone, and keeps the song', async () => {
  const fake = await wakeFor(/Play Saffron Sky/)
  vi.useFakeTimers()
  await comeBack(() => {})
  await act(() => vi.advanceTimersByTimeAsync(9000))
  expect(screen.queryByRole('alert')).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(1500))
  expect(screen.getByRole('alert').textContent).toContain('Still can’t find your phone. Play something in Spotify first.')
  expect(screen.getByText('Saffron Sky')).toBeTruthy()
  await comeBack(() => { fake.options.devices = 'phone' })
  await act(() => vi.advanceTimersByTimeAsync(1000))
  expect(fake.state.queue[fake.state.at].name).toBe('Saffron Sky')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('a song she already started in Spotify carries on from where it is, with her list after it', async () => {
  const fake = await wakeFor(/Play Late Train Home/)
  await comeBack(() => {
    fake.options.devices = 'phone'
    fake.begin([tracks[2]], 0)
    Object.assign(fake.state, { device: 'phone', ms: 40_000 })
  })
  await waitFor(() => expect(era()).toBe('cassette'))
  expect(plays(fake)).toHaveLength(1)
  expect(plays(fake)[0].body!.uris).toHaveLength(12)
  const at = plays(fake)[0].body!.position_ms as number
  expect(at).toBeGreaterThanOrEqual(40_000)
  expect(at).toBeLessThan(42_000)
  expect(fake.state.ms).toBeGreaterThanOrEqual(40_000)
})

it('leaves a playlist alone when she already started it in Spotify', async () => {
  const fake = await open({ devices: 'none' })
  await screen.findByRole('heading', { name: 'Your most played' })
  tap('Library')
  fireEvent.click(await screen.findByRole('button', { name: 'Play Long drives' }))
  await screen.findByRole('heading', { name: 'Wake up Spotify' })
  await comeBack(() => {
    fake.options.devices = 'phone'
    fake.begin([tracks[6], tracks[18]], 0, 'spotify:playlist:drives')
    Object.assign(fake.state, { device: 'phone', ms: 40_000 })
  })
  await waitFor(() => expect(era()).toBe('wheel'))
  expect(plays(fake)).toHaveLength(0)
})

it('a different song playing in Spotify gives way to the one she picked, from its start', async () => {
  const fake = await wakeFor(/Play Late Train Home/)
  await comeBack(() => {
    fake.options.devices = 'phone'
    playing(8)(fake)
    fake.state.ms = 40_000
  })
  await waitFor(() => expect(era()).toBe('cassette'))
  expect(plays(fake)).toHaveLength(1)
  expect(plays(fake)[0].body).not.toHaveProperty('position_ms')
})

/** Makes the next matching requests fail: with no connection, or with an answer from Spotify. */
const failNext = (fake: ReturnType<typeof createFakeSpotify>, path: string, times: number, answer?: () => Response) =>
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    if (times > 0 && new URL(input).pathname === `/v1${path}`) {
      times--
      if (!answer) throw new TypeError('Failed to fetch')
      return answer()
    }
    return fake.fetch(input, init)
  })
const tooMany = () => new Response('{}', { status: 429, headers: { 'Retry-After': '2' } })

it.each([['no connection', undefined], ['too many requests', tooMany]])('keeps looking after one failed request: %s', async (_name, answer) => {
  const fake = await wakeFor(/Play Saffron Sky/)
  vi.useFakeTimers()
  failNext(fake, '/me/player/devices', 1, answer)
  await comeBack(() => { fake.options.devices = 'phone' })
  await act(() => vi.advanceTimersByTimeAsync(3000))
  expect(fake.state.playing).toBe(true)
  expect(fake.state.queue[fake.state.at].name).toBe('Saffron Sky')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('says there is no connection when it never comes back, and still keeps the song', async () => {
  const fake = await wakeFor(/Play Saffron Sky/)
  vi.useFakeTimers()
  await comeBack(() => { fake.options.online = false })
  await act(() => vi.advanceTimersByTimeAsync(10_500))
  expect(screen.getByRole('alert').textContent).toContain('No connection')
  expect(screen.getByText('Saffron Sky')).toBeTruthy()
})

it.each([['no connection', undefined], ['too many requests', tooMany]])('keeps her song when starting it fails: %s', async (_name, answer) => {
  const fake = await wakeFor(/Play Saffron Sky/)
  failNext(fake, '/me/player/play', 1, answer)
  await comeBack(() => { fake.options.devices = 'phone' })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'Wake up Spotify' })).toBeTruthy()
  expect(fake.state.playing).toBe(false)
  tap('Look again')
  await waitFor(() => expect(fake.state.playing).toBe(true))
  expect(fake.state.queue[fake.state.at].name).toBe('Saffron Sky')
})

it('a phone that vanishes again doesn’t leave her song starting part-way', async () => {
  const fake = await wakeFor(/Play Late Train Home/)
  failNext(fake, '/me/player/play', 1, () => {
    fake.options.devices = 'none'
    return new Response(JSON.stringify({ error: { message: 'Device not found' } }), { status: 404 })
  })
  await comeBack(() => {
    fake.options.devices = 'phone'
    playing(2)(fake)
    fake.state.ms = 40_000
  })
  await waitFor(() => expect(fake.options.devices).toBe('none'))
  await screen.findByRole('heading', { name: 'Wake up Spotify' })
  await comeBack(() => {
    fake.options.devices = 'phone'
    fake.state.playing = false
  })
  await waitFor(() => expect(plays(fake)).toHaveLength(1))
  expect(plays(fake)[0].body).not.toHaveProperty('position_ms')
})

it('one failed reading doesn’t restart a song that is already playing', async () => {
  const fake = await wakeFor(/Play Late Train Home/)
  failNext(fake, '/me/player', 2) // the routine check on return, then the first look at what is playing
  await comeBack(() => {
    fake.options.devices = 'phone'
    playing(2)(fake)
    fake.state.ms = 40_000
  })
  await waitFor(() => expect(plays(fake)).toHaveLength(1))
  expect(plays(fake)[0].body!.position_ms).toBeGreaterThanOrEqual(40_000)
})

it('leaving Wake up Spotify takes its message away', async () => {
  await wakeFor(/Play Saffron Sky/)
  tap('Look again')
  await screen.findByRole('alert')
  tap('Back to songs')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('a phone that falls asleep mid-session also leads to Wake up Spotify', async () => {
  const fake = await open({}, playing(8))
  await waitFor(() => expect(era()).toBe('modern'))
  fake.options.devices = 'none'
  tap('Next song')
  expect(await screen.findByRole('heading', { name: 'Wake up Spotify' })).toBeTruthy()
})

it('asks where to play when there are several devices, then plays there', async () => {
  const fake = await open({ devices: 'many' })
  fireEvent.click(await screen.findByRole('button', { name: /Play Kites/ }))
  const sheet = await screen.findByRole('dialog', { name: 'Where should it play?' })
  fireEvent.click(await within(sheet).findByRole('button', { name: /Kitchen speaker/ }))
  await waitFor(() => expect(era()).toBe('radio'))
  expect(fake.state.device).toBe('speaker')
})

it('Play on a playlist sends the whole playlist', async () => {
  const fake = await open()
  await screen.findByRole('heading', { name: 'Your most played' })
  tap('Library')
  fireEvent.click(await screen.findByRole('button', { name: 'Play Long drives' }))
  await waitFor(() => expect(fake.requests.find((r) => r.path === '/me/player/play')?.body).toEqual({ context_uri: 'spotify:playlist:drives' }))
  await waitFor(() => expect(era()).toBe('wheel'))
})

it('explains when the account has no Premium', async () => {
  const fake = await open({ premium: false })
  fireEvent.click(await screen.findByRole('button', { name: /Play Kites/ }))
  expect(await screen.findByRole('heading', { name: 'This needs Spotify Premium' })).toBeTruthy()
  fake.options.premium = true
  tap('Check again')
  await waitFor(() => expect(era()).toBe('radio'))
})

it('Previous restarts a song after 3 seconds, and goes back before that', async () => {
  const fake = await open({}, (f) => { playing(4)(f); f.state.ms = 60_000 })
  await waitFor(() => expect(era()).toBe('cd'))
  tap('Previous song')
  await waitFor(() => expect(fake.requests.some((r) => r.path === '/me/player/seek')).toBe(true))
  expect(fake.state.at).toBe(4)
  tap('Previous song')
  await waitFor(() => expect(fake.state.at).toBe(3))
  await waitFor(() => expect(era()).toBe('cassette'), { timeout: 3000 })
})

it('the click-wheel menu lists the started songs, and works with keys and the centre button', async () => {
  const fake = await open()
  fireEvent.click(await screen.findByRole('button', { name: /Play Marine Drive/ }))
  await waitFor(() => expect(era()).toBe('wheel'))
  tap('Open song menu')
  expect(within(screen.getByRole('list', { name: 'Songs' })).getAllByRole('button')).toHaveLength(12)
  fireEvent.keyDown(document.body, { key: 'ArrowDown' })
  tap('Play Monsoon Window')
  await waitFor(() => expect(fake.state.queue[fake.state.at].name).toBe('Monsoon Window'))
  await waitFor(() => expect(era()).toBe('modern'))
})

it('the click-wheel menu reads the queue when music was started elsewhere', async () => {
  const fake = await open({}, playing(6))
  await waitFor(() => expect(era()).toBe('wheel'))
  tap('Open song menu')
  const list = await screen.findByRole('list', { name: 'Songs' })
  expect(within(list).getAllByRole('button')[1].getAttribute('aria-label')).toContain('Blue Umbrella')
  expect(fake.requests.some((r) => r.path === '/me/player/queue')).toBe(true)
})

it('all controls share one position in every era', async () => {
  const places = new Set<string>()
  for (const song of [0, 1, 2, 4, 6, 8]) {
    await open({}, playing(song))
    await waitFor(() => expect(era()).toBeTruthy())
    const names = ['Back to songs', 'Change player and colour', 'Shuffle', 'Previous song', 'Pause', 'Next song', 'Repeat, off']
    places.add(names.map((name) => (screen.getByRole('button', { name }) as HTMLElement).style.cssText).join('|'))
    cleanup()
  }
  expect(places.size).toBe(1)
})
