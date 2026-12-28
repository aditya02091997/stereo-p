import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSpotify, makeTrack, tracks } from '../src/dev/fakeSpotify'
import { eraOf } from '../src/lib/era'

HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false }

type Fake = ReturnType<typeof createFakeSpotify>
/** Opens the app as if it had just been started, keeping what is saved on the phone. */
async function open(prepare?: (fake: Fake) => void) {
  cleanup()
  vi.resetModules()
  const { SCOPES } = await import('../src/auth')
  localStorage.setItem('remote.tokens', JSON.stringify({ access: 'a', refresh: 'r', expiresAt: Date.now() + 1e9, scope: SCOPES.join(' ') }))
  const fake = createFakeSpotify()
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
const era = () => document.querySelector<HTMLElement>('.stage')?.dataset.era
const shows = (name: string) => waitFor(() => expect(era()).toBe(name), { timeout: 3000 })
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const picker = () => {
  tap('Change player and colour')
  return screen.getByRole('dialog', { name: 'Player and colour' })
}
const ticked = (sheet: HTMLElement) => within(within(sheet).getByRole('group', { name: 'Player' })).getAllByRole('button', { pressed: true }).map((b) => b.getAttribute('aria-label') ?? b.textContent)

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('remote.colour', 'lilac')
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('keeps one player for songs from other eras, then matches the song again', async () => {
  const fake = await open(playing(8)) // 2021
  await shows('modern')
  const sheet = picker()
  expect(ticked(sheet)).toEqual([expect.stringContaining('Match the song')])
  fireEvent.click(within(sheet).getByRole('button', { name: 'Cassette player for every song' }))
  expect(era()).toBe('cassette')
  expect(ticked(sheet)).toEqual(['Cassette player for every song'])
  expect(document.querySelector('.stage .art')!.textContent).toContain('2021')
  expect(screen.getByRole('status', { hidden: true }).textContent).toContain('Cassette player')
  expect(screen.getByRole('dialog')).toBeTruthy() // it stays open until she closes it
  expect(fake.state.playing).toBe(true)
  expect(fake.requests.filter((r) => r.method !== 'GET')).toEqual([])
  tap('Done')
  tap('Next song')
  await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Second Cup by The Night Buses, Cassette player'))
  expect(era()).toBe('cassette')
  fireEvent.click(within(picker()).getByRole('button', { name: /Match the song/ }))
  expect(era()).toBe('wheel') // 2014
})

describe('what is saved', () => {
  it('keeps the player after closing and opening the app', async () => {
    await open(playing(8))
    await shows('modern')
    fireEvent.click(within(picker()).getByRole('button', { name: 'Turntable for every song' }))
    expect(localStorage.getItem('remote.player')).toBe('turntable')
    await open(playing(8))
    await shows('turntable')
  })
  it.each(['gramophone', '', 'toString', 'null'])('treats an unknown player, “%s”, as Match the song', async (value) => {
    localStorage.setItem('remote.player', value)
    await open(playing(4))
    await shows('cd')
    expect(ticked(picker())).toEqual([expect.stringContaining('Match the song')])
  })
  it('starts on Match the song after updating from V1, with her colour and sign-in kept', async () => {
    await open(playing(2)) // V1 saved a colour and a sign-in, and nothing about a player
    await shows('cassette')
    const sheet = picker()
    expect(ticked(sheet)).toEqual([expect.stringContaining('Match the song')])
    expect(within(sheet).getByRole('button', { name: 'Lilac', pressed: true })).toBeTruthy()
  })
  it('keeps the choice until the app closes when saving fails', async () => {
    await open(playing(8))
    await shows('modern')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full', 'QuotaExceededError') })
    fireEvent.click(within(picker()).getByRole('button', { name: 'CD player for every song' }))
    expect(era()).toBe('cd')
    tap('Done')
    tap('Next song')
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Second Cup'))
    expect(era()).toBe('cd')
  })
  it('starts when storage can’t be read', async () => {
    vi.resetModules()
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new DOMException('Blocked', 'SecurityError') })
    const { choice } = await import('../src/lib/choice')
    expect(choice.get()).toBe('auto')
  })
})

it('song lists hide the era icon while one player is fixed, and keep the year', async () => {
  await open()
  const row = await screen.findByRole('button', { name: 'Play Late Train Home by The Night Buses, 1986, Cassette player' })
  expect(row.querySelector('.y svg')).toBeTruthy()
  fireEvent.click(within(picker()).getByRole('button', { name: 'Transistor radio for every song' }))
  const now = screen.getByRole('button', { name: 'Play Late Train Home by The Night Buses, 1986, Transistor radio' })
  expect(now.querySelector('.y svg')).toBeNull()
  expect(now.querySelector('.y')!.textContent).toBe('1986')
})

it('the click wheel’s menu works for any song, and changing player closes it for good', async () => {
  localStorage.setItem('remote.player', 'wheel')
  await open(playing(8)) // 2021
  await shows('wheel')
  tap('Open song menu')
  expect(await screen.findByRole('list', { name: 'Songs' })).toBeTruthy()
  const sheet = picker()
  fireEvent.click(within(sheet).getByRole('button', { name: 'CD player for every song' }))
  fireEvent.click(within(sheet).getByRole('button', { name: 'Click-wheel player for every song' }))
  expect(era()).toBe('wheel')
  expect(screen.queryByRole('list', { name: 'Songs' })).toBeNull()
})

it('the small pictures never show real album art', async () => {
  await open(playing(8))
  await shows('modern')
  const pictures = [...picker().querySelectorAll('img')].map((image) => image.getAttribute('src'))
  expect(pictures).toEqual(['turntable', 'radio', 'cassette', 'cd', 'wheel', 'modern'].map((name) => `/players/${name}-lilac.webp`))
})

it.each(['turntable', 'radio', 'cassette', 'cd', 'wheel', 'modern'])('a song with no date leaves the year blank on the %s', async (name) => {
  localStorage.setItem('remote.player', name)
  const undated = makeTrack('undated', 'Courtyard Take', ['Asha Verma'], null, 193, 'courtyard')
  await open((fake) => {
    fake.begin([undated], 0)
    fake.state.device = 'phone'
  })
  await shows(name)
  const words = [...document.querySelectorAll('.stage .art text')].map((t) => t.textContent!)
  expect(words.join('|')).not.toMatch(/null|undefined|NaN|No date|\b(19|20)\d\d\b/)
  expect(words.filter((word) => /(^\s*·)|(·\s*$)/.test(word))).toEqual([])
  expect(words.some((word) => /asha verma/i.test(word))).toBe(true)
})

it('a song with no date matches the touchscreen', async () => {
  expect(eraOf(null)).toBe('modern')
  await open(playing(23))
  await shows('modern')
  await act(async () => {})
})

describe('the radio’s FM and AM switch', () => {
  const words = () => document.querySelector('.stage .art')!.textContent!
  it('changes only the dial, and is remembered', async () => {
    const fake = await open((f) => { playing(1)(f); f.state.ms = 60_000 })
    await shows('radio')
    expect(words()).toContain('FM MHz')
    expect(words()).toContain('104')
    const [sent, song] = [fake.requests.filter((r) => r.method !== 'GET').length, fake.state.at]
    tap('Radio band, FM. Switch to AM')
    expect(words()).toContain('AM kHz')
    expect(words()).toContain('1300')
    expect(words()).not.toContain('FM MHz')
    expect(fake.requests.filter((r) => r.method !== 'GET')).toHaveLength(sent)
    expect([fake.state.at, fake.state.playing]).toEqual([song, true])
    await open(playing(1))
    await shows('radio')
    expect(screen.getByRole('button', { name: 'Radio band, AM. Switch to FM' })).toBeTruthy()
  })
  it('treats an unknown saved band as FM, and appears only on the radio', async () => {
    localStorage.setItem('remote.band', 'LW')
    await open(playing(1))
    await shows('radio')
    expect(screen.getByRole('button', { name: /Radio band, FM/ })).toBeTruthy()
    fireEvent.click(within(picker()).getByRole('button', { name: 'Turntable for every song' }))
    expect(screen.queryByRole('button', { name: /Radio band/ })).toBeNull()
  })
  it('shows no real brand', async () => {
    await open(playing(1))
    await shows('radio')
    expect(document.querySelector('.stage')!.innerHTML).not.toMatch(/sony|panasonic|philips|TR-?\d/i)
  })
})

describe('the test version', () => {
  afterEach(() => vi.doUnmock('../src/app-info'))

  it('has its own name, and the live app keeps its name', async () => {
    const { nameFor } = await import('../src/app-info')
    expect([nameFor(''), nameFor('abc1234')]).toEqual(['Stereo P', 'Stereo P UAT'])
  })

  it.each([['abc1234', true], ['', false]])('with build "%s", showing the build is %s', async (build, shown) => {
    vi.doMock('../src/app-info', async (original) => ({ ...(await original<typeof import('../src/app-info')>()), UAT: build }))
    await open(playing(0))
    await screen.findByRole('button', { name: 'Change player and colour' })
    expect(within(picker()).queryByText(/Test version/)?.textContent ?? null).toBe(shown ? 'Test version, build abc1234' : null)
  })
})
