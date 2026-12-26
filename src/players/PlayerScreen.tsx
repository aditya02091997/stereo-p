import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { artistsOf, artOf } from '../format'
import { LEVEL, useBack } from '../lib/back'
import { band } from '../lib/band'
import { choice, playerFor } from '../lib/choice'
import { ERA_NAMES, yearOf, type Era } from '../lib/era'
import { position } from '../lib/position'
import { THEMES, useColour } from '../lib/themes'
import { Heading, Seek } from '../parts'
import { getQueue, type Track } from '../spotify'
import { isSameSong, type Player } from '../usePlayer'
import { Cassette } from './Cassette'
import { Disc } from './Disc'
import type { IconName } from './draw'
import { fit } from './fit'
import { Radio } from './Radio'
import { SongMenu } from './SongMenu'
import { Touch } from './Touch'
import { Turntable } from './Turntable'
import { POS, SIZE, type Art, type Song } from './types'
import { Wheel } from './Wheel'

const ART: Record<Era, Art> = { turntable: Turntable, radio: Radio, cassette: Cassette, cd: Disc, wheel: Wheel, modern: Touch }
function useStage() {
  const stage = useRef<HTMLDivElement>(null)
  const probe = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState(() => fit(window.innerWidth, window.innerHeight, 0))
  useLayoutEffect(() => {
    const measure = () => {
      if (stage.current?.clientWidth) setPlace(fit(stage.current.clientWidth, stage.current.clientHeight, probe.current?.offsetHeight ?? 0))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  return { stage, probe, place }
}

const still = window.matchMedia?.('(prefers-reduced-motion: reduce)')
const useSteady = () =>
  useSyncExternalStore((listener) => {
    still?.addEventListener?.('change', listener)
    return () => still?.removeEventListener?.('change', listener)
  }, () => still?.matches ?? false)

export const deviceIcon = (type = ''): IconName => {
  const kind = type.toLowerCase()
  return kind === 'computer' ? 'laptop' : kind === 'smartphone' || kind === 'tablet' ? 'phone' : 'speaker'
}

const spot = (name: keyof typeof POS): CSSProperties => ({ left: POS[name][0], top: POS[name][1], width: SIZE[name][0], height: SIZE[name][1] })

type Props = { player: Player; track: Track; onBack: () => void; onColour: () => void }

export function PlayerScreen({ player, track, onBack, onColour }: Props) {
  const playback = player.playback!
  const theme = THEMES[useColour()]
  const steady = useSteady()
  const { stage, probe, place } = useStage()
  const year = yearOf(track)
  const era = playerFor(year, choice.use())
  const Drawing = ART[era]
  const dial = band.use()
  const otherDial = dial === 'FM' ? 'AM' : 'FM'
  const on = playback.is_playing
  const blocked = playback.actions?.disallows ?? {}
  const repeat = playback.repeat_state
  const { name, type } = playback.device
  const artists = artistsOf(track)
  const cover = artOf(track, 640)
  const song = useMemo<Song>(() => ({ name: track.name, artists, year, seconds: Math.floor(track.duration_ms / 1000), cover }), [track.name, artists, year, track.duration_ms, cover])

  // The list this app started, as long as the song still belongs to it.
  const started = player.started
  const index = started ? started.tracks.findIndex((t) => isSameSong(track, t)) : -1
  const listed = started && index >= 0 ? { at: index + 1, of: started.contextUri ? null : started.tracks.length } : undefined

  // Song menu, on the click-wheel player only.
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const [selected, setSelected] = useState(0)
  const [queue, setQueue] = useState<Track[] | null>(null)
  if (menuFor !== null && era !== 'wheel') setMenuFor(null) // so it isn't open when the click wheel comes back
  const menu = era === 'wheel' && menuFor === track.uri
  const songs = listed ? started!.tracks : queue
  const count = songs?.length ?? 0

  const closeMenu = useCallback(() => setMenuFor(null), [])
  useBack(menu, LEVEL.menu, closeMenu)
  const toggleMenu = () => {
    if (menu) return closeMenu()
    setMenuFor(track.uri)
    setSelected(Math.max(0, index))
    if (!listed) {
      setQueue(null)
      getQueue().then(setQueue, (cause: Error) => {
        closeMenu()
        player.setError(cause instanceof TypeError ? 'No connection to Spotify. Check your internet.' : cause.message)
      })
    }
  }
  const playRow = (i: number) => {
    closeMenu()
    if (!songs?.[i] || isSameSong(track, songs[i])) return
    if (listed && started!.contextUri) void player.playList(started!.contextUri, songs, i)
    else void player.playFrom(songs, i)
  }

  const move = useCallback((step: number) => setSelected((now) => Math.max(0, Math.min(count - 1, now + step))), [count])

  useEffect(() => {
    if (!menu) return
    const press = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (event.key === 'Escape') closeMenu()
      if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !(event.target as HTMLElement).matches('input')) {
        event.preventDefault()
        move(event.key === 'ArrowDown' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [menu, closeMenu, move])

  // Circling a finger on the wheel: scrolls the menu, or moves through the song when it is closed.
  const ring = useRef<HTMLDivElement>(null)
  const turned = useRef(false)
  const startTurn = (event: ReactPointerEvent) => {
    turned.current = false
    const box = ring.current?.getBoundingClientRect()
    if (!box) return
    const cx = box.left + box.width / 2
    const cy = box.top + box.height / 2
    const reach = Math.hypot(event.clientX - cx, event.clientY - cy) / (box.width / 2)
    if (reach < 0.45 || reach > 1.05) return
    const angle = (e: { clientX: number; clientY: number }) => Math.atan2(e.clientY - cy, e.clientX - cx)
    let last = angle(event)
    let sum = 0
    let target: number | null = null
    const id = event.pointerId
    const canSeek = !blocked.seeking
    const turn = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      let change = angle(e) - last
      if (change > Math.PI) change -= 2 * Math.PI
      if (change < -Math.PI) change += 2 * Math.PI
      last = angle(e)
      sum += change
      const notch = menu ? 0.42 : 0.16
      const steps = Math.trunc(sum / notch)
      if (!steps) return
      sum -= steps * notch
      turned.current = true
      if (menu) move(steps)
      else if (canSeek) {
        target = Math.max(0, Math.min(track.duration_ms - 1000, (target ?? position.now()) + steps * 2000))
        position.drag(target)
      }
    }
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      window.removeEventListener('pointermove', turn)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      if (target !== null) {
        if (e.type === 'pointerup') void player.seek(target)
        position.drag(null)
      }
      setTimeout(() => (turned.current = false), 0) // after the click this turn would cause
    }
    window.addEventListener('pointermove', turn)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  const box: CSSProperties = { transform: `translate(${place.left}px, ${place.top}px) scale(${place.scale})` }
  const menuSong = songs?.[selected]
  return (
    <div className="stage" ref={stage} data-era={era}>
      <div className="probe" ref={probe} />
      <Heading className="vh">{`${track.name} by ${artists}, ${ERA_NAMES[era]}`}</Heading>
      <div
        className="player"
        style={box}
        onPointerDown={era === 'wheel' ? startTurn : undefined}
        onClickCapture={(event) => {
          if (!turned.current) return
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        <svg className="art" viewBox="0 0 390 844" aria-hidden="true">
          <Drawing
            t={theme} song={song} on={on} shuffle={playback.shuffle_state} repeat={repeat !== 'off'}
            device={on ? `Playing on ${name}` : name} deviceName={name} deviceIcon={deviceIcon(type)} place={listed} menu={menu} band={dial} steady={steady}
          />
          {repeat === 'track' && (
            <>
              <circle cx="359" cy="693" r="8.5" fill={theme.light} stroke={theme.ink} strokeWidth="1.5" />
              <text x="359" y="697.5" fontSize="12" fontWeight="700" textAnchor="middle" fill={theme.ink}>1</text>
            </>
          )}
        </svg>

        <button type="button" style={spot('back')} onClick={onBack} aria-label="Back to songs" />
        <button type="button" style={spot('device')} onClick={player.openPicker} aria-label={`Playing on ${name}. Change device`} />
        <button type="button" style={spot('colour')} onClick={onColour} aria-label="Change player and colour" />
        {!menu && track.external_urls.spotify && <a style={spot('open')} href={track.external_urls.spotify} target="_blank" rel="noreferrer" aria-label="Open in Spotify" />}
        {era === 'radio' && <button type="button" style={spot('band')} onClick={() => band.set(otherDial)} aria-label={`Radio band, ${dial}. Switch to ${otherDial}`} />}
        {era === 'wheel' && (
          <>
            <div className="ring" ref={ring} style={{ left: 195, top: 706, width: 200, height: 200 }} />
            <button type="button" style={spot('menu')} onClick={toggleMenu} aria-expanded={menu} aria-label={menu ? 'Close song menu' : 'Open song menu'} />
            {menu && <SongMenu songs={songs} selected={selected} current={track} theme={theme} onPick={playRow} />}
          </>
        )}
        <span className="seek" style={spot('seek')}>
          <Seek key={track.uri} length={track.duration_ms} disabled={blocked.seeking} onSeek={player.seek} />
        </span>
        <button type="button" style={spot('shuffle')} onClick={player.toggleShuffle} disabled={blocked.toggling_shuffle} aria-pressed={playback.shuffle_state} aria-label="Shuffle" />
        <button type="button" style={spot('previous')} onClick={player.previous} aria-label="Previous song" />
        <button
          type="button"
          style={spot('play')}
          onClick={() => (menu && menuSong ? playRow(selected) : void player.toggle())}
          aria-label={menu && menuSong ? `Play ${menuSong.name}` : on ? 'Pause' : 'Play'}
        />
        <button type="button" style={spot('next')} onClick={player.next} disabled={blocked.skipping_next} aria-label="Next song" />
        <button
          type="button" style={spot('repeat')} onClick={player.cycleRepeat} disabled={blocked.toggling_repeat_context && blocked.toggling_repeat_track}
          aria-label={`Repeat, ${{ off: 'off', context: 'all songs', track: 'this song' }[repeat]}`}
        />
      </div>
    </div>
  )
}
