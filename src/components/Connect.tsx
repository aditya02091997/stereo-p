import { CLIENT_ID, REDIRECT_URI, signIn } from '../auth'

export function Connect({ message }: { message: string | null }) {
  return (
    <main className="connect">
      <h1>Your music, your remote</h1>
      {CLIENT_ID ? (
        <>
          <p>Search for songs and control them here. Spotify plays them on your phone, even with the screen locked.</p>
          {message && <p className="notice" role="alert">{message}</p>}
          <button className="primary" onClick={() => void signIn()}>Connect Spotify</button>
          <p className="small">You need Spotify Premium and the Spotify app.</p>
        </>
      ) : (
        <>
          <p>Add your Spotify Client ID to finish setting up.</p>
          <ol>
            <li>Create an app in the <a href="https://developer.spotify.com/dashboard">Spotify dashboard</a>.</li>
            <li>Add this redirect URI: <code>{REDIRECT_URI}</code></li>
            <li>Copy <code>.env.example</code> to <code>.env.local</code> and paste in the Client ID.</li>
            <li>Restart the app.</li>
          </ol>
        </>
      )}
    </main>
  )
}
