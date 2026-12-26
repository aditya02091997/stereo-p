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
const comeBack = async (whileAway: () => void) => {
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
  expect(await screen.findByText(/Still can’t find your phone/)).toBeTruthy()
  tap('Back to songs')
  expect(await screen.findByRole('heading', { name: 'Your most played' })).toBeTruthy()
  await comeBack(() => { fake.options.devices = 'phone' })
  expect(fake.state.playing).toBe(false) // she changed her mind, so nothing starts by itself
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
