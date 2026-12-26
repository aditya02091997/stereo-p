import { SCOPES } from '../auth'
import { createFakeSpotify, sampleTrack, type FakeOptions } from './fakeSpotify'

/**
 * Starts the app against the pretend Spotify. Set the scene in the address, for example
 * /?devices=none or /?song=4&at=80&colour=pink. Song numbers follow the prototype's list.
 */
const params = new URLSearchParams(location.search)
const options: Record<string, unknown> = {}
for (const [key, value] of params) options[key] = value === 'true' ? true : value === 'false' ? false : key === 'slow' ? Number(value) : value
const fake = createFakeSpotify(options as FakeOptions)

const real = window.fetch.bind(window)
window.fetch = (input, init) => (String(input).includes('api.spotify.com') ? fake.fetch(input, init) : real(input, init))

if (params.get('signin') !== 'out') {
  const scope = params.get('signin') === 'old' ? 'user-read-playback-state user-modify-playback-state' : SCOPES.join(' ')
  localStorage.setItem('remote.tokens', JSON.stringify({ access: 'fake', refresh: 'fake', expiresAt: Date.now() + 1e10, scope }))
} else localStorage.removeItem('remote.tokens')
if (params.has('colour')) localStorage.setItem('remote.colour', params.get('colour')!)
if (params.get('colour') === '') localStorage.removeItem('remote.colour')
if (params.has('player')) localStorage.setItem('remote.player', params.get('player')!)
if (params.has('band')) localStorage.setItem('remote.band', params.get('band')!)
if (params.has('sample')) {
  // For the small pictures in the player sheet.
  fake.begin([sampleTrack], 0)
  Object.assign(fake.state, { device: 'phone', ms: 84_000 })
}
if (params.has('song')) {
  const at = Number(params.get('song'))
  fake.begin(fake.all, at)
  Object.assign(fake.state, { device: 'phone', ms: Number(params.get('at') ?? 0) * 1000, playing: params.get('paused') === null })
}
;(window as unknown as { fake: typeof fake }).fake = fake
