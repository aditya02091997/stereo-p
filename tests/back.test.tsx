import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createFakeSpotify, tracks, type FakeOptions } from '../src/dev/fakeSpotify'

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }

type Fake = ReturnType<typeof createFakeSpotify>
async function open(options: FakeOptions = {}, prepare?: (fake: Fake) => void) {
  vi.resetModules()
  const { SCOPES } = await import('../src/auth')
  localStorage.setItem('remote.tokens', JSON.stringify({ access: 'a', refresh: 'r', expiresAt: Date.now() + 1e9, scope: SCOPES.join(' ') }))
  localStorage.setItem('remote.colour', 'lilac')
  const fake = createFakeSpotify(options)
  prepare?.(fake)
  vi.stubGlobal('fetch', fake.fetch)
  const { default: App } = await import('../src/App')
  render(<App />)
  return fake
}
const playing = (index: number) => (fake: Fake) => {
  fake.begin(tracks, index)
  fake.state.device = 'phone'
}
const settle = () => act(() => new Promise<void>((done) => setTimeout(done, 40)))
const back = async (times = 1) => {
  // jsdom merges presses made in the same instant; scripts/back.mjs checks those in real Chrome.
  for (let i = 0; i < times; i++) {
    history.back()
    await act(() => new Promise<void>((done) => setTimeout(done, 5)))
  }
  await settle()
}
const tap = async (name: string | RegExp) => {
  fireEvent.click(await screen.findByRole('button', { name }))
  await settle()
}
const steps = () => (history.state as { depth?: number } | null)?.depth ?? 0
const title = () => document.querySelector('main h1')?.textContent
const era = () => document.querySelector<HTMLElement>('.stage')?.dataset.era
const songs = () => screen.findByRole('heading', { name: 'Your most played' })

beforeEach(() => {
  localStorage.clear()
  history.pushState(null, '') // each test starts like a newly opened app
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('Back in a tab goes to Songs, however many tabs were tapped, and then leaves the app', async () => {
  await open()
  await songs()
  expect(steps()).toBe(0) // nothing to close, so Back leaves
  await tap('Library')
  await tap('Search')
  await tap('Library')
  expect(steps()).toBe(1)
  await back()
  expect(title()).toBe('Your most played')
  expect(steps()).toBe(0)
})

it('Back walks out of the player, then the playlist, then Library, and the music plays on', async () => {
  const fake = await open()
  await songs()
  await tap('Library')
  await tap(/^Rain/)
  const list = title()
  fireEvent.click((await screen.findAllByRole('button', { name: /^Play / }))[1])
  await waitFor(() => expect(era()).toBeTruthy())
  await settle()
  expect(steps()).toBe(3)
  await back()
  expect(era()).toBeUndefined()
  expect(title()).toBe(list)
  expect(fake.state.playing).toBe(true)
  await back()
  expect(title()).toBe('Library')
  await back()
  expect(title()).toBe('Your most played')
})

it('two quick presses close two things', async () => {
  await open()
  await songs()
  await tap('Library')
  await tap(/^Rain/)
  await back(2)
  expect(title()).toBe('Your most played')
  expect(steps()).toBe(0)
})

it('Back closes only the panel over the player', async () => {
  await open({}, playing(4))
  await waitFor(() => expect(era()).toBe('cd'))
  await tap('Change player and colour')
  expect(screen.getByRole('dialog')).toBeTruthy()
  await back()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(era()).toBe('cd')
  await tap(/Change device/)
  await back()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(era()).toBe('cd')
})

it('closing a panel on screen leaves no spare step behind', async () => {
  await open({}, playing(4))
  await waitFor(() => expect(era()).toBe('cd'))
  await tap('Change player and colour')
  await tap('Done')
  expect(steps()).toBe(1)
  await tap('Back to songs')
  expect(steps()).toBe(0)
})

it('when Android closes the panel itself, the same press closes nothing else', async () => {
  await open({}, playing(4))
  await waitFor(() => expect(era()).toBe('cd'))
  await tap('Change player and colour')
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
  await settle()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(era()).toBe('cd')
  expect(steps()).toBe(1)
})

it('Back closes the song menu first, and a song change while it is open leaves no spare step', async () => {
  const fake = await open()
  await tap(/Play Marine/)
  await waitFor(() => expect(era()).toBe('wheel'))
  await tap('Open song menu')
  expect(steps()).toBe(2)
  await back()
  expect(era()).toBe('wheel')
  expect(screen.queryByRole('list', { name: 'Songs' })).toBeNull()

  await tap('Open song menu')
  expect(steps()).toBe(2)
  await act(async () => {
    fake.begin(tracks, 4)
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await waitFor(() => expect(era()).toBe('cd'))
  await settle()
  expect(steps()).toBe(1)
  await back()
  expect(title()).toBe('Your most played')
})

it('Back on Wake up Spotify forgets the song, like the button on screen', async () => {
  const fake = await open({ devices: 'none' })
  await tap(/Play Saffron Sky/)
  await screen.findByRole('heading', { name: 'Wake up Spotify' })
  await settle()
  await back()
  expect(title()).toBe('Your most played')
  fake.options.devices = 'phone'
  await act(async () => void document.dispatchEvent(new Event('visibilitychange')))
  await settle()
  expect(fake.state.playing).toBe(false)
})

it('Back on Premium needed goes to Songs', async () => {
  await open({ premium: false })
  await tap(/Play Late Train Home/)
  await waitFor(() => expect(title()).toMatch(/Premium/))
  await settle()
  await back()
  expect(title()).toBe('Your most played')
  expect(steps()).toBe(0)
})
