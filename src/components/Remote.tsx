import { useEffect, useState, type CSSProperties } from 'react'
import { artistsOf, artOf, clock } from '../format'
import { positionOf, type Player, type Snapshot } from '../usePlayer'
import { deviceIcon, Icon } from './Icon'

/** A slider that only sends its value when released, so dragging doesn't flood Spotify. */
function Slider({ value, max, label, text, disabled, onCommit, onDrag }: {
  value: number
  max: number
  label: string
  text: string
  disabled?: boolean
  onCommit: (value: number) => void
  onDrag?: (value: number | null) => void
}) {
  const [draft, setDraft] = useState<number | null>(null)
  const shown = draft ?? value
  const commit = () => {
    if (draft === null) return
    onCommit(draft)
    setDraft(null)
    onDrag?.(null)
  }
  return (
    <input
      type="range"
      min={0}
      max={max || 1}
      value={shown}
      disabled={disabled}
      aria-label={label}
      aria-valuetext={text}
      style={{ '--fill': `${max ? (shown / max) * 100 : 0}%` } as CSSProperties}
      onChange={(event) => {
        setDraft(Number(event.target.value))
        onDrag?.(Number(event.target.value))
      }}
      onPointerUp={commit}
      onPointerCancel={commit}
      onKeyUp={commit}
      onBlur={commit}
    />
  )
}

function Progress({ playback, onSeek }: { playback: Snapshot | null; onSeek: (ms: number) => void }) {
  const [now, setNow] = useState(() => Date.now())
  const [drag, setDrag] = useState<number | null>(null)
  const playing = playback?.is_playing ?? false

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [playing])

  const duration = playback?.item?.duration_ms ?? 0
  const position = playback ? positionOf(playback, Math.max(now, playback.readAt)) : 0
  const shown = drag ?? position
  return (
    <div className="progress">
      <Slider
        value={position}
        max={duration}
        label="Position in song"
        text={`${clock(shown)} of ${clock(duration)}`}
        disabled={!duration || playback?.actions?.disallows?.seeking}
        onCommit={onSeek}
        onDrag={setDrag}
      />
      <span>{clock(shown)}</span>
      <span>{clock(duration)}</span>
    </div>
  )
}

export function Remote({ player }: { player: Player }) {
  const { playback, loaded } = player
  const track = playback?.item ?? null
  const device = playback?.device
  const blocked = playback?.actions?.disallows ?? {}
  const art = track && artOf(track, 600)
  const repeat = playback?.repeat_state ?? 'off'

  return (
    <section className="remote" aria-label="Player">
      <button className="device" onClick={player.openPicker}>
        <Icon name={deviceIcon(device?.type ?? 'smartphone')} />
        <span>{device ? `Playing on ${device.name}` : 'Choose where to play'}</span>
      </button>

      <div className="now">
        {art ? <img className="art" src={art} alt={`Cover of ${track.album?.name ?? track.name}`} /> : <div className="art empty"><Icon name="speaker" /></div>}
        <div className="words">
          {track ? (
            <>
              <a className="name" href={track.external_urls.spotify} target="_blank" rel="noreferrer" title="Open in Spotify">{track.name}</a>
              <span className="by">
                {track.explicit && <abbr title="Explicit">E</abbr>}
                {artistsOf(track)}
              </span>
            </>
          ) : (
            <>
              <span className="name">{loaded ? 'Nothing playing' : 'Checking Spotify…'}</span>
              <span className="by">{loaded ? 'Open Spotify on your phone, then search for a song here.' : ''}</span>
            </>
          )}
        </div>
      </div>

      <Progress playback={playback} onSeek={player.seek} />

      <div className="keys">
        <button className="toggle" onClick={player.toggleShuffle} aria-pressed={playback?.shuffle_state ?? false} disabled={!playback || blocked.toggling_shuffle} aria-label="Shuffle">
          <Icon name="shuffle" />
        </button>
        <button className="key" onClick={player.previous} disabled={!playback || blocked.skipping_prev} aria-label="Previous song">
          <Icon name="previous" />
        </button>
        <button className="key main" onClick={player.toggle} aria-label={playback?.is_playing ? 'Pause' : 'Play'}>
          <Icon name={playback?.is_playing ? 'pause' : 'play'} />
        </button>
        <button className="key" onClick={player.next} disabled={!playback || blocked.skipping_next} aria-label="Next song">
          <Icon name="next" />
        </button>
        <button
          className="toggle"
          onClick={player.cycleRepeat}
          aria-pressed={repeat !== 'off'}
          disabled={!playback || blocked.toggling_repeat_context || blocked.toggling_repeat_track}
          aria-label={{ off: 'Repeat off', context: 'Repeating the list', track: 'Repeating this song' }[repeat]}
        >
          <Icon name="repeat" />
          {repeat === 'track' && <b>1</b>}
        </button>
      </div>

      {device?.supports_volume && device.volume_percent !== null && (
        <div className="volume">
          <Icon name="volume" />
          <Slider value={device.volume_percent} max={100} label="Volume" text={`${device.volume_percent}%`} onCommit={player.setVolume} />
        </div>
      )}
      <p className="credit">Music from Spotify</p>
    </section>
  )
}
