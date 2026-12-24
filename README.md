# Pocket Remote

A React web app that searches Spotify and controls playback. The Spotify app plays the sound, so music continues when the phone is locked.

## You need

- Node.js 22 or newer
- Spotify Premium for the account that owns the developer app, and for each person who controls playback
- The Spotify app on the phone, signed in to the same account used in this app

## Set up

1. Open https://developer.spotify.com/dashboard and create an app. Choose **Web API**.
2. Add this redirect URI exactly, with no slash at the end: `http://127.0.0.1:5173`
3. In the app's **User Management**, add the name and Spotify email of anyone else who will use it (up to five people).
4. Copy `.env.example` to `.env.local` and paste in the **Client ID**. Do not use the Client Secret.
5. Run:

   ```
   npm install
   npm run dev
   ```

6. Open http://127.0.0.1:5173. Do not use `localhost`; Spotify rejects it.

## First test

1. Open Spotify on your phone and play any song for a second.
2. On your computer, open the app and connect the same Spotify account.
3. Search, tap a song, and choose your phone if asked.
4. Lock the phone and try pause and next from the computer.

## Use it on a phone

`127.0.0.1` only works on the computer running the app. For a phone, put it on any static host with HTTPS (Netlify, Vercel or Cloudflare Pages, for example):

- Build command `npm run build`, output folder `dist`
- Environment variable `VITE_SPOTIFY_CLIENT_ID` set to your Client ID
- Add the site address to the redirect URIs in the Spotify dashboard, for example `https://your-site.example`, with no slash at the end

## Good to know

- Spotify hides a phone from the device list when its app has been idle. Open Spotify, play something for a second, and come back.
- Changes made inside the Spotify app can take up to 10 seconds to show here.
- Phones usually don't allow volume control from other apps, so the slider only appears on devices that support it.
- Everyone reconnects about every six months, when Spotify's sign-in expires.
- Before sharing this beyond a private test, add Spotify's official logo and a privacy policy, as its design guidelines and developer policy require.

## Code

- `src/auth.ts` sign-in and token refresh
- `src/spotify.ts` Spotify requests and error messages
- `src/usePlayer.ts` playback state, commands and device choice
- `src/components/` the interface
