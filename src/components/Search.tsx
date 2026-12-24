import { useEffect, useState } from 'react'
import { SignedOutError } from '../auth'
import { PAGE_SIZE, searchTracks, type Track } from '../spotify'
import { artistsOf, artOf, clock } from '../format'
import { Icon } from './Icon'

type Props = {
  query: string
  onQuery: (value: string) => void
  onPlay: (tracks: Track[], index: number) => void
  onSignedOut: (message: string) => void
  playingUri?: string
}
type Results = { term: string; tracks: Track[]; offset: number; hasMore: boolean }

export function Search({ query, onQuery, onPlay, onSignedOut, playingUri }: Props) {
  const [results, setResults] = useState<Results | null>(null)
  const [error, setError] = useState<{ term: string; text: string } | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const term = query.trim()

  const report = (forTerm: string, cause: unknown) => {
    if (cause instanceof SignedOutError) return onSignedOut(cause.message)
    const text = cause instanceof TypeError ? 'No connection to Spotify. Check your internet.' : (cause as Error).message
    setError({ term: forTerm, text })
  }

  useEffect(() => {
    if (term.length < 2) return
    const controller = new AbortController()
    // Wait for a pause in typing, to save requests.
    const timer = setTimeout(async () => {
      try {
        const page = await searchTracks(term, 0, controller.signal)
        if (controller.signal.aborted) return
        setResults({ term, ...page, offset: PAGE_SIZE })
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
  }, [term])

  async function loadMore() {
    if (!results) return
    setLoadingMore(true)
    try {
      const page = await searchTracks(results.term, results.offset)
      setResults((now) => {
        if (now?.term !== results.term) return now
        const seen = new Set(now.tracks.map((t) => t.uri))
        return {
          term: now.term,
          tracks: [...now.tracks, ...page.tracks.filter((t) => !seen.has(t.uri))],
          offset: results.offset + PAGE_SIZE,
          hasMore: page.hasMore,
        }
      })
    } catch (cause) {
      report(results.term, cause)
    } finally {
      setLoadingMore(false)
    }
  }

  const active = term.length >= 2
  const current = results?.term === term ? results : null
  const problem = error?.term === term ? error.text : null

  return (
    <section className="search" aria-label="Search">
      <form
        className="searchbox"
        role="search"
        onSubmit={(event) => {
          event.preventDefault()
          ;(document.activeElement as HTMLElement | null)?.blur() // hide the phone keyboard
        }}
      >
        <Icon name="search" />
        <input
          type="search"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder="Search songs or artists"
          aria-label="Search songs or artists"
          autoComplete="off"
          enterKeyHint="search"
        />
        {query && (
          <button type="button" className="plain" onClick={() => onQuery('')} aria-label="Clear search">
            <Icon name="close" />
          </button>
        )}
      </form>

      <div className="results" aria-live="polite">
        {!active && <p className="hint">Search for a song, then tap it to play. The rest of the list plays after it.</p>}
        {active && problem && <p className="notice" role="alert">{problem}</p>}
        {active && !current && !problem && <p className="hint">Searching…</p>}
        {active && current?.tracks.length === 0 && <p className="hint">No songs found for “{term}”. Check the spelling or try the artist’s name.</p>}
        {active && current && current.tracks.length > 0 && (
          <>
            <ul>
              {current.tracks.map((track, index) => (
                <li key={track.uri} className={track.uri === playingUri ? 'current' : undefined}>
                  <button className="track" onClick={() => onPlay(current.tracks, index)} aria-label={`Play ${track.name} by ${artistsOf(track)}`}>
                    {artOf(track, 64) ? <img src={artOf(track, 64)} alt="" width="48" height="48" loading="lazy" /> : <span className="noart" />}
                    <span className="words">
                      <span className="name">{track.name}</span>
                      <span className="by">
                        {track.explicit && <abbr title="Explicit">E</abbr>}
                        {artistsOf(track)}
                      </span>
                    </span>
                    <span className="time">{clock(track.duration_ms)}</span>
                  </button>
                  {track.external_urls.spotify && (
                    <a className="plain" href={track.external_urls.spotify} target="_blank" rel="noreferrer" aria-label={`Open ${track.name} in Spotify`}>
                      <Icon name="external" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
            {current.hasMore && (
              <button className="secondary" onClick={() => void loadMore()} disabled={loadingMore}>
                {loadingMore ? 'Loading…' : 'Show more songs'}
              </button>
            )}
            <p className="hint">Results from Spotify</p>
          </>
        )}
      </div>
    </section>
  )
}
