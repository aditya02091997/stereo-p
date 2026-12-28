# Stereo P

A personal music remote for one listener. Spotify plays the sound; this app picks the songs and turns the screen into a player from each song's era. It works on iPhone and Android.

**Live at <https://stereo-p.vercel.app>.** The owner has used it with real Spotify on Android (signing in, the five players of version 1, playing with the phone locked, "Wake up Spotify", no internet, the Back button) and has installed it and signed in on an iPhone.

Version 1.1 adds a transistor radio for the 1970s, new years for each era, and a choice of one player for every song. The owner has used all of these with real Spotify on one phone, after updating from version 1.

## Set up on a Mac

1. Open <https://developer.spotify.com/dashboard>, open your app (or create one and choose **Web API**).
2. Under **Redirect URIs**, add `http://127.0.0.1:5173` exactly, with no slash at the end. Save.
3. Under **User Management**, add her name and Spotify email. Up to five people can use the app. The account that owns the Spotify app needs Premium, and so does she.
4. In Terminal, go to this `code` folder and run:

   ```
   cp .env.example .env.local
   open -e .env.local
   ```

5. Paste the **Client ID** after `VITE_SPOTIFY_CLIENT_ID=` and save. Never use the Client Secret.
6. Run `npm install`, then `npm run dev`, and open <http://127.0.0.1:5173>. Don't use `localhost`; Spotify rejects it.

If you used the pilot before, connect once more. The app now needs three more permissions.

## Put it online with Vercel

A phone needs an HTTPS address. Vercel builds the app from this folder; `vercel.json` holds the settings.

1. In Terminal, in this `code` folder, run `npx vercel login` and sign in.
2. Run `npx vercel link`. Create a new project and name it `stereo-p`.
3. Run `npx vercel env add VITE_SPOTIFY_CLIENT_ID production` and paste the **Client ID**. It ends up readable in the web page, which is expected. Never add the Client Secret.
4. Run `npx vercel --prod`. Note the project's permanent address, such as `https://stereo-p.vercel.app`. Yours may differ if that name is taken.
5. In the Spotify dashboard, add that permanent address as another redirect URI, with no slash at the end.

Always use the permanent address. Each upload also gets a long one-off address, and Spotify sign-in won't work there.

The project is connected to GitHub, so every push to `main` puts a new version online. Vercel runs lint and the tests first, and keeps the old version online if anything fails. Don't use `npx vercel --prod` for a release, because it skips UAT. Phones pick it up the next time the app is opened, sometimes on the second opening. Changing the address, name or icon after she installs can mean installing again.

## Try it on UAT first

UAT is a second copy of the app, for testing on a real phone before she gets a change. It has its own address, Spotify app, sign-in, name (**Stereo P UAT**) and icon badge, so it can sit beside the live app on one phone.

**UAT is at <https://stereo-p-uat.vercel.app>.**

### Set it up once

This is already done. It's here in case UAT ever has to be made again.

1. In Vercel, import this GitHub repository again as a new project named `stereo-p-uat`. In its settings, set the production branch to `uat`. Note its permanent address.
2. In the Spotify dashboard, create an app named "Stereo P UAT". Add that address and `http://127.0.0.1:5173` as redirect URIs, with no slash at the end. Under **User Management**, add each tester.
3. In the `stereo-p-uat` project only, add two production environment variables: `VITE_SPOTIFY_CLIENT_ID` with the **UAT** Client ID, and `VITE_STAGE` with `uat`. Then open **Deployments**, choose **Create Deployment** and enter `uat`. Don't use **Redeploy** on the first build, because that builds `main` again.

Never add `VITE_STAGE` to the live project. Keep this folder linked to the live project, so don't run `npx vercel link` again.

### For every release

1. Build the change on its own branch and run the checks under "For development".
2. Merge it into `uat` and push `uat`.
3. Open the UAT app already installed on the phone, which also tests updating. Tap the three coloured dots: the build shown should match the start of the newest commit on `uat`.
4. Go through the phone checklist below.
5. Run `git push origin uat:main` to send her that exact code. If Git refuses, `main` has something `uat` lacks: merge `main` into `uat` and test again. Never force it.
6. If something goes wrong, use Instant Rollback in Vercel, then fix it through `uat`. Undo the rollback or promote the fix afterwards, or later pushes may not go live.

## Check on her phone, in this order

1. **Sign-in from the installed app.** Open the address, install it, open it from the home screen, then connect Spotify. It should come back to the installed app, not the browser. This is the biggest risk on iPhone. If it fails, use the browser version for now and note what happened.
2. **Locked phone.** Play a song, lock the phone, and let it play to the end and into the next song.
3. Close the app fully, open it again, and check she is still signed in and her colour is kept.
4. Her most played songs, playlists and liked songs appear.
5. Close Spotify completely, tap a song here, follow "Wake up Spotify", come back, and check that her song starts by itself.
   Open Spotify once with the top row and once with the bottom button. Both should open the song she picked. If she presses play there, the song should carry on when she returns, with her list after it.
6. Play one song from each era: up to 1969, the 70s, the 80s, the 90s, 2000 to 2015, and 2016 onwards. Try every button in each, and the radio's FM and AM switch.
   Then tap the three coloured dots, keep one player for every song, close the app fully and open it again. The player should still be there. Go back to **Match the song**.
7. On the click-wheel player, circle the wheel with a finger, both with the song menu open and closed.
8. Try all four colours, and check nothing sits under the notch or the home bar.
9. Skip songs inside Spotify. This app can take up to 10 seconds to notice.
10. Turn on flight mode and open the app. It should open and explain that it needs a connection.
11. Android only: Back closes the panel, menu or screen on top, and closes the app only from Songs. Try the button and the edge swipe, and once more straight after signing in.
12. Android only: the Install button should open the phone's own prompt.

## Good to know

- Songs on remasters and compilations show the later release's year, so some get a newer player.
- Spotify hides a phone when its app has been idle. That is what "Wake up Spotify" is for.
- Only her sign-in, colour, player and radio band are saved on the phone. Songs and lists are kept in memory for one visit.
- Before sharing this publicly, review Spotify's design rules and logo requirements.

## For development

| Command | What it does |
|---|---|
| `npm run dev:fake` | The app with a pretend Spotify and made-up songs. Set a scene in the address: `/?song=4&at=80&colour=pink`, `/?devices=none`, `/?history=none`, `/?awkward=true` |
| `npm test` | Tests for eras, dates, sign-in, lists, devices and the song menu |
| `npm run lint` / `npm run build` | Checks, and the finished site in `dist` |
| `npm run icons` | Redraws the live icons and the UAT ones from `assets/icon-1024.png` |
| `node scripts/shots.mjs shots` | Every player in every colour, beside the prototype (needs `dev:fake` running) |
| `node scripts/screens.mjs shots` | Every other screen (needs `dev:fake` running) |
| `node scripts/behave.mjs` | Gestures, focus and movement (needs `dev:fake` running) |
| `node scripts/motion.mjs` | Moving parts never jump (needs `dev:fake` running) |
| `node scripts/pictures.mjs` | Redraws the small pictures in the player sheet. Run it after changing a player's drawing (needs `dev:fake` running) |
| `node scripts/names.mjs` | Long song names roll sideways (needs `dev:fake` running) |
| `node scripts/back.mjs` | The Back button (needs `dev:fake` running). Add `signin <address>` to check Back after sign-in on a preview |
| `node scripts/offline.mjs <address>` | Offline and install checks on a running `npx vite preview --port 4173` |

The scripts use the Chrome already on this Mac.

- `src/app-info.ts` the app's name, in one place
- `src/auth.ts`, `src/spotify.ts`, `src/usePlayer.ts` sign-in, requests, playback
- `src/lib/` eras, her choice of player, colours, lists, song position, installing, text fitting
- `src/players/` the six drawings and the one shared set of controls
- `src/screens/` everything else she sees
- `src/dev/` the pretend Spotify, left out of real builds
- `build/` the manifest and service worker
