import { useState } from 'react'
import { artistsOf, artOf } from '../format'
import { Cover, Heading, Icon, Key, Middle, Quiet } from '../parts'
import type { Track } from '../spotify'
import type { IconName } from '../players/draw'

// Screens for when something is in the way. Each says what happened and gives one next step.

export const SPOTIFY = 'https://open.spotify.com'

export function Wake({ track, onBack, onLook }: { track: Track | null; onBack: () => void; onLook: () => void }) {
  const steps: [IconName, string][] = [['external', 'Open Spotify'], ['play', 'Play anything for a second'], ['left', 'Come back here']]
  return (
    <div className="app">
      <div className="top"><button type="button" className="ib" onClick={onBack} aria-label="Back to songs"><Icon name="left" /></button></div>
      <div className="mid" style={{ justifyContent: 'flex-start', paddingTop: 10 }}>
        <Heading>Wake up Spotify</Heading>
        <p>Spotify can’t find your phone yet.</p>
        <ol className="num" style={{ margin: '2px 0' }}>
          {steps.map(([icon, text]) => <li key={text}><span className="ic"><Icon name={icon} /></span>{text}</li>)}
        </ol>
        {track && (
          <div className="picked">
            <Cover src={artOf(track, 160)} size={54} />
            <div><b>{track.name}</b><span className="q">{artistsOf(track)}</span><span className="q">Starts when you’re back</span></div>
          </div>
        )}
      </div>
      <div className="foot"><a className="key" href={SPOTIFY} target="_blank" rel="noreferrer">Open Spotify</a><Quiet onClick={onLook}>Look again</Quiet></div>
    </div>
  )
}

export function Offline({ onRetry }: { onRetry: () => boolean }) {
  const [still, setStill] = useState(false)
  return (
    <Middle foot={<Key onClick={() => setStill(!onRetry())}>Try again</Key>}>
      <Icon name="off" size={64} />
      <Heading>You’re offline</Heading>
      <p>This app needs the internet to reach Spotify. Check your connection, then try again.</p>
      <p className="q">Songs you downloaded in Spotify still play there.</p>
      <p role="status">{still ? 'Still no connection.' : ''}</p>
    </Middle>
  )
}

export const Premium = ({ onCheck, onBack }: { onCheck: () => void; onBack: () => void }) => (
  <Middle foot={<><Key onClick={onCheck}>Check again</Key><Quiet onClick={onBack}>Back to songs</Quiet></>}>
    <Heading>This needs Spotify Premium</Heading>
    <p>Spotify only lets this app play and skip songs on a Premium account. You can still look through your music.</p>
  </Middle>
)
