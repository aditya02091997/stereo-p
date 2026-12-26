import { memo, type ReactNode } from 'react'
import { clock } from '../format'
import type { Band } from '../lib/band'
import { useSeconds } from '../lib/position'
import { useFontsReady, widthOf } from '../lib/text'
import { mix, type Theme } from '../lib/themes'
import { backdrop, C, Cover, dots, each, G, Gx, I, L, lin, Name, onStage, P, pt, R, T, times, W, type IconName } from './draw'
import type { ArtProps, Song } from './types'

// Ported from ERA.radio in release 1.1's design/source/engine.js.
const F = { font: 'radio' } as const
const K = '#141518'
const NUM = '#F3F1E8'
const RED = '#FF4A33'
const CHROME = 'url(#ra-chr)'
const SX = 282, SY = 314, SR = 83 // speaker
const MX = 101, MY = 506 // where the needle turns
const WIRE = 'M9 318V806a26 26 0 0 0 26 26H355a26 26 0 0 0 26-26V318'
const DIAL = { FM: ['88', '92', '96', '100', '104', '108'], AM: ['530', '600', '800', '1000', '1300', '1600'] }

const cap = (t: Theme, x: number, y: number, r: number, inner: ReactNode, lit = false) =>
  G(C(x, y + 2.5, r, t.keyLip, { opacity: 0.5 }), C(x, y, r, CHROME), C(x, y, r - 2.5, lit ? t.light : 'url(#ra-blk)'), inner)

/** An edge-on wheel beside the dial window. Its ridges move by `turn`. */
const thumb = (t: Theme, y: number, turn: number) => G(
  R(333, y, 33, 42, t.keyLip, 5, { opacity: 0.55 }),
  Gx({ clipPath: `url(#ra-w${y})` }, R(335, y + 2, 33, 38, 'url(#ra-whl)'),
    Gx({ transform: `translate(0 ${(turn % 4).toFixed(1)})` }, times(12, (i) => G(R(335, y - 2 + i * 4, 33, 1.5, '#000000', 0, { opacity: 0.6 }), R(335, y - 0.5 + i * 4, 33, 0.8, W, 0, { opacity: 0.3 }))))),
)

const Body = memo(({ t, device, icon }: { t: Theme; device: string; icon: IconName }) => (
  <>
    <defs>
      {lin('ra-body', [[0, mix(t.shell, W, 0.35)], [0.14, t.shell], [1, mix(t.shell, t.deep, 0.7)]], onStage())}
      {lin('ra-face', [[0, mix(t.shell, W, 0.5)], [0.3, t.shell], [1, mix(t.shell, t.deep, 0.45)]], { x1: 0, y1: 0, x2: 0.5, y2: 1 })}
      {lin('ra-chr', [[0, W], [0.3, '#C6C9CE'], [0.5, '#F6F7F8'], [0.57, '#8B8F96'], [1, '#DCDFE3']])}
      {lin('ra-alu', [[0, '#F4F5F6'], [0.5, '#D3D6DA'], [1, '#E6E8EB']], { x1: 0, y1: 0, x2: 1, y2: 1 })}
      {lin('ra-blk', [[0, '#4A4C52'], [0.16, '#2A2B30'], [1, '#121316']])}
      {lin('ra-gls', [[0, W, 0.2], [1, W, 0.03]])}
      {lin('ra-whl', [[0, '#0C0D0F'], [0.45, '#6A6D74'], [1, '#0C0D0F']])}
      <pattern id="ra-h" width="8" height="8" patternUnits="userSpaceOnUse">{C(2, 2, 1.65, '#26282C')}{C(6, 6, 1.65, '#26282C')}</pattern>
      {each([119, 167], (y) => <clipPath id={`ra-w${y}`}><rect x="335" y={y + 2} width="33" height="38" rx="3" /></clipPath>)}
    </defs>
    {backdrop('url(#ra-body)')}
    {/* The wire stand folds down around the lower half, and turns beside the speaker. */}
    {L(WIRE, t.keyLip, 7, { opacity: 0.35, transform: 'translate(0 2)' })}{L(WIRE, '#8B8F96', 5)}{L(WIRE, '#F4F5F6', 2.2)}
    {each([9, 381], (x) => G(C(x, 318, 7, CHROME, { stroke: '#7C8087', strokeWidth: 0.8 }), L(`M${x - 3} 318h6`, '#5E6269', 1.5)))}
    {cap(t, 42, 74, 21, I('down', 42, 75, 24, NUM))}{cap(t, 348, 74, 21, dots({ ...t, ink: K }, 348, 74))}
    {R(104, 55, 182, 42, t.keyLip, 8, { opacity: 0.45 })}{R(104, 53, 182, 42, CHROME, 8)}{R(106.5, 55.5, 177, 37, K, 6)}{I(icon, 126, 74, 20, NUM)}
    <Name x={140} y={79} text={device} size={14} least={12} width={136} fill={NUM} />
    {R(18, 113, 354, 426, t.keyLip, 20, { opacity: 0.4 })}{R(18, 110, 354, 426, 'url(#ra-face)', 20)}{R(18.75, 110.75, 352.5, 424.5, 'none', 19, { stroke: W, strokeOpacity: 0.6, strokeWidth: 1.5 })}
    {R(27, 119, 300, 90, CHROME, 9)}{R(30, 122, 294, 84, K, 7)}
    {times(41, (i) => R(41.5 + i * 6.75, 129, 1, i % 5 ? 4 : 8, NUM, 0, { opacity: 0.65 }))}
    {thumb(t, 167, 0)}
    {C(SX, SY + 3, SR, t.keyLip, { opacity: 0.5 })}{C(SX, SY, SR, CHROME)}{C(SX, SY, SR - 5, '#6E727A')}{C(SX, SY, SR - 7, 'url(#ra-alu)')}{C(SX, SY, SR - 11, 'url(#ra-h)')}
    {C(SX, SY, SR - 7, 'none', { stroke: '#8B8F96', strokeWidth: 1 })}{P(`M${SX - 70} ${SY - 22}A73 73 0 0 1 ${SX + 22} ${SY - 70}Q${SX - 28} ${SY - 46} ${SX - 70} ${SY - 22}Z`, W, { opacity: 0.3 })}
    {R(28, 414, 334, 112, t.keyLip, 8, { opacity: 0.4 })}{R(28, 411, 334, 112, 'url(#ra-alu)', 8)}
    {times(26, (i) => R(30, 415 + i * 4.1, 330, 0.8, i % 3 ? W : '#AEB2B8', 0, { opacity: 0.55 }))}{R(28.5, 411.5, 333, 111, 'none', 7.5, { stroke: '#8B8F96', strokeWidth: 1 })}
    {T(178, 493, 'SOLID STATE', 13, K, { ...F, w: 700, ls: 0.5 })}{T(178, 510, '2 band portable', 12, '#3C3F45', F)}
    {cap(t, 354, 500, 20, I('external', 354, 500, 20, NUM))}
    {T(195, 801, 'Music from Spotify', 14, t.ink, { a: 'middle' })}
  </>
))

const Labels = memo(({ t, song, on }: { t: Theme; song: Song; on: boolean }) => {
  useFontsReady()
  // A long name is set smaller once, then ends in ….
  const big = widthOf(song.name, 'radio', 25, 600, -0.2) <= 270
  const year = song.year ? String(song.year) : ''
  return (
    <>
      <Name x={42} y={big ? 166 : 164} text={song.name} size={big ? 25 : 18} width={270} fill={W} o={{ ...F, ls: -0.2 }} />
      <Name x={42} y={190} text={song.artists} size={15} width={year ? 270 - widthOf(year, 'radio', 16, 600) - 12 : 270} fill={NUM} o={{ w: 400 }} />
      {year ? T(312, 190, year, 16, on ? '#FFE2A0' : '#8C8470', { ...F, a: 'end' }) : null}
      {P('M30 129a7 7 0 0 1 7-7h280a7 7 0 0 1 7 7v12Q190 132 30 158z', 'url(#ra-gls)')}
      {R(28, 235, 164, 166, t.keyLip, 5, { opacity: 0.45 })}{R(28, 232, 164, 164, CHROME, 5)}{R(31, 235, 158, 158, W, 2)}
      <Cover href={song.cover} x={33} y={237} size={154} />
    </>
  )
})

/** The tuning meter and lamp. The needle keeps its own time, so nothing here redraws while a song plays. */
const Meter = memo(({ on }: { on: boolean }) => (
  <>
    {R(40, 423, 122, 88, K, 6)}{R(43, 426, 116, 82, on ? '#FFF3D2' : '#CFC8B4', 4)}
    {times(11, (i) => L(`M${pt(MX, MY, 57, -2.42 + i * 0.17)}L${pt(MX, MY, i % 2 ? 62 : 66, -2.42 + i * 0.17)}`, i > 7 ? '#C8301F' : K, 1.7))}
    {T(56, 500, 'TUNE', 11, K, F)}
    <g className="arm" style={{ transform: `rotate(${on ? 16 : -44}deg)`, transformOrigin: `${MX}px ${MY}px` }}>
      <g className={on ? 'ndl' : 'ndl still'} style={{ transformOrigin: `${MX}px ${MY}px` }}>{L(`M${MX} ${MY - 4}V${MY - 60}`, '#C8301F', 1.8)}</g>
    </g>
    {P(`M${MX - 15} 508a15 11 0 0 1 30 0z`, K)}{P('M43 430a4 4 0 0 1 4-4h108a4 4 0 0 1 4 4v14Q100 438 43 462z', W, { opacity: 0.35 })}
    {C(274, 456, 6.5, K)}{C(274, 456, 4.5, on ? RED : '#6A2A22')}{T(288, 460.5, 'ON', 12, K, F)}
  </>
))

const Dial = memo(({ t, band }: { t: Theme; band: Band }) => {
  const am = band === 'AM'
  const scale = am ? '#FFC56B' : NUM
  return (
    <>
      {T(178, 440, 'FM', 12, K, F)}{T(238, 440, 'AM', 12, K, { ...F, a: 'end' })}{R(176, 447, 64, 18, K, 4)}
      <g className="slip" style={{ transform: `translate(${am ? 29 : 0}px)` }}>{R(178, 449, 31, 14, CHROME, 3)}{times(4, (i) => R(186 + i * 4.5, 452, 1.2, 8, '#5E6269'))}</g>
      {R(18, 551, 354, 72, t.keyLip, 9, { opacity: 0.45 })}{R(18, 548, 354, 72, CHROME, 9)}{R(21, 551, 348, 66, K, 7)}
      {each(DIAL[band], (number, i) => T(24 + 57 * (i + 0.5), 567, number, 12, scale, { ...F, a: 'middle' }))}
      {times(49, (i) => R(23.5 + (342 * i) / 48, i % 8 === 4 ? 570 : 573, 1, i % 8 === 4 ? 8 : 5, scale, 0, { opacity: 0.7 }))}
      {R(24, 578, 342, 2, NUM, 1, { opacity: 0.55 })}{T(195, 607, am ? 'AM kHz' : 'FM MHz', 12, scale, { ...F, a: 'middle' })}
      {P('M21 558a7 7 0 0 1 7-7h334a7 7 0 0 1 7 7v4H21z', W, { opacity: 0.08 })}
    </>
  )
})

/** The only parts that follow the song: the pointer, the times and the upper thumbwheel. */
function Progress({ t, length }: { t: Theme; length: number }) {
  const s = useSeconds()
  const w = 342 * (length ? Math.min(1, s / length) : 0)
  return (
    <>
      {thumb(t, 119, s * 1.3)}
      {R(24, 577, w, 4, RED, 2)}{T(33, 607, clock(s * 1000), 14, NUM)}{T(357, 607, clock(length * 1000), 14, NUM, { a: 'end' })}
      <g transform={`translate(${(24 + w).toFixed(1)} 578)`}>{R(-1.5, -25, 3, 25, RED, 1)}{C(0, 0, 9, CHROME, { stroke: K, strokeWidth: 1 })}{C(0, 0, 4, RED)}</g>
    </>
  )
}

const Buttons = memo(({ t, on, shuffle, repeat }: { t: Theme; on: boolean; shuffle: boolean; repeat: boolean }) => {
  const push = (x: number, icon: IconName) => G(
    R(x - 32, 678, 64, 62, t.keyLip, 11, { opacity: 0.55 }), R(x - 32, 674, 64, 62, CHROME, 11), R(x - 29, 677, 58, 56, 'url(#ra-blk)', 8.5),
    R(x - 25, 679, 50, 1.5, W, 0.7, { opacity: 0.35 }), I(icon, x, 706, 28, NUM))
  return (
    <>
      {push(113, 'previous')}{push(277, 'next')}
      {cap(t, 46, 706, 22, I('shuffle', 46, 706, 22, shuffle ? t.ink : NUM), shuffle)}{cap(t, 344, 706, 22, I('repeat', 344, 706, 22, repeat ? t.ink : NUM), repeat)}
      {C(195, 711, 45, t.keyLip, { opacity: 0.55 })}{C(195, 706, 45, K)}
      {times(60, (i) => L(`M${pt(195, 706, 40.5, (i * Math.PI) / 30)}L${pt(195, 706, 44.5, (i * Math.PI) / 30)}`, '#7B7F86', 1.2))}
      {C(195, 706, 39, CHROME)}{C(195, 706, 36, 'url(#ra-blk)')}{I(on ? 'pause' : 'play', on ? 195 : 196, 706, 40, W)}
    </>
  )
})

export function Radio({ t, song, on, shuffle, repeat, device, deviceIcon, band }: ArtProps) {
  return (
    <>
      <Body t={t} device={device} icon={deviceIcon} />
      <Labels t={t} song={song} on={on} />
      <Meter on={on} />
      <Dial t={t} band={band} />
      <Progress t={t} length={song.seconds} />
      <Buttons t={t} on={on} shuffle={shuffle} repeat={repeat} />
    </>
  )
}
