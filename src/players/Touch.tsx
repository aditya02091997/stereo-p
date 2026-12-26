import { memo, type CSSProperties } from 'react'
import { clock } from '../format'
import { useSeconds } from '../lib/position'
import { mix, type Theme } from '../lib/themes'
import { backdrop, C, Cover, dots, G, I, lin, Name, R, rad, T, times, W, type IconName } from './draw'
import type { ArtProps, Song } from './types'

// Ported from ERA.modern in design/source/engine.js.
const glass = (x: number, y: number, w: number, h: number, r: number) =>
  G(R(x, y, w, h, 'url(#mo-gl)', r), R(x + 0.6, y + 0.6, w - 1.2, h - 1.2, 'none', r - 0.6, { stroke: 'url(#mo-hl)', strokeWidth: 1.2 }))

const Light = memo(({ t, on }: { t: Theme; on: boolean }) => (
  <>
    <defs>
      {rad('mo-a', [[0, t.acc], [1, t.acc, 0]])}{rad('mo-b', [[0, t.acc2], [1, t.acc2, 0]])}
      {rad('mo-c', [[0, mix(t.light, W, 0.5)], [1, mix(t.light, W, 0.5), 0]])}
      {lin('mo-gl', [[0, W, 0.78], [1, W, 0.38]])}{lin('mo-hl', [[0, W], [1, W, 0.25]])}{lin('mo-pl', [[0, mix(t.ink, W, 0.16)], [1, t.ink]])}
    </defs>
    {backdrop(t.shell)}
    <g className={on ? 'aura' : 'aura still'}>{C(30, 520, 300, 'url(#mo-a)')}{C(400, 300, 280, 'url(#mo-b)')}{C(90, 60, 260, 'url(#mo-c)')}{C(330, 800, 260, 'url(#mo-c)')}</g>
  </>
))

const Labels = memo(({ t, song, device, icon, roll }: { t: Theme; song: Song; roll: boolean; device: string; icon: IconName }) => (
  <>
    {glass(20, 52, 44, 44, 22)}{I('down', 42, 75, 24, t.ink)}
    {glass(326, 52, 44, 44, 22)}{dots(t, 348, 74)}
    {glass(104, 52, 182, 44, 22)}{I(icon, 126, 74, 20, t.ink)}
    <Name x={140} y={79} text={device} size={14} least={12} width={136} fill={t.ink} />
    {times(5, (k) => R(24 + (5 - k) * 3, 130, 342 - (5 - k) * 6, 324 + (5 - k) * 4.5, t.ink, 8, { opacity: 0.06 }))}
    <Cover href={song.cover} x={24} y={112} size={342} />
    <Name x={24} y={498} text={song.name} size={30} least={21} width={300} fill={t.ink} o={{ w: 700, ls: -0.6 }} roll={roll} />
    <Name x={24} y={524} text={song.artists + (song.year ? ` · ${song.year}` : '')} size={16} width={300} fill={t.ink} o={{ w: 400 }} />
    {glass(334, 480, 40, 40, 20)}{I('external', 354, 500, 20, t.ink)}
    {T(195, 808, 'Music from Spotify', 14, t.ink, { a: 'middle' })}
  </>
))

function Progress({ t, length, on }: { t: Theme; length: number; on: boolean }) {
  const s = useSeconds()
  const f = length ? Math.min(1, s / length) : 0
  return (
    <>
      {times(58, (i) => {
        const h = 6 + 26 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21 + 0.6)) + 4 * (i % 3)
        const played = i / 57 <= f
        const pulsing = i / 57 > f - 0.12
        const near = played && on && i / 57 > f - 0.12 - 3 / 57 // a few bars more, which are settling
        return R(24 + i * 5.93, 578 - h / 2, 3.6, h, t.ink, 1.8,
          near ? { className: 'wave', style: { '--swell': pulsing ? 1 : 0, transformOrigin: '0 578px', animationDelay: `-${((i * 0.11) % 1).toFixed(2)}s` } as CSSProperties } : played ? {} : { opacity: 0.26 })
      })}
      <g transform={`translate(${(24 + 342 * f).toFixed(1)} 578)`}>{R(-2, -22, 4, 44, t.ink, 2)}</g>
      {T(24, 618, clock(s * 1000), 14, t.ink)}{T(366, 618, clock(length * 1000), 14, t.ink, { a: 'end' })}
    </>
  )
}

const Buttons = memo(({ t, on, shuffle, repeat }: { t: Theme; on: boolean; shuffle: boolean; repeat: boolean }) => {
  const round = (x: number, r: number, icon: IconName, size: number, active = false) =>
    active ? G(C(x, 686, r, t.ink), I(icon, x, 686, size, t.light)) : G(glass(x - r, 686 - r, r * 2, r * 2, r), I(icon, x, 686, size, t.ink))
  return (
    <g transform="translate(0 20)">
      {round(46, 22, 'shuffle', 22, shuffle)}{round(113, 33, 'previous', 28)}
      {C(195, 692, 44, t.ink, { opacity: 0.12 })}{C(195, 686, 42, 'url(#mo-pl)')}{I(on ? 'pause' : 'play', on ? 195 : 196, 686, 42, W)}
      {round(277, 33, 'next', 28)}{round(344, 22, 'repeat', 22, repeat)}
    </g>
  )
})

export function Touch({ t, song, on, shuffle, repeat, device, deviceIcon, steady }: ArtProps) {
  return (
    <>
      <Light t={t} on={on} />
      <Labels t={t} song={song} roll={on && !steady} device={device} icon={deviceIcon} />
      <Progress t={t} length={song.seconds} on={on} />
      <Buttons t={t} on={on} shuffle={shuffle} repeat={repeat} />
    </>
  )
}
