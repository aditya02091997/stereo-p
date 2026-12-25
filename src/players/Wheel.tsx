import { memo } from 'react'
import { clock } from '../format'
import { useSeconds } from '../lib/position'
import { mix, type Theme } from '../lib/themes'
import { ACROSS, backdrop, C, Cover, dots, G, I, lin, Name, onStage, P, R, T, W, type IconName } from './draw'
import type { ArtProps, Song } from './types'

// Ported from ERA.wheel in design/source/engine.js. The song menu's rows are real buttons, in SongMenu.tsx.
const K = '#17191D'
const GREY = '#5A5F68'
const F = { font: 'screen' } as const

const Body = memo(({ t, device, icon }: { t: Theme; device: string; icon: IconName }) => {
  const disc = (x: number, y: number, r: number) => G(C(x, y + 1.5, r, W, { opacity: 0.6 }), C(x, y, r, 'url(#wh-wh)', { stroke: t.key, strokeOpacity: 0.35, strokeWidth: 1 }))
  return (
    <>
      <defs>
        {lin('wh-met', [[0, mix(t.deep, t.key, 0.3)], [0.05, t.deep], [0.16, mix(t.shell, W, 0.35)], [0.34, t.shell], [0.7, mix(t.shell, t.deep, 0.5)], [0.93, t.deep], [1, mix(t.deep, t.key, 0.4)]], onStage(ACROSS))}
        {lin('wh-hd', [[0, W], [0.5, '#E4E7EB'], [1, '#B9BFC8']])}
        {lin('wh-sel', [[0, mix(t.key, W, 0.32)], [0.5, t.key], [1, mix(t.key, t.keyLip, 0.6)]])}
        {lin('wh-trk', [[0, '#C3C8CF'], [1, '#F3F4F6']])}
        {lin('wh-wh', [[0, W], [1, '#E3E5E9']])}
        {lin('wh-ctr', [[0, mix(t.deep, t.key, 0.12)], [1, mix(t.shell, W, 0.4)]])}
        {lin('wh-bat', [[0, '#A6E58A'], [1, '#4FAE35']])}
      </defs>
      {backdrop('url(#wh-met)')}
      {disc(42, 74, 21)}{I('down', 42, 75, 24, GREY)}
      {disc(348, 74, 21)}{dots(t, 348, 74)}
      {R(104, 54, 182, 42, W, 21, { opacity: 0.55 })}{R(104, 53, 182, 42, 'url(#wh-wh)', 21, { stroke: t.key, strokeOpacity: 0.35 })}{I(icon, 126, 74, 20, GREY)}
      <Name x={140} y={79} text={device} size={15} least={12} width={136} fill="#33373E" o={F} />
      {R(16, 109, 358, 491, W, 16, { opacity: 0.5 })}{R(16, 107, 358, 491, K, 16)}{R(26, 117, 338, 471, W, 3)}{R(26, 117, 338, 28, 'url(#wh-hd)', 3)}{R(26, 145, 338, 1, '#8C929C')}
      {R(327, 125, 27, 13, W, 2, { stroke: '#6B717B', strokeWidth: 1 })}{R(329, 127, 19, 9, 'url(#wh-bat)', 1)}{R(355, 128.5, 2, 6, '#6B717B')}
      {C(195, 708, 100, W, { opacity: 0.55 })}{C(195, 706, 100, 'url(#wh-wh)', { stroke: t.key, strokeOpacity: 0.3, strokeWidth: 1 })}
      {T(195, 639, 'MENU', 16, GREY, { ...F, w: 700, a: 'middle', ls: 0.8 })}{I('previous', 113, 706, 24, GREY)}{I('next', 277, 706, 24, GREY)}
      {C(195, 706, 43, 'url(#wh-ctr)', { stroke: t.key, strokeOpacity: 0.45, strokeWidth: 1.2 })}
      {T(195, 830, 'Music from Spotify', 14, t.ink, { a: 'middle' })}
    </>
  )
})

const Screen = memo(({ song, menu, place, roll }: { song: Song; roll: boolean; menu: boolean; place?: string }) =>
  menu ? (
    <>
      {T(195, 136.5, 'Songs', 17, K, { ...F, a: 'middle' })}
      {R(26, 476, 338, 1, '#C3C8CF')}<Cover href={song.cover} x={36} y={484} size={58} />
      <Name x={104} y={509} text={song.name} size={17} width={250} fill={K} o={F} roll={roll} />
      <Name x={104} y={530} text={song.artists} size={15} width={250} fill={GREY} o={{ ...F, w: 400 }} />
    </>
  ) : (
    <>
      {T(195, 136.5, 'Now Playing', 17, K, { ...F, a: 'middle' })}
      <Cover href={song.cover} x={49} y={154} size={292} />
      <Name x={195} y={472} text={song.name} size={21} least={18} width={316} fill={K} o={{ ...F, w: 700, a: 'middle' }} roll={roll} />
      <Name x={195} y={496} text={song.artists} size={17} least={15} width={250} fill="#33373E" o={{ ...F, a: 'middle', w: 400 }} />
      {T(195, 518, String(song.year ?? ''), 16, GREY, { ...F, a: 'middle', w: 400 })}
      {place ? T(195, 563, place, 15, GREY, { ...F, a: 'middle', w: 400 }) : null}
      {I('external', 348, 500, 22, GREY)}
    </>
  ),
)

const Buttons = memo(({ t, on, shuffle, repeat, menu }: { t: Theme; on: boolean; shuffle: boolean; repeat: boolean; menu: boolean }) => {
  const side = (x: number, icon: IconName, active: boolean) => G(
    C(x, 707.5, 22, W, { opacity: 0.6 }), C(x, 706, 22, active ? t.ink : 'url(#wh-wh)', { stroke: t.key, strokeOpacity: 0.35, strokeWidth: 1 }), I(icon, x, 706, 22, active ? t.light : GREY))
  return (
    <>
      {I(on ? 'play' : 'pause', 42, 131, 17, t.key)}
      {I(on && !menu ? 'pause' : 'play', 195, 706, 38, t.ink)}
      {side(46, 'shuffle', shuffle)}{side(344, 'repeat', repeat)}
    </>
  )
})

function Progress({ length }: { length: number }) {
  const s = useSeconds()
  const w = 318 * (length ? Math.min(1, s / length) : 0)
  return (
    <>
      {T(36, 563, clock(s * 1000), 15, K, F)}{T(354, 563, `-${clock(Math.max(0, length - s) * 1000)}`, 15, K, { ...F, a: 'end' })}
      {R(36, 572, 318, 12, 'url(#wh-trk)', 2, { stroke: '#8C929C', strokeWidth: 1 })}{R(36, 572, w, 12, 'url(#wh-sel)', 2)}{R(36, 573, w, 4.5, W, 2, { opacity: 0.28 })}
      <g transform={`translate(${(36 + w).toFixed(1)} 578)`}>{P('M0 -9L7 0 0 9-7 0z', W, { stroke: '#33373E', strokeWidth: 1.5 })}</g>
    </>
  )
}

export function Wheel({ t, song, on, shuffle, repeat, device, deviceIcon, place, menu = false, steady }: ArtProps) {
  return (
    <>
      <Body t={t} device={device} icon={deviceIcon} />
      <Screen song={song} roll={on && !steady} menu={menu} place={place?.of ? `${place.at} of ${place.of}` : undefined} />
      <Progress length={song.seconds} />
      <Buttons t={t} on={on} shuffle={shuffle} repeat={repeat} menu={menu} />
    </>
  )
}
