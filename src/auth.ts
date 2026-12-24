import { rememberSteps } from './lib/back'
// Spotify sign-in for a browser app (Authorization Code with PKCE). No server or secret needed.
export const CLIENT_ID = (import.meta.env.VITE_SPOTIFY_CLIENT_ID ?? '').trim()
export const REDIRECT_URI = window.location.origin

export const SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-top-read',
  'user-library-read',
  'playlist-read-private',
]
const TOKEN_URL = 'https://accounts.spotify.com/api/token'
const TOKENS_KEY = 'remote.tokens'
const PENDING_KEY = 'remote.login'
const PENDING_MS = 15 * 60_000 // long enough to type a password, or fetch a code from email

type Tokens = { access: string; refresh: string; expiresAt: number; scope?: string }
type Pending = { verifier: string; state: string; at: number }

export class SignedOutError extends Error {
  constructor() {
    super('Your Spotify connection has ended. Connect again to continue.')
  }
}

function readTokens(): Tokens | null {
  try {
    return JSON.parse(localStorage.getItem(TOKENS_KEY) ?? 'null')
  } catch {
    return null
  }
}

function saveTokens(body: { access_token: string; refresh_token?: string; expires_in: number; scope?: string }, old?: Tokens) {
  const tokens: Tokens = {
    access: body.access_token,
    refresh: body.refresh_token ?? old?.refresh ?? '', // Spotify doesn't always send a new one
    expiresAt: Date.now() + body.expires_in * 1000,
    scope: body.scope ?? old?.scope,
  }
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
  return tokens
}

export const isSignedIn = () => readTokens() !== null
/** False for a sign-in saved before the app asked for its newer permissions. */
export function hasAllPermissions() {
  const granted = new Set(readTokens()?.scope?.split(' '))
  return SCOPES.every((scope) => granted.has(scope))
}
export const signOut = () => localStorage.removeItem(TOKENS_KEY)

/**
 * Kept in localStorage, not sessionStorage: iPhones can drop sessionStorage on the way to another
 * site and back, or finish the trip in a new page. It is removed once used, and ignored when old.
 */
function takePending(): Pending | null {
  try {
    const pending: Pending | null = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null')
    return pending && Date.now() - pending.at < PENDING_MS ? pending : null
  } catch {
    return null
  } finally {
    localStorage.removeItem(PENDING_KEY)
  }
}

const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const randomString = () => base64url(crypto.getRandomValues(new Uint8Array(48)))

export async function signIn() {
  const verifier = randomString()
  const state = randomString()
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  localStorage.setItem(PENDING_KEY, JSON.stringify({ verifier, state, at: Date.now() } satisfies Pending))
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: SCOPES.join(' '),
    state,
    code_challenge_method: 'S256',
    code_challenge: base64url(new Uint8Array(digest)),
  })
  rememberSteps()
  window.location.assign(`https://accounts.spotify.com/authorize?${params}`)
}

/** True when a new sign-in has just finished. */
async function finishSignIn(): Promise<boolean> {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  const error = params.get('error')
  if (!code && !error) return false

  const pending = takePending()
  window.history.replaceState(null, '', '/')

  if (error === 'access_denied') throw new Error('Spotify access was not approved. Connect again when you’re ready.')
  if (error) throw new Error(`Spotify could not connect (${error}).`)
  if (!pending || pending.state !== params.get('state')) {
    // An old address opened again must not disturb a sign-in that already works.
    if (isSignedIn()) return false
    // The usual cause on iPhone: sign-in began in the installed app but came back to the browser.
    throw new Error('That sign-in didn’t finish. If you started in the app on your home screen, open it and connect from there.')
  }

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: CLIENT_ID,
      grant_type: 'authorization_code',
      code: code!,
      redirect_uri: REDIRECT_URI,
      code_verifier: pending.verifier,
    }),
  })
  if (!response.ok) throw new Error(`Spotify could not connect (${response.status}). Try again.`)
  saveTokens(await response.json())
  return true
}

// A login code works once, so share one attempt even when React runs effects twice.
let finishing: Promise<boolean> | undefined
export const completeSignIn = () => (finishing ??= finishSignIn())

/** Returns a working access token. Pass the token Spotify just rejected to force a refresh. */
export async function getAccessToken(rejected?: string): Promise<string> {
  const usable = (t: Tokens) => t.access !== rejected && t.expiresAt - Date.now() > 60_000

  const tokens = readTokens()
  if (!tokens) throw new SignedOutError()
  if (usable(tokens)) return tokens.access

  // One refresh at a time, including across tabs.
  return navigator.locks.request('spotify-refresh', async () => {
    const latest = readTokens()
    if (!latest) throw new SignedOutError()
    if (usable(latest)) return latest.access

    const response = await fetch(TOKEN_URL, {
      method: 'POST',
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        grant_type: 'refresh_token',
        refresh_token: latest.refresh,
      }),
    })
    if (response.status === 400 || response.status === 401) {
      signOut()
      throw new SignedOutError()
    }
    if (!response.ok) throw new Error('Spotify is not responding. Try again in a moment.')
    return saveTokens(await response.json(), latest).access
  })
}
