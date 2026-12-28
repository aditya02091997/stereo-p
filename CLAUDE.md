# Stereo P

A phone-first PWA that controls the listener's own Spotify app and turns the screen into the player of each song's era. Spotify plays the sound; this app never does. It was made as a gift for one person, who uses the live version: **https://stereo-p.vercel.app**

The live version is 1.1, which added the transistor radio, new era years, and one player for every song.

`README.md` covers setup, hosting and the phone checklist. This file is for working on the code.

## Before you change anything

- **Never put anything straight into production.** `main` is production: a push to it goes live on her phone. This covers every change, however small, including fixes and documents. Don't commit on `main`, merge a pull request into it, or run `npx vercel --prod`.
- **Every change goes to UAT first, in this order:**
  1. Build it on its own branch from `uat`. Run lint, the tests, the build and the browser scripts that fit the change. Vercel repeats all but the browser scripts.
  2. Ask the owner, then merge into `uat` and push. It goes to **https://stereo-p-uat.vercel.app**.
  3. Wait for the owner to test it on a phone and say it works. Passing checks don't replace this.
  4. Ask the owner again, naming the commit. Only after a clear yes, run `git push origin uat:main`, then check the live address. Never force it. If `uat` has changed since the test, test again.
- **If production breaks,** offer the owner an Instant Rollback on Vercel, then fix it through `uat`. Setup and details are in `README.md`.
- **Don't change the app's name, icon or address** without asking. She may have to reinstall or sign in again.
- **Never use or ask for the Spotify Client Secret.** Only `VITE_SPOTIFY_CLIENT_ID`, in `.env.local` or Vercel. Never commit `.env.local`.
- The repository is private. Spotify's design and logo rules need a review before it, or the app, is shared publicly.
- When this folder sits beside `PRD.md`, `PROMPT.md`, `design/`, `pilot/` and `V1.1/`, treat those as read-only sources. They aren't in this repository. For anything 1.1 changed, `V1.1/release-1.1/PRD.md` and its prototype replace the older ones.

## Commands

| Command | What it does |
|---|---|
| `npm run dev:fake` | The app with a pretend Spotify, on http://127.0.0.1:5173. No account needed. **Use this for most work** |
| `npm run dev` | The app with real Spotify. Needs `.env.local` |
| `npm test` / `npm run lint` / `npm run build` | Vitest / oxlint / type check and build into `dist` |
| `node scripts/behave.mjs` | Gestures, focus, control positions |
| `node scripts/back.mjs` | The phone's Back button |
| `node scripts/names.mjs` | Long song names roll sideways |
| `node scripts/motion.mjs` | Moving parts, measured on every frame: no jumps, no gaps in the level lights, still when paused |
| `node scripts/pictures.mjs` | Redraws the small pictures in the player sheet, in `public/players`. **Run it after changing a player's drawing** |
| `node scripts/screens.mjs <folder> [filter]` | Screenshots of the other screens, checked for problems |
| `node scripts/shots.mjs <folder> [filter]` | Every player in every colour beside the prototype. Needs `../V1.1/release-1.1/design` |
| `node scripts/offline.mjs <address>` | Service worker, offline, install. Needs a real build |
| `node scripts/back.mjs signin <address>` | Sign-in and Back, with stand-ins for Spotify's pages. Needs a real build |

- The scripts use the Chrome installed on the computer. All but the last two need `dev:fake` running on port 5173.
- For those last two, run `npx vite preview --port 4173` on a build that has a Client ID (any placeholder works), or give the live address.
- Set a scene in the `dev:fake` address: `song=4&at=80&colour=pink`, `player=cassette`, `band=AM`, `paused`, `devices=none|many`, `premium=false`, `history=little|none`, `signin=out|old`, `broken=true`, `slow=<ms>`, and `awkward=true` for long, Hindi and mixed-script titles.

## Architecture

React 19, TypeScript, Vite. No server, no router, no state library. The browser talks straight to Spotify.

- `src/App.tsx`: chooses the screen. `App` handles starting, sign-in, first use and offline; `Main` holds tabs, open list, player and panels.
- `src/usePlayer.ts`: all playback state. Every command goes through `run` → `send`: show the expected result at once, send it, then read Spotify until it agrees. It also handles sleeping devices ("Wake up Spotify") and missing Premium by keeping the job and running it later.
- `src/spotify.ts`: every Spotify request, and errors turned into plain messages. `ApiError.kind` is `no-device` or `premium`.
- `src/auth.ts`: PKCE sign-in and token refresh, one refresh at a time across tabs.
- `src/lib/`
  - `era.ts`: release year to era. Up to 1969 turntable, 70s radio, 80s cassette, 90s CD, 2000 to 2015 click wheel, 2016 on or unknown touchscreen. The years are only here.
  - `choice.ts`: the player she keeps for every song, or `auto`. **`playerFor` decides which player shows.** Only the era icons in lists use `eraOf` directly.
  - `band.ts`: the radio's FM or AM dial. `saved.ts`: how both are kept on the phone.
  - `position.ts`: the song's position, kept outside React so only moving parts redraw.
  - `back.ts`: the Back button. One browser history step per open layer.
  - `lists.ts`: lists loaded page by page, in memory only.
  - `themes.ts` colours, `text.ts` fonts and measuring, `install.ts` installing and the service worker.
- `src/players/`: `PlayerScreen.tsx` holds the one set of real controls. `Turntable`, `Radio`, `Cassette`, `Disc`, `Wheel` and `Touch` only draw SVG. `types.ts` has the shared positions, `draw.tsx` the drawing helpers.
- `src/screens/`: everything else she sees. `src/parts.tsx`: shared pieces such as `Sheet`, `Key` and `SongRow`.
- `src/dev/`: the pretend Spotify. Real builds must not contain it.
- `build/pwa.ts`: writes the manifest, and `sw.js` with an exact list of the app's files. With `VITE_STAGE=uat`, set only in the UAT project on Vercel, it also changes the name, swaps in the icons from `assets/uat`, and shows the commit in the player sheet.

## Key decisions

- **Real controls over a drawing.** The SVG is hidden from screen readers. Buttons are ordinary HTML placed from `POS` and `SIZE`, in the same place in every era.
- **Drawn at 390×844 and scaled as a whole** (`fit.ts`), starting below the notch. Backgrounds extend past the edges.
- **Nothing from Spotify is stored on the phone.** `localStorage` holds sign-in, colour, player, radio band and the "keep using the browser" choice. `sessionStorage` holds only a history step count. The service worker saves only the app's own files.
- **Sign-in details wait in `localStorage`,** because iPhones can lose `sessionStorage` on the way to Spotify and back.
- **The address never changes between screens,** because Spotify needs an exact redirect match. `back.ts` uses history state instead.
- **After sign-in, `back.ts` skips Spotify's pages,** except on Apple devices, which stay where they are.
- **Polling every 10 seconds,** since Spotify doesn't push changes. There is also a read just after each song should end.
- **One sheet for player and colour,** opened by the three coloured dots. Every tap applies at once. While one player is fixed, song lists hide the era icons but keep the years.
- **The sheet's six pictures are saved images** with a plain sample cover. Live drawings would follow the current song, and Spotify doesn't allow covers to be altered.
- **The radio is a style, not a copy.** Never show Sony's or another real brand's name, logo or model number.
- **No volume slider.** It isn't in the PRD or the prototype. The phone's own buttons do it. `setVolume` in `spotify.ts` is left over from the pilot and unused.

## Conventions

- **Moving parts run only while music plays,** and stay still with reduced motion. Pass `steady` and `on`, and use the `still` class or the `roll` prop.
- **Don't redraw a whole player each second.** Keep static parts in `memo`, and call `useSeconds()` only in the part that moves. A `key`, remount or changed animation style restarts the movement, so run `scripts/motion.mjs` after touching a moving part.
- **A small choice saved on the phone** goes through `saved()`, which copes with unknown values and storage that fails.
- **Covers stay whole and square:** no cropping, spinning, recolouring or covering, and corners of 4px or less.
- **Any title can be long or in any script.** Draw names with `Name` (add `roll` for song names, except on the radio, where they end in …) or `LcdTitle`, never bare `T`. Split text with `lettersOf`, not by character.
- **A new screen, panel or menu needs a `useBack` layer** at the right `LEVEL`. `Sheet` adds its own.
- Text on screen is short and plain, with curly apostrophes (’). Errors say what to do next. The app's name comes from `app-info.ts`.
- Use the darker ink for text on deep colours; the quiet colour is too faint there.
- Comments explain why, in plain words. No semicolons, single quotes, small files.
- Test logic and flows in `tests/`. Check layout, gestures and history in real Chrome with the scripts.
- Say plainly whether something was tested with the pretend Spotify, real Spotify or a real phone.

## Spotify facts that are easy to get wrong

- The redirect address must match exactly, with no slash at the end. Locally it must be `127.0.0.1`, not `localhost`.
- The Spotify app is in development mode: each listener must be on its User Management list, up to five.
- Search returns 10 results at most. Playlist songs are in `items[].item`, and a playlist's count is `items.total`.
- Spotify can play another release of a song. Compare with `isSameSong`, not by `uri`.
- After a command, Spotify can report the old song for a moment. `accept` in `usePlayer.ts` guards against flipping back.

## Known issues and limits

- Songs skipped inside Spotify can take up to 10 seconds to show.
- The year comes from the album, so remasters and compilations can get a newer player.
- Spotify hides a phone whose app has been idle, which leads to "Wake up Spotify".
- If music is already playing at launch, the app opens on the player. Back may close the app there until the screen has been touched once.
- A new version can take two or three openings to appear.
- Changing colour can fail when the phone's storage is full or blocked, because `themes.ts` doesn't use `saved()`.
- Controls shrink with the drawing. At 375×667 the radio's band switch is about 38 pixels high, below the 44 in the PRD.
- iPhones can't install from a button, only through Share. The in-app steps don't mention the final **Add** tap or iOS 26's "Open as Web App" switch, and don't say to use Safari. A plan to improve them was put on hold.
- How long a Spotify sign-in lasts isn't confirmed. If it ends, she is asked to connect again.
- Long artist names, list rows and the small labels on the record and cassette still end in "…".
- Vercel's one-off preview addresses can't sign in to Spotify: they aren't registered, and the Client ID is set for production only. Use the UAT address instead. It has its own Spotify app, with its own list of up to five testers.
- UAT, tested by the owner on one phone (type not recorded): installing, signing in, and staying signed in after an update.
- Version 1.1, tested by the owner with real Spotify on one phone (type not recorded): updating over version 1, the radio, the player choice, the level lights, and the new click-wheel and touchscreen years. Not tested on the other type of phone.
- Version 1, tested by the owner: everything main on Android, and installing and signing in on iPhone. Not reported back for iPhone: playing on while locked, the notch, and rolling names.

## Working traps

- Vite allows one dev server and one build at a time for this project. A second one stops with a "command lock" error, so check port 5173 before starting one. Tests and lint can run alongside.
- jsdom merges history steps made in the same instant. Use `scripts/back.mjs` for those cases.
- A new version can take a few seconds to show on the live address. Wait before checking it.
- After an Instant Rollback on Vercel, new pushes may not go live until the rollback is undone or a newer version is promoted.
