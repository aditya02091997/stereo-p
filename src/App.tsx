import { useCallback, useEffect, useState } from 'react'
import { completeSignIn, isSignedIn, signOut } from './auth'
import { Connect } from './components/Connect'
import { DevicePicker } from './components/DevicePicker'
import { Icon } from './components/Icon'
import { Remote } from './components/Remote'
import { Search } from './components/Search'
import { usePlayer } from './usePlayer'

function Main({ onSignedOut }: { onSignedOut: (message: string | null) => void }) {
  const [query, setQuery] = useState('')
  const player = usePlayer(onSignedOut)
  return (
    <main className={`app ${query.trim() ? 'searching' : ''}`}>
      <Search query={query} onQuery={setQuery} onPlay={player.playFrom} onSignedOut={onSignedOut} playingUri={player.playback?.item?.uri} />
      <Remote player={player} />
      {player.error && (
        <div className="toast" role="alert">
          <p>{player.error}</p>
          <button className="plain" onClick={player.dismissError} aria-label="Dismiss"><Icon name="close" /></button>
        </div>
      )}
      <DevicePicker
        player={player}
        onSignOut={() => {
          signOut()
          onSignedOut(null)
        }}
      />
    </main>
  )
}

export default function App() {
  const [status, setStatus] = useState<'starting' | 'in' | 'out'>('starting')
  const [message, setMessage] = useState<string | null>(null)

  const onSignedOut = useCallback((text: string | null) => {
    setMessage(text)
    setStatus('out')
  }, [])

  useEffect(() => {
    completeSignIn().then(
      () => setStatus(isSignedIn() ? 'in' : 'out'),
      (cause: Error) => onSignedOut(cause.message),
    )
  }, [onSignedOut])

  if (status === 'starting') return null
  return status === 'in' ? <Main onSignedOut={onSignedOut} /> : <Connect message={message} />
}
