import { useCallback, useEffect, useState } from 'react'
import { completeSignIn, hasAllPermissions, isSignedIn, signOut } from './auth'
import { artistsOf } from './format'
import { LEVEL, skipSignInPages, startBack, useBack } from './lib/back'
import { ERA_NAMES, eraOf, yearOf } from './lib/era'
import { isApple, useInstalled } from './lib/install'
import { clearLists } from './lib/lists'
import { loadFonts } from './lib/text'
import { hasPickedColour } from './lib/themes'
import { ColourTiles, Icon, Key, MiniPlayer, Sheet } from './parts'
import { PlayerScreen } from './players/PlayerScreen'
import { DeviceSheet } from './screens/DeviceSheet'
import { Connect, PickColour, Welcome } from './screens/FirstTime'
import { Offline, Premium, Wake } from './screens/Moments'
import { Library, OneList, Search, Songs, type OpenList } from './screens/Music'
import { usePlayer } from './usePlayer'

type Tab = 'songs' | 'library' | 'search'
const TABS = [['songs', 'home', 'Songs'], ['library', 'library', 'Library'], ['search', 'search', 'Search']] as const
const FIRST_LOOK_MS = 2000 // how long to wait for "is something playing?" before showing her songs

function Main({ onSignedOut, onDisconnect }: { onSignedOut: (message: string) => void; onDisconnect: () => void }) {
  const player = usePlayer(onSignedOut)
  const { playback, loaded, wake, needsPremium } = player
  const [tab, setTab] = useState<Tab>('songs')
  const [list, setList] = useState<OpenList | null>(null)
  const [query, setQuery] = useState('')
  const [inPlayer, setInPlayer] = useState<boolean | null>(null) // null until Spotify says whether something is playing
  const [colourOpen, setColourOpen] = useState(false)
  const track = playback?.item ?? null

  if (inPlayer === null && loaded) setInPlayer(!!track && !!playback?.is_playing)
  useEffect(() => {
    const timer = setTimeout(() => setInPlayer((now) => now ?? false), FIRST_LOOK_MS)
    return () => clearTimeout(timer)
  }, [])

  // Her songs load behind that first question, so they are ready if nothing is playing.
  const screen = needsPremium ? 'premium' : wake ? 'wake' : inPlayer && track ? 'player' : list && tab === 'library' ? 'list' : tab
  // Move focus with the screen, so keys and screen readers don't stay on a button that has gone.
  useEffect(() => {
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true })
  }, [screen])

  const common = { player, onSignedOut, onColour: () => setColourOpen(true), onPlaying: () => setInPlayer(true) }
  const goTo = (next: Tab) => {
    setTab(next)
    setList(null)
    setInPlayer(false)
  }
  const toSongs = () => goTo('songs')
  const leaveWake = () => {
    player.forgetWake()
    setInPlayer(false)
  }
  const leavePremium = () => {
    player.closePremium()
    toSongs()
  }

  // What the phone's Back button closes. Panels and the song menu add themselves.
  useBack(tab !== 'songs', LEVEL.tab, toSongs)
  useBack(!!list && tab === 'library', LEVEL.list, () => setList(null))
  useBack(!!inPlayer && !!track, LEVEL.player, () => setInPlayer(false))
  useBack(!!wake, LEVEL.wake, leaveWake)
  useBack(needsPremium, LEVEL.premium, leavePremium)

  return (
    <main className={`scr ${screen === 'player' ? 'full' : ''}`}>
      {screen === 'player' && <PlayerScreen player={player} track={track!} onBack={() => setInPlayer(false)} onColour={common.onColour} />}
      {screen === 'wake' && <Wake track={wake!.track} onBack={leaveWake} onLook={() => void player.lookAgain()} />}
      {screen === 'premium' && <Premium onCheck={() => void player.retryPremium()} onBack={leavePremium} />}
      {(screen === 'songs' || screen === 'library' || screen === 'list' || screen === 'search') && (
        <div className="app">
          {screen === 'songs' && <Songs {...common} onSearch={() => goTo('search')} />}
          {screen === 'library' && <Library {...common} onOpen={setList} />}
          {screen === 'list' && <OneList {...common} list={list!} onBack={() => setList(null)} />}
          {screen === 'search' && <Search {...common} query={query} onQuery={setQuery} />}
          <MiniPlayer player={player} onOpen={() => setInPlayer(true)} />
          <nav className="tabs" aria-label="App">
            {TABS.map(([name, icon, label]) => (
              <button type="button" key={name} onClick={() => goTo(name)} aria-current={tab === name ? 'page' : undefined}><Icon name={icon} size={26} />{label}</button>
            ))}
          </nav>
        </div>
      )}

      {player.error && !player.pickerOpen && (
        <div className="toast" role="alert"><p>{player.error}</p><button type="button" onClick={player.dismissError}>OK</button></div>
      )}
      {colourOpen && (
        <Sheet title="Your colour" light onClose={() => setColourOpen(false)}>
          <p className="q">It changes every player and screen straight away.</p>
          <ColourTiles save />
          <Key onClick={() => setColourOpen(false)}>Done</Key>
        </Sheet>
      )}
      {player.pickerOpen && <DeviceSheet player={player} onDisconnect={onDisconnect} />}
      <div className="vh" role="status">{track ? `Now playing ${track.name} by ${artistsOf(track)}, ${ERA_NAMES[eraOf(yearOf(track))]}` : ''}</div>
    </main>
  )
}

const STAY_KEY = 'remote.browser' // she chose to keep using the browser

export default function App() {
  const [status, setStatus] = useState<'starting' | 'in' | 'out'>('starting')
  const [message, setMessage] = useState<string | null>(null)
  const [again, setAgain] = useState(false)
  const [picked, setPicked] = useState(hasPickedColour)
  const [stay, setStay] = useState(() => localStorage.getItem(STAY_KEY) !== null)
  const [offline, setOffline] = useState(() => !navigator.onLine)
  const installed = useInstalled()

  const onSignedOut = useCallback((text: string) => {
    clearLists()
    setMessage(`${text} Your colour is still saved.`)
    setAgain(true)
    setStatus('out')
  }, [])

  /** Opens the app if the saved sign-in is good, and asks her to connect again if it is too old. */
  const check = useCallback(() => {
    if (!isSignedIn()) return setStatus('out')
    if (hasAllPermissions()) return setStatus('in')
    setAgain(true)
    setMessage('The app needs a few more permissions to show your songs and playlists. Your colour is still saved.')
    setStatus('out')
  }, [])

  useEffect(startBack, [])

  useEffect(() => {
    loadFonts()
    completeSignIn().then((finished) => {
      // iPhones have no Back button, and may finish sign-in in another window, so they stay where they are.
      if (finished && !isApple() && skipSignInPages()) setTimeout(check, 1500) // only if the browser didn't move
      else check()
    }, (cause: Error) => {
      if (isSignedIn()) return check()
      setMessage(cause instanceof TypeError ? 'No connection to Spotify. Check your internet, then connect again.' : cause.message)
      setStatus('out')
    })
  }, [check])

  // Sign-in can finish in another window of the same app. Notice when she comes back to this one.
  useEffect(() => {
    if (status !== 'out') return
    const look = () => {
      if (!document.hidden && isSignedIn() && hasAllPermissions()) setStatus('in')
    }
    window.addEventListener('storage', look)
    document.addEventListener('visibilitychange', look)
    window.addEventListener('pageshow', look)
    return () => {
      window.removeEventListener('storage', look)
      document.removeEventListener('visibilitychange', look)
      window.removeEventListener('pageshow', look)
    }
  }, [status])

  useEffect(() => {
    if (!offline) return
    const back = () => setOffline(false)
    window.addEventListener('online', back)
    return () => window.removeEventListener('online', back)
  }, [offline])

  const disconnect = () => {
    signOut()
    clearLists()
    setMessage(null)
    setAgain(false)
    setStatus('out')
  }

  if (status === 'in' && picked && !offline) return <Main onSignedOut={onSignedOut} onDisconnect={disconnect} />
  return (
    <main className="scr">
      {status === 'starting' ? null
        : offline ? <Offline onRetry={() => { setOffline(!navigator.onLine); return navigator.onLine }} />
        : status === 'in' ? <PickColour onDone={() => setPicked(true)} />
        : !installed && !stay && !message && !again ? <Welcome onStay={() => { localStorage.setItem(STAY_KEY, '1'); setStay(true) }} />
        : <Connect again={again} message={message} />}
    </main>
  )
}
