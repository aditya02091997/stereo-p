import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { SignedOutError } from '../auth'
import { artistsOf, artOf } from '../format'
import { useInstalled } from '../lib/install'
import { getHomeKind, homeList, likedList, playlistList, problemText, songsIn, usePages, type ListState } from '../lib/lists'
import { ColourButton, Cover, Heading, Icon, Key, SongRow } from '../parts'
import { ApiError, SEARCH_PAGE, searchTracks, type Playlist, type Track } from '../spotify'
import { isSameSong, type Player } from '../usePlayer'
import { InstallBanner } from './FirstTime'

export type OpenList = { kind: 'liked' } | { kind: 'playlist'; id: string; uri: string; name: string; total: number }
type Common = { player: Player; onSignedOut: (message: string) => void; onColour: () => void; onPlaying: () => void }

const scrolls = new Map<string, number>()
/** Top bar and scrolling body. It remembers where she had scrolled to on each screen. */
function Page({ id, title, back, onColour, children }: { id: string; title: string; back?: ReactNode; onColour: () => void; children: ReactNode }) {
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = scrolls.get(id) ?? 0
  }, [id])
  return (
    <>
      <div className="top">{back}<Heading className={back ? 'small' : ''}>{title}</Heading><ColourButton onClick={onColour} /></div>
      <div className="body" ref={body} onScroll={(event) => scrolls.set(id, event.currentTarget.scrollTop)}>{children}</div>
    </>
  )
}

const Nothing = ({ title, text, children }: { title: string; text: string; children?: ReactNode }) => (
  <div className="nothing"><h2>{title}</h2><p className="q">{text}</p>{children}</div>
)
const Problem = ({ cause, onRetry }: { cause: unknown; onRetry: () => void }) => (
  <div className="nothing" role="alert"><h2>That didn’t load</h2><p className="q">{problemText(cause)}</p><Key onClick={onRetry}>Try again</Key></div>
)
const LoadingRows = ({ count = 7 }: { count?: number }) => (
  <div aria-hidden="true">
    {Array.from({ length: count }, (_, i) => (
      <div className="row" key={i}><i className="sk" style={{ width: 50, height: 50 }} /><div className="m"><i className="sk" style={{ height: 17, width: '60%' }} /><i className="sk" style={{ height: 14, width: '42%', marginTop: 7 }} /></div></div>
    ))}
  </div>
)
function More({ list }: { list: ListState<unknown> & { more: () => Promise<void> } }) {
  if (list.next === null || !list.items.length) return null
  return (
    <div className="moreline">
      {list.error ? <p role="alert">{problemText(list.error)}</p> : null}
      <Key small onClick={() => void list.more()} disabled={list.loading}>{list.loading ? 'Loading…' : 'Load more'}</Key>
    </div>
  )
}

function Rows({ tracks, player, onPlay, from = 0 }: { tracks: Track[]; player: Player; onPlay: (index: number) => void; from?: number }) {
  return (
    <ul className="list">
      {tracks.slice(from).map((track, i) => (
        <SongRow key={i + from} track={track} current={isSameSong(player.playback?.item, track)} playing={!!player.playback?.is_playing} onPlay={() => onPlay(i + from)} />
      ))}
    </ul>
  )
}

export function Songs({ player, onSignedOut, onColour, onPlaying, onSearch }: Common & { onSearch: () => void }) {
  const list = usePages(homeList(), onSignedOut)
  const installed = useInstalled()
  const play = (i: number) => void player.playFrom(list.items, i, onPlaying)
  const kind = getHomeKind()
  return (
    <Page id="songs" title={!list.first && kind === 'liked' ? 'Songs you’ve liked' : 'Your most played'} onColour={onColour}>
      {!installed && <InstallBanner />}
      {list.first ? (
        <>
          <p className="vh" role="status">Loading your songs</p>
          <div className="two" aria-hidden="true">{[0, 1].map((i) => <div key={i}><i className="sk" style={{ aspectRatio: '1' }} /><i className="sk" style={{ height: 18, marginTop: 12, width: '75%' }} /></div>)}</div>
          <LoadingRows count={5} />
        </>
      ) : list.error ? (
        <Problem cause={list.error} onRetry={list.more} />
      ) : list.items.length === 0 ? (
        <Nothing title="Nothing here yet" text="Songs you play on Spotify will show up here. Until then, find one you love."><Key onClick={onSearch}>Search for a song</Key></Nothing>
      ) : (
        <>
          <div className="two">
            {list.items.slice(0, 2).map((track, i) => (
              <button type="button" key={track.uri} onClick={() => play(i)} aria-label={`Play ${track.name} by ${artistsOf(track)}`}>
                <Cover src={artOf(track, 300)} size="fill" /><b>{track.name}</b><span>{artistsOf(track)}</span>
              </button>
            ))}
          </div>
          <Rows tracks={list.items} from={2} player={player} onPlay={play} />
        </>
      )}
    </Page>
  )
}

const countOf = (n: number) => `${n} ${n === 1 ? 'song' : 'songs'}`

export function Library({ player, onSignedOut, onColour, onPlaying, onOpen }: Common & { onOpen: (list: OpenList) => void }) {
  const liked = usePages(likedList(), onSignedOut)
  const playlists = usePages(playlistList(), onSignedOut)
  const open = (p: Playlist): OpenList => ({ kind: 'playlist', id: p.id, uri: p.uri, name: p.name, total: p.items?.total ?? 0 })
  return (
    <Page id="library" title="Library" onColour={onColour}>
      <ul className="list">
        <li className="shelf">
          <button type="button" className="row" onClick={() => onOpen({ kind: 'liked' })}>
            <span className="heart"><Icon name="heart" size={30} /></span>
            <span className="m"><b>Liked songs</b><span>{liked.first ? 'Loading…' : liked.error ? 'Tap to try again' : countOf(liked.total)}</span></span>
          </button>
          {liked.items.length > 0 && <button type="button" className="pk" onClick={() => void player.playFrom(liked.items, 0, onPlaying)} aria-label="Play Liked songs"><Icon name="play" colour="#fff" /></button>}
        </li>
        {playlists.items.map((p) => (
          <li className="shelf" key={p.id}>
            <button type="button" className="row" onClick={() => onOpen(open(p))}>
              <Cover src={p.images?.findLast((image) => (image.width ?? 0) >= 150)?.url ?? p.images?.[0]?.url} size={58} />
              <span className="m"><b>{p.name}</b><span>{p.items ? countOf(p.items.total) : 'Playlist'}</span></span>
            </button>
            <button type="button" className="pk" onClick={() => void player.playList(p.uri, [], null, onPlaying)} aria-label={`Play ${p.name}`}><Icon name="play" colour="#fff" /></button>
          </li>
        ))}
      </ul>
      {playlists.first && <><p className="vh" role="status">Loading your playlists</p><LoadingRows count={5} /></>}
      {!!playlists.error && !playlists.items.length && <Problem cause={playlists.error} onRetry={playlists.more} />}
      {!playlists.first && !playlists.error && !playlists.items.length && <p className="q" style={{ marginTop: 18 }}>Playlists you make or follow on Spotify will show up here.</p>}
      <More list={playlists} />
    </Page>
  )
}

export function OneList({ list: open, player, onSignedOut, onColour, onPlaying, onBack }: Common & { list: OpenList; onBack: () => void }) {
  const list = usePages(open.kind === 'liked' ? likedList() : songsIn(open.id), onSignedOut)
  const name = open.kind === 'liked' ? 'Liked songs' : open.name
  const hidden = list.error instanceof ApiError && list.error.status === 404
  // Play all on a playlist plays every song in it. Spotify has no such button for liked songs, so those play from what is loaded.
  const playAll = () => void (open.kind === 'liked' ? player.playFrom(list.items, 0, onPlaying) : player.playList(open.uri, list.items, null, onPlaying))
  return (
    <Page id={open.kind === 'liked' ? 'liked' : open.id} title={name} onColour={onColour} back={<button type="button" className="ib" onClick={onBack} aria-label="Back to library"><Icon name="left" /></button>}>
      {(list.items.length > 0 || hidden) && (
        <div className="allline"><span className="q">{countOf(hidden && open.kind === 'playlist' ? open.total : list.next === null ? list.items.length : list.total)}</span><Key small onClick={playAll}><Icon name="play" size={20} />Play all</Key></div>
      )}
      {list.first ? <><p className="vh" role="status">Loading songs</p><LoadingRows /></>
        : hidden ? <p>Spotify doesn’t let other apps list the songs in this playlist. You can still play it.</p>
        : list.error && !list.items.length ? <Problem cause={list.error} onRetry={list.more} />
        : !list.items.length ? <Nothing title="No songs here yet" text="Songs you add in Spotify will show up here." />
        : <Rows tracks={list.items} player={player} onPlay={(i) => void player.playFrom(list.items, i, onPlaying)} />}
      <More list={list} />
    </Page>
  )
}

type Results = { term: string; tracks: Track[]; offset: number; hasMore: boolean }

export function Search({ query, onQuery, player, onSignedOut, onColour, onPlaying }: Common & { query: string; onQuery: (value: string) => void }) {
  const [results, setResults] = useState<Results | null>(null)
  const [error, setError] = useState<{ term: string; text: string } | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [tries, setTries] = useState(0)
  const box = useRef<HTMLInputElement>(null)
  const term = query.trim()

  const report = (forTerm: string, cause: unknown) => {
    if (cause instanceof SignedOutError) return onSignedOut(cause.message)
    setError({ term: forTerm, text: problemText(cause) })
  }

  useEffect(() => {
    if (term.length < 2) return
    const controller = new AbortController()
    // Wait for a pause in typing, to save requests.
    const timer = setTimeout(async () => {
      try {
        const page = await searchTracks(term, 0, controller.signal)
        if (controller.signal.aborted) return
        setResults({ term, ...page, offset: SEARCH_PAGE })
        setError(null)
      } catch (cause) {
        if (!controller.signal.aborted) report(term, cause)
      }
    }, 450)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, tries])

  async function loadMore() {
    if (!results) return
    setLoadingMore(true)
    try {
      const page = await searchTracks(results.term, results.offset)
      setResults((now) => {
        if (now?.term !== results.term) return now
        const seen = new Set(now.tracks.map((t) => t.uri))
        return { term: now.term, tracks: [...now.tracks, ...page.tracks.filter((t) => !seen.has(t.uri))], offset: results.offset + SEARCH_PAGE, hasMore: page.hasMore }
      })
      setError(null)
    } catch (cause) {
      report(results.term, cause)
    } finally {
      setLoadingMore(false)
    }
  }

  const active = term.length >= 2
  const current = active && results?.term === term ? results : null
  const problem = active && error?.term === term ? error.text : null

  return (
    <Page id="search" title="Search" onColour={onColour}>
      <form className="srch" role="search" onSubmit={(event) => {
        event.preventDefault()
        box.current?.blur() // hide the phone keyboard
      }}>
        <Icon name="search" size={22} />
        <input ref={box} type="search" aria-label="Search for a song or artist" placeholder="Song or artist" value={query} onChange={(event) => onQuery(event.target.value)} autoComplete="off" autoCorrect="off" enterKeyHint="search" />
        {query && <button type="button" onClick={() => { onQuery(''); box.current?.focus() }} aria-label="Clear search"><Icon name="close" size={20} /></button>}
      </form>
      <div style={{ marginTop: 14 }}>
        {!active && <p className="q">Search for a song, then tap it to play. The rest of the list plays after it.</p>}
        {problem && <div className="moreline" role="alert"><p>{problem}</p>{!current && <Key small onClick={() => { setError(null); setTries(tries + 1) }}>Try again</Key>}</div>}
        {active && !current && !problem && <><p className="vh" role="status">Searching</p><LoadingRows count={5} /></>}
        {current?.tracks.length === 0 && <p role="status">No songs found for “{term}”. Check the spelling or try the artist’s name.</p>}
        {current && current.tracks.length > 0 && (
          <>
            <Rows tracks={current.tracks} player={player} onPlay={(i) => void player.playFrom(current.tracks, i, onPlaying)} />
            {current.hasMore && <div className="moreline"><Key small onClick={() => void loadMore()} disabled={loadingMore}>{loadingMore ? 'Loading…' : 'Load more'}</Key></div>}
          </>
        )}
      </div>
    </Page>
  )
}
