import { useEffect, useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { artistsOf, artOf, clock } from './format'
import { LEVEL, useBack } from './lib/back'
import { choice, playerFor } from './lib/choice'
import { ERA_NAMES, eraOf, yearOf } from './lib/era'
import { position, useSeconds } from './lib/position'
import { keepColour, setColour, THEMES, useColour, type ThemeName } from './lib/themes'
import { ICONS, type IconName } from './players/draw'
import type { Track } from './spotify'
import type { Player } from './usePlayer'

export const Icon = ({ name, size = 24, colour = 'currentColor' }: { name: IconName; size?: number; colour?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{ICONS[name](colour)}</svg>
)
export const AppIcon = ({ size, radius }: { size: number; radius: number }) => (
  <img src="/icon-192.png" width={size} height={size} alt="" style={{ borderRadius: radius, display: 'block' }} />
)
export const Cover = ({ src, size }: { src?: string; size: number | 'fill' }) => {
  const style = size === 'fill' ? { width: '100%', aspectRatio: '1' } : { width: size, height: size }
  return src ? <img className="cov" src={src} alt="" style={style} loading="lazy" /> : <span className="cov blank" style={style}><Icon name="home" /></span>
}
export const Key = ({ small, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { small?: boolean }) => (
  <button type="button" className={`key ${small ? 's' : ''} ${className}`} {...rest} />
)
export const Quiet = (props: ButtonHTMLAttributes<HTMLButtonElement>) => <button type="button" className="txt" {...props} />

export const Heading = ({ children, ...rest }: { children: ReactNode; className?: string }) => <h1 tabIndex={-1} {...rest}>{children}</h1>

/** A message with a clear next step, for offline, Premium and similar moments. */
export const Middle = ({ children, foot }: { children: ReactNode; foot?: ReactNode }) => (
  <div className="app">
    <div className="mid">{children}</div>
    {foot && <div className="foot">{foot}</div>}
  </div>
)

export function ColourButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="ib" onClick={onClick} aria-label="Change player and colour">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <g stroke="var(--ink)" strokeWidth="1.5">
          <circle cx="8.5" cy="10" r="6" fill="var(--shell)" />
          <circle cx="19.5" cy="10" r="6" fill="var(--acc)" />
          <circle cx="14" cy="19.5" r="6" fill="var(--acc2)" />
        </g>
      </svg>
    </button>
  )
}

/** The first-time screen's big tiles. Nothing is saved until she confirms. */
export function ColourTiles() {
  const current = useColour()
  return (
    <div className="tiles">
      {(Object.keys(THEMES) as ThemeName[]).map((name) => {
        const t = THEMES[name]
        return (
          <button type="button" key={name} className="tile" aria-pressed={name === current} onClick={() => setColour(name, false)} style={{ background: t.shell, color: t.ink, boxShadow: `0 5px 0 ${t.deep}`, outlineColor: t.deep }}>
            <svg className="kn" width="74" height="74" viewBox="0 0 74 74" aria-hidden="true">
              <circle cx="37" cy="40" r="32" fill={t.keyLip} />
              <circle cx="37" cy="36" r="32" fill={t.key} />
              <path d="M29 23v26l22-13z" fill="#fff" />
            </svg>
            {name === current && <span className="ck" style={{ background: t.ink }}><Icon name="check" size={20} colour="#fff" /></span>}
            {t.name}
          </button>
        )
      })}
    </div>
  )
}
export { keepColour }

export function SongRow({ track, current, playing, onPlay }: { track: Track; current: boolean; playing: boolean; onPlay: () => void }) {
  const year = yearOf(track)
  const chosen = choice.use()
  return (
    <li>
      <button
        type="button"
        className={`row ${current ? 'on' : ''} ${current && !playing ? 'pz' : ''}`}
        onClick={onPlay}
        aria-label={`Play ${track.name} by ${artistsOf(track)}, ${year ?? 'no date'}, ${ERA_NAMES[playerFor(year, chosen)]}${current ? ', playing now' : ''}`}
      >
        <Cover src={artOf(track, 150)} size={50} />
        <span className="m">
          <b>{current && <span className="now" aria-hidden="true"><i /><i /><i /></span>}{track.name}</b>
          <span>{track.explicit && <abbr title="Explicit">E</abbr>}{artistsOf(track)}</span>
        </span>
        <span className="y">{chosen === 'auto' && <Icon name={eraOf(year)} size={23} />}{year ?? 'No date'}</span>
      </button>
    </li>
  )
}

function MiniProgress({ length }: { length: number }) {
  const seconds = useSeconds()
  return <div className="pr"><i style={{ width: `${length ? (seconds / (length / 1000)) * 100 : 0}%` }} /></div>
}
export function MiniPlayer({ player, onOpen }: { player: Player; onOpen: () => void }) {
  const track = player.playback?.item
  if (!track) return null
  const playing = player.playback!.is_playing
  return (
    <div className="mp" role="region" aria-label="Now playing">
      <button type="button" className="go" onClick={onOpen} aria-label={`Open player, ${track.name} by ${artistsOf(track)}`}>
        <Cover src={artOf(track, 140)} size={46} />
        <span className="m"><b>{track.name}</b><span>{artistsOf(track)}</span></span>
      </button>
      <button type="button" className="bt" onClick={player.toggle} aria-label={playing ? 'Pause' : 'Play'}><Icon name={playing ? 'pause' : 'play'} size={30} /></button>
      <button type="button" className="bt" onClick={player.next} aria-label="Next song"><Icon name="next" size={26} /></button>
      <MiniProgress length={track.duration_ms} />
    </div>
  )
}

/** Slides up from the bottom. The browser's own dialog keeps focus inside and closes on Escape. */
export function Sheet({ title, onClose, light, children }: { title: string; onClose: () => void; light?: boolean; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useBack(true, LEVEL.sheet, onClose)
  // A layout effect closes the dialog while it is still on the page, so focus goes back to the button that opened it.
  useLayoutEffect(() => {
    const element = dialog.current
    const opener = document.activeElement
    element?.showModal?.()
    return () => {
      element?.close?.()
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={dialog}
      className={`sheet ${light ? 'see' : ''}`}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialog.current) onClose()
      }}
    >
      <div className="in">
        <h2 tabIndex={-1} autoFocus>{title}</h2>
        {children}
        <button type="button" className="x" onClick={onClose} aria-label="Close"><Icon name="close" size={22} /></button>
      </div>
    </dialog>
  )
}

/** The slider on every player. It sends its value only when released, so dragging doesn't flood Spotify. */
export function Seek({ length, disabled, onSeek }: { length: number; disabled?: boolean; onSeek: (ms: number) => void }) {
  const seconds = useSeconds()
  const draft = useRef<number | null>(null)
  const commit = () => {
    if (draft.current === null) return
    onSeek(draft.current * 1000)
    draft.current = null
    position.drag(null)
  }
  useEffect(() => () => position.drag(null), [])
  return (
    <input
      type="range"
      min={0}
      max={Math.floor(length / 1000) || 1}
      value={seconds}
      disabled={disabled || !length}
      aria-label="Position in song"
      aria-valuetext={`${clock(seconds * 1000)} of ${clock(length)}`}
      onChange={(event) => {
        draft.current = Number(event.target.value)
        position.drag(draft.current * 1000)
      }}
      onPointerUp={commit}
      onPointerCancel={commit}
      onKeyUp={commit}
      onBlur={commit}
    />
  )
}
