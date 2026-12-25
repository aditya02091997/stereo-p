import { memo } from 'react'
import { clock } from '../format'
import { useSeconds } from '../lib/position'
import { mix, type Theme } from '../lib/themes'
import { backdrop, C, Cover, dots, E, each, FAR, G, I, L, lin, Name, onStage, P, pt, R, rad, Spin, T, times, W, wedge, type IconName } from './draw'
import type { ArtProps, Song } from './types'

// Ported from ERA.cd in design/source/engine.js.
const CX = 195, CY = 262, LID = 150
const GLOW = '#8FF0DA'
const DARK = '#0C2B2E'

const Body = memo(({ t, device, icon }: { t: Theme; device: string; icon: IconName }) => {
  const mid = mix(t.shell, t.deep, 0.55)
  const pill = (x: number, w: number) => G(
    R(x, 55, w, 42, t.keyLip, 21, { opacity: 0.45 }), R(x, 52, w, 42, 'url(#cd-sil)', 21), R(x + 2.5, 54.5, w - 5, 37, mix(t.light, W, 0.3), 18.5), R(x + 9, 56, w - 18, 13, 'url(#cd-gl)', 6.5))
  // The curves carry on straight past the drawing, to fill wider screens.
  const swoosh = (y: number) => `M-${FAR} ${y}H0C90 ${y - 40} 120 ${y + 90} 240 ${y + 86}S360 ${y + 130} 390 ${y + 110}H${FAR}`
  const foot = `M-${FAR} 772H0C130 742 260 802 390 766H${FAR}`
  return (
    <>
      <defs>
        {lin('cd-bg', [[0, mix(t.light, W, 0.35)], [0.35, t.shell], [1, mid]], onStage({ x1: 0, y1: 0, x2: 0.7, y2: 1 }))}
        {rad('cd-lid', [[0, W], [0.55, t.light], [1, t.shell]], { cx: 0.35, cy: 0.25, r: 0.9 })}
        {lin('cd-gel', [[0, mix(t.deep, W, 0.55)], [0.5, t.deep], [1, mix(t.deep, t.ink, 0.12)]])}
        {lin('cd-gelp', [[0, mix(t.key, W, 0.35)], [0.5, t.key], [1, t.keyLip]])}
        {lin('cd-gl', [[0, W, 0.85], [1, W, 0.08]])}
        {lin('cd-sil', [[0, W], [0.5, '#C9CCD2'], [1, '#8F939C']])}
        {lin('cd-bl', [[0, '#7FE6CF'], [1, '#A9F7E4']])}
      </defs>
      {backdrop('url(#cd-bg)')}
      {P(`${swoosh(470)}V${FAR}H-${FAR}z`, mix(t.shell, W, 0.28))}{L(swoosh(470), W, 3)}{L(swoosh(474), mid, 2)}
      {P(`${foot}V${FAR}H-${FAR}z`, t.deep)}{L(foot, t.light, 2.5)}
      {pill(21, 42)}{I('down', 42, 74, 24, t.ink)}
      {pill(327, 42)}{dots(t, 348, 74)}
      {pill(104, 182)}{I(icon, 126, 74, 20, t.ink)}
      <Name x={140} y={79} text={device} size={14} least={12} width={136} fill={t.ink} />
      {C(CX, CY + 7, LID + 4, t.keyLip, { opacity: 0.4 })}{C(CX, CY, LID + 4, 'url(#cd-sil)')}{C(CX, CY, LID, 'url(#cd-lid)')}
      {C(CX, CY, 126, 'none', { stroke: W, strokeWidth: 2 })}{C(CX, CY, 123, 'url(#cd-sil)')}{C(CX, CY, 119, t.ink)}
      {each(['SKIP', 'GUARD'], (q, i) => T(24, 128 + i * 15, q, 13, t.ink, { w: 700, ls: 0.6 }))}
      {each(['EXTRA', 'BASS'], (q, i) => T(366, 128 + i * 15, q, 13, t.ink, { w: 700, ls: 0.6, a: 'end' }))}
      {R(24, 412, 140, 134, t.keyLip, 5, { opacity: 0.5 })}{R(24, 408, 140, 134, '#F3F5F8', 5)}{R(24, 408, 12, 134, '#2B2D33', 4)}{each([420, 516], (y) => R(27, y, 6, 12, '#6B6F78', 2))}
      {R(172, 412, 194, 134, t.keyLip, 24, { opacity: 0.5 })}{R(172, 408, 194, 134, 'url(#cd-sil)', 24)}{R(177, 413, 184, 124, '#15181C', 20)}{R(185, 421, 143, 74, 'url(#cd-bl)', 9)}
      {times(3, (i) => R(337 + i * 6, 430, 2.5, 40, '#3A4048', 1))}
      {C(354, 503, 20, t.keyLip, { opacity: 0.5 })}{C(354, 500, 20, 'url(#cd-sil)')}{C(354, 500, 17, 'url(#cd-gel)')}{E(354, 492, 11, 5.5, 'url(#cd-gl)')}{I('external', 354, 500, 19, t.ink)}
      {T(195, 808, 'Music from Spotify', 14, t.ink, { a: 'middle' })}
    </>
  )
})

const Platter = memo(({ t, on }: { t: Theme; on: boolean }) => {
  const shades = [W, '#FFC9DC', t.acc, '#FFD9A8', '#FFF0A0', '#BFF0D8', t.acc2, '#BFD0FF', '#DCC8FF', W]
  return (
    <>
      <Spin x={CX} y={CY} seconds={1.1} on={on}>
        {C(CX, CY, 115, '#E9EBF0')}
        {each([[-1.25, 1.05, 0.95], [1.89, 1.05, 0.95], [0.2, 0.5, 0.6], [3.34, 0.5, 0.6]], ([base, span, opacity]) =>
          times(10, (i) => wedge(CX, CY, 42, 115, base + (i * span) / 10, base + ((i + 1.15) * span) / 10, shades[i], opacity)))}
        {C(CX, CY, 42, '#F6F7F9')}{C(CX, CY, 42, 'none', { stroke: '#B9BDC6', strokeWidth: 1.5 })}
        {T(CX, CY - 27, 'COMPACT AUDIO', 7.5, '#4A4E58', { a: 'middle', w: 700, ls: 0.4 })}
        {each([54, 68, 82, 96, 108], (q) => C(CX, CY, q, 'none', { stroke: W, strokeOpacity: 0.55, strokeWidth: 1 }))}
      </Spin>
      {C(CX, CY, 20, 'url(#cd-sil)')}{C(CX, CY, 15, t.ink)}{times(3, (i) => C(...pt(CX, CY, 10, i * 2.094), 3, '#D8DBE1'))}{C(CX, CY, 4, '#D8DBE1')}
      {P(`M${pt(CX, CY, 119, 3.5)}A119 119 0 0 1 ${pt(CX, CY, 119, 5.1)}Q${CX - 30} ${CY - 62} ${pt(CX, CY, 119, 3.5)}Z`, W, { opacity: 0.32 })}
      {each([8, 14, 20, 12, 24, 16, 22, 10, 6], (tall, i) => {
        const h = on ? tall : 3
        return R(192 + i * 11, 530 - h, 8, h, GLOW, 1, on ? { className: 'bar', style: { transformOrigin: '0 530px', animationDelay: `-${(i * 0.17).toFixed(2)}s` } } : {})
      })}
    </>
  )
})

const Labels = memo(({ song, track, roll }: { song: Song; track: string; roll: boolean }) => (
  <>
    <Cover href={song.cover} x={38} y={413} size={122} />
    {T(193, 437, track, 18, DARK, { font: 'pixel', w: 400 })}{R(193, 441, 127, 1, DARK, 0, { opacity: 0.45 })}
    <Name x={193} y={462} text={song.name} size={22} least={19} width={129} fill={DARK} o={{ font: 'pixel', w: 400 }} roll={roll} />
    <Name x={193} y={482} text={song.artists} size={16} width={129} fill={DARK} o={{ font: 'pixel', w: 400 }} />
    {T(295, 526, String(song.year ?? ''), 20, GLOW, { font: 'pixel', w: 400 })}
  </>
))

function Progress({ t, length }: { t: Theme; length: number }) {
  const s = useSeconds()
  const f = length ? Math.min(1, s / length) : 0
  return (
    <>
      {T(320, 437, clock(s * 1000), 18, DARK, { font: 'pixel', w: 400, a: 'end' })}
      {R(24, 568, 342, 20, '#15181C', 10)}{times(38, (i) => R(32 + i * 8.6, 573, 6.2, 10, i / 38 <= f ? GLOW : '#33383F', 1.5))}
      <g transform={`translate(${(24 + 342 * f).toFixed(1)} 578)`}>
        {R(-9, -15, 18, 32, t.keyLip, 9, { opacity: 0.6 })}{R(-9, -16, 18, 32, 'url(#cd-sil)', 9)}{R(-6, -13, 12, 26, 'url(#cd-gel)', 6)}
      </g>
      {T(24, 612, clock(s * 1000), 14, t.ink)}{T(366, 612, clock(length * 1000), 14, t.ink, { a: 'end' })}
    </>
  )
}

const Buttons = memo(({ t, on, shuffle, repeat }: { t: Theme; on: boolean; shuffle: boolean; repeat: boolean }) => {
  const gel = (x: number, rx: number, ry: number, icon: IconName, size: number, dark = false) => G(
    E(x, 691, rx, ry, t.keyLip, { opacity: 0.55 }), E(x, 686, rx, ry, 'url(#cd-sil)'), E(x, 686, rx - 4, ry - 4, dark ? 'url(#cd-gelp)' : 'url(#cd-gel)'),
    E(x, 686 - ry * 0.42, rx * 0.66, ry * 0.32, 'url(#cd-gl)', { opacity: dark ? 0.6 : 0.9 }), I(icon, x, 688, size, dark ? W : t.ink))
  return (
    <g transform="translate(0 20)">
      {gel(46, 22, 22, 'shuffle', 22, shuffle)}{gel(113, 38, 30, 'previous', 28)}{gel(195, 44, 44, on ? 'pause' : 'play', 42, true)}{gel(277, 38, 30, 'next', 28)}{gel(344, 22, 22, 'repeat', 22, repeat)}
    </g>
  )
})

export function Disc({ t, song, on, shuffle, repeat, device, deviceIcon, place, steady }: ArtProps) {
  return (
    <>
      <Body t={t} device={device} icon={deviceIcon} />
      <Platter t={t} on={on} />
      <Labels song={song} roll={on && !steady} track={place ? `TR ${String(place.at).padStart(2, '0')}` : 'TRACK'} />
      <Progress t={t} length={song.seconds} />
      <Buttons t={t} on={on} shuffle={shuffle} repeat={repeat} />
    </>
  )
}
