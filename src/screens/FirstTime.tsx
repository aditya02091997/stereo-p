import { useState } from 'react'
import { APP_NAME } from '../app-info'
import { CLIENT_ID, REDIRECT_URI, signIn } from '../auth'
import { askToInstall, isApple } from '../lib/install'
import { THEMES, useColour } from '../lib/themes'
import { AppIcon, ColourTiles, Heading, Icon, Key, keepColour, Middle, Quiet, Sheet } from '../parts'

/** Opens the phone's install prompt, or shows the steps where websites can't open one. */
export function useInstall() {
  const [steps, setSteps] = useState(false)
  return {
    install: () => void askToInstall().then((asked) => setSteps(!asked)),
    steps: steps && <InstallSteps onClose={() => setSteps(false)} />,
  }
}

function InstallSteps({ onClose }: { onClose: () => void }) {
  const apple = isApple()
  return (
    <Sheet title={apple ? 'Install on iPhone' : 'Install the app'} onClose={onClose}>
      <ol className="num">
        {apple ? (
          <>
            <li><span className="ic"><Icon name="share" /></span>Tap Share at the bottom of the browser</li>
            <li><span className="ic"><Icon name="add" /></span>Tap Add to Home Screen</li>
          </>
        ) : (
          <>
            <li><span className="ic"><Icon name="more" /></span>Open the browser’s menu</li>
            <li><span className="ic"><Icon name="add" /></span>Tap Install app or Add to Home screen</li>
          </>
        )}
        <li><AppIcon size={44} radius={12} />Open {APP_NAME} from your home screen</li>
      </ol>
      {apple && <p className="q">Can’t see Share? Tap the ••• button first.</p>}
      <Key onClick={onClose}>Got it</Key>
    </Sheet>
  )
}

export function InstallBanner() {
  const { install, steps } = useInstall()
  return (
    <div className="ban">
      <div><b>Keep it on your home screen</b><span>It opens full screen, like an app.</span></div>
      <Key small onClick={install}>Install</Key>
      {steps}
    </div>
  )
}

const Collage = () => (
  <svg viewBox="0 0 390 420" width="100%" height="100%" preserveAspectRatio="xMidYMax meet">
    <circle cx="128" cy="150" r="138" fill="#1B181B" />
    {[126, 112, 98, 84, 70].map((r) => <circle key={r} cx="128" cy="150" r={r} fill="none" stroke="#fff" strokeOpacity=".18" />)}
    <circle cx="128" cy="150" r="48" fill="var(--acc)" /><circle cx="128" cy="150" r="6" fill="var(--shell)" />
    <g transform="translate(204 34) rotate(9)">
      <rect width="150" height="226" rx="18" fill="var(--light)" stroke="var(--ink)" strokeWidth="3" /><rect x="15" y="15" width="120" height="82" rx="6" fill="var(--ink)" />
      <rect x="24" y="26" width="58" height="9" rx="3" fill="var(--shell)" /><rect x="24" y="44" width="88" height="7" rx="3" fill="#fff" opacity=".7" /><rect x="24" y="60" width="72" height="7" rx="3" fill="#fff" opacity=".7" />
      <circle cx="75" cy="160" r="48" fill="#fff" stroke="var(--ink)" strokeWidth="3" /><circle cx="75" cy="160" r="19" fill="var(--shell)" stroke="var(--ink)" strokeWidth="3" />
    </g>
    <g transform="translate(34 232) rotate(-6)">
      <rect width="236" height="150" rx="14" fill="var(--key)" /><rect x="16" y="14" width="204" height="94" rx="8" fill="#FFFDF6" /><rect x="16" y="84" width="204" height="12" fill="var(--acc2)" />
      <rect x="44" y="40" width="148" height="40" rx="20" fill="#1B181B" />
      {[68, 168].map((x) => <g key={x}><circle cx={x} cy="60" r="13" fill="#F7F5EF" /><circle cx={x} cy="60" r="6" fill="#1B181B" /></g>)}
      <path d="M50 150l10-28h116l10 28z" fill="var(--keyLip)" />
    </g>
    <g transform="translate(300 330)">
      <circle r="68" fill="#E9EBF0" />
      {['#FFC9DC', '#FFF0A0', '#BFF0D8', '#BFD0FF', '#DCC8FF'].flatMap((colour, i) => [200, 20].map((turn) => <path key={colour + turn} d="M0 0L64 0A64 64 0 0 1 58 28z" fill={colour} transform={`rotate(${turn + i * 22})`} />))}
      <circle r="22" fill="#F6F7F9" stroke="#B9BDC6" /><circle r="8" fill="var(--shell)" />
    </g>
  </svg>
)

export function Welcome({ onStay }: { onStay: () => void }) {
  const { install, steps } = useInstall()
  return (
    <div className="app">
      <div className="collage" aria-hidden="true"><Collage /></div>
      <div style={{ padding: '0 24px 20px' }}>
        <Heading className="big">Your music, your remote</Heading>
        <p style={{ marginTop: 12, fontSize: 18 }}>Every song brings back the player of its time.</p>
      </div>
      <div className="foot"><Key onClick={install}>Install app</Key><Quiet onClick={onStay}>Keep using the browser</Quiet></div>
      {steps}
    </div>
  )
}

export function Connect({ again, message }: { again: boolean; message: string | null }) {
  const [problem, setProblem] = useState<string | null>(null)
  if (!CLIENT_ID && import.meta.env.MODE !== 'fake') {
    return (
      <Middle>
        <Heading>Finish setting up</Heading>
        <p>Add your Spotify Client ID to finish setting up.</p>
        <ol className="plainlist">
          <li>Create an app in the <a href="https://developer.spotify.com/dashboard">Spotify dashboard</a>.</li>
          <li>Add this redirect URI: <code>{REDIRECT_URI}</code></li>
          <li>Copy <code>.env.example</code> to <code>.env.local</code> and paste in the Client ID.</li>
          <li>Restart the app.</li>
        </ol>
      </Middle>
    )
  }
  const connect = () => {
    if (!navigator.onLine) return setProblem('No connection to Spotify. Check your internet.')
    signIn().catch(() => setProblem('Spotify sign-in could not start. Close the app, open it and try again.'))
  }
  return (
    <Middle foot={<Key onClick={connect}>Connect Spotify</Key>}>
      <AppIcon size={92} radius={24} />
      <Heading>{again ? 'Connect Spotify again' : 'Connect Spotify'}</Heading>
      <p role={message || problem ? 'alert' : undefined}>{problem ?? message ?? 'Spotify plays the sound. This app picks the songs and shows the player.'}</p>
      <p className="q">You need Spotify Premium and the Spotify app on this phone.</p>
    </Middle>
  )
}

export function PickColour({ onDone }: { onDone: () => void }) {
  const colour = useColour()
  return (
    <div className="app">
      <div className="body">
        <div style={{ padding: '18px 4px 20px' }}><Heading>Pick your colour</Heading><p style={{ marginTop: 8 }}>You can change it whenever you like.</p></div>
        <ColourTiles save={false} />
      </div>
      <div className="foot" style={{ paddingTop: 12 }}>
        <Key onClick={() => { keepColour(); onDone() }}>Use {THEMES[colour].name.toLowerCase()}</Key>
      </div>
    </div>
  )
}
