import { beforeEach, describe, expect, it, vi } from 'vitest'
import { artistsOf, clock } from '../src/format'
import { eraOf, yearOf } from '../src/lib/era'
import { THEMES } from '../src/lib/themes'
import { fit } from '../src/players/fit'
import { lcdText } from '../src/players/lcdText'
import { createFakeSpotify, tracks } from '../src/dev/fakeSpotify'
import { SCOPES } from '../src/auth'

const dated = (release_date?: string | null) => ({ album: { name: '', images: [], release_date } })
const signIn = (scope?: string) => localStorage.setItem('remote.tokens', JSON.stringify({ access: 'a', refresh: 'r', expiresAt: Date.now() + 1e9, scope }))

describe('eras', () => {
  it.each([[1950, 'turntable'], [1969, 'turntable'], [1970, 'radio'], [1979, 'radio'], [1980, 'cassette'], [1989, 'cassette'], [1990, 'cd'], [1999, 'cd'], [2000, 'wheel'], [2015, 'wheel'], [2016, 'modern'], [2026, 'modern'], [null, 'modern']] as const)('%s is %s', (year, era) =>
    expect(eraOf(year)).toBe(era))
  it.each([['1977', 1977], ['1977-05', 1977], ['1977-05-20', 1977], ['0000', null], ['', null], [null, null], [undefined, null]])('reads the year from %s', (date, year) => expect(yearOf(dated(date))).toBe(year))
  it.each([['1969', 'turntable'], ['1969-12', 'turntable'], ['1969-12-31', 'turntable'], ['1970', 'radio'], ['1970-01', 'radio'], ['1970-01-01', 'radio'], ['2015-12-31', 'wheel'], ['2016-01-01', 'modern'], ['0000', 'modern'], [null, 'modern']])('a song dated %s plays on the %s', (date, era) =>
    expect(eraOf(yearOf(dated(date)))).toBe(era))
  it('copes with a song that has no album', () => expect(yearOf({})).toBeNull())
})

describe('words and numbers', () => {
  it('shows long songs in hours', () => {
    expect(clock(65_000)).toBe('1:05')
    expect(clock(3_725_000)).toBe('1:02:05')
  })
  it('joins several artists', () => expect(artistsOf({ ...tracks[1] })).toBe('Kabir Sen, Mira Rao'))
  it('uses LCD letters only when none would be lost', () => {
    expect(lcdText('Déjà Vu')).toBe('DEJA VU')
    expect(lcdText('Don’t Stop')).toBe("DON'T STOP")
    for (const title of ['लग जा गले', 'Stop!', 'A & B', 'Live (2011)', '椎名林檎', 'Straße ~']) expect(lcdText(title)).toBeNull()
  })
})

describe('colours', () => {
  const light = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a: string, b: string) => {
    const [x, y] = [light(a), light(b)].sort((p, q) => q - p)
    return (x + 0.05) / (y + 0.05)
  }
  it.each(Object.entries(THEMES))('%s keeps text readable', (_, t) => {
    for (const [text, behind] of [[t.ink, t.shell], [t.ink, t.deep], [t.ink, t.light], [t.quiet, t.shell], [t.quiet, t.light], [t.quiet, '#FFFFFF'], ['#FFFFFF', t.key], ['#FFFFFF', t.ink], [t.shell, t.quiet]]) {
      expect(contrast(text, behind)).toBeGreaterThanOrEqual(4.5)
    }
  })
  it.each([
    ['song name', '#FFFFFF', '#141518'], ['artist', '#F3F1E8', '#141518'], ['year', '#FFE2A0', '#141518'], ['year, paused', '#8C8470', '#141518'], ['AM numbers', '#FFC56B', '#141518'],
    ['meter', '#141518', '#FFF3D2'], ['meter, paused', '#141518', '#CFC8B4'], ['lettering', '#3C3F45', '#D3D6DA'],
  ])('the radio’s %s is readable', (_, text, behind) => expect(contrast(text, behind)).toBeGreaterThanOrEqual(4.5))
})

describe('fitting the player to the screen', () => {
  it.each([[390, 844, 0], [375, 667, 0], [393, 852, 59], [402, 874, 62], [430, 932, 59], [360, 640, 24], [1280, 800, 0]])('%i by %i with a %ipx notch', (width, height, notch) => {
    const { scale, left, top } = fit(width, height, notch)
    expect(left).toBeGreaterThanOrEqual(-0.01)
    expect(left + 390 * scale).toBeLessThanOrEqual(width + 0.01)
    expect(top + 844 * scale).toBeLessThanOrEqual(height + 0.01)
    expect(top + 46 * scale).toBeGreaterThanOrEqual(notch - 0.01) // buttons start below the notch
  })
})

describe('sign-in', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetModules()
    vi.unstubAllGlobals()
    history.replaceState(null, '', '/')
  })
  it('spots a sign-in from before the new permissions', async () => {
    const { hasAllPermissions, isSignedIn } = await import('../src/auth')
    signIn()
    expect([isSignedIn(), hasAllPermissions()]).toEqual([true, false])
    signIn('user-read-playback-state user-modify-playback-state')
    expect(hasAllPermissions()).toBe(false)
    signIn(SCOPES.join(' '))
    expect(hasAllPermissions()).toBe(true)
  })
  const pending = (at = Date.now()) => localStorage.setItem('remote.login', JSON.stringify({ verifier: 'v', state: 's', at }))
  it('finishes after the page was fully reloaded, and keeps the granted permissions', async () => {
    pending()
    history.replaceState(null, '', '/?code=c&state=s')
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_in: 3600, scope: SCOPES.join(' ') })))
    const auth = await import('../src/auth')
    await auth.completeSignIn()
    expect(auth.hasAllPermissions()).toBe(true)
    expect(location.search).toBe('')
    expect(localStorage.getItem('remote.login')).toBeNull()
  })
  it.each([['no record of it', () => {}], ['an old one', () => pending(Date.now() - 16 * 60_000)]])('explains a sign-in with %s', async (_, prepare) => {
    prepare()
    history.replaceState(null, '', '/?code=c&state=s')
    const auth = await import('../src/auth')
    await expect(auth.completeSignIn()).rejects.toThrow('didn’t finish')
  })
  it('refuses a mismatched state', async () => {
    pending()
    history.replaceState(null, '', '/?code=c&state=someone-else')
    await expect((await import('../src/auth')).completeSignIn()).rejects.toThrow()
  })
  it('keeps permissions when a refresh does not repeat them', async () => {
    localStorage.setItem('remote.tokens', JSON.stringify({ access: 'old', refresh: 'r', expiresAt: 0, scope: SCOPES.join(' ') }))
    vi.stubGlobal('navigator', { ...navigator, locks: { request: (_: string, job: () => unknown) => job() } })
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ access_token: 'new', expires_in: 3600 })))
    const auth = await import('../src/auth')
    expect(await auth.getAccessToken()).toBe('new')
    expect(auth.hasAllPermissions()).toBe(true)
  })
})

describe('lists', () => {
  beforeEach(() => {
    vi.resetModules()
    signIn(SCOPES.join(' '))
  })
  const withFake = async (options = {}) => {
    const fake = createFakeSpotify(options)
    vi.stubGlobal('fetch', fake.fetch)
    return { fake, lists: await import('../src/lib/lists') }
  }
  it('skips gaps, local files and podcasts in a playlist', async () => {
    const { lists } = await withFake()
    const pages = lists.songsIn('rain')
    await pages.more()
    expect(pages.state.items.map((t) => t.name)).toEqual(['Monsoon Window', 'Half-Open Shutters', 'Slow Drizzle', 'Blue Umbrella', 'Puddles', 'Kites'])
    expect(pages.state.next).toBeNull()
  })
  it.each([[{}, 'most', 12], [{ history: 'little' }, 'liked', 24], [{ history: 'little', liked: false }, 'most', 2], [{ history: 'none' }, 'none', 0]])('home with %o shows %s', async (options, kind, count) => {
    const { lists } = await withFake(options)
    await lists.homeList().more()
    expect([lists.getHomeKind(), lists.homeList().state.items.length]).toEqual([kind, count])
  })
  it('asks Spotify once per visit', async () => {
    const { lists, fake } = await withFake()
    await lists.homeList().more()
    await lists.homeList().more()
    expect(fake.requests.filter((r) => r.path === '/me/top/tracks')).toHaveLength(1)
  })
  it('keeps songs that loaded when a later page fails', async () => {
    const { lists, fake } = await withFake()
    await lists.likedList().more()
    fake.options.broken = true
    lists.likedList().state = { ...lists.likedList().state, next: 24 }
    await lists.likedList().more()
    expect(lists.likedList().state.items).toHaveLength(24)
    expect(lists.likedList().state.error).toBeTruthy()
  })
  it('stores nothing from Spotify on the phone', async () => {
    const { lists } = await withFake()
    localStorage.removeItem('remote.login')
    await Promise.all([lists.homeList().more(), lists.likedList().more(), lists.playlistList().more()])
    expect(Object.keys(localStorage).filter((key) => key !== 'remote.tokens' && key !== 'remote.colour')).toEqual([])
  })
})
