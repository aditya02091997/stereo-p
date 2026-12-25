import { memo } from 'react'
import { clock } from '../format'
import { useSeconds } from '../lib/position'
import { useFontsReady, wrap } from '../lib/text'
import { mix, type Theme } from '../lib/themes'
import { ACROSS, backdrop, band, C, Cover, dots, each, FAR, G, Gx, I, L, lin, Name, pt, R, rad, Spin, T, times, W, wedge, type IconName } from './draw'
import type { ArtProps, Song } from './types'

// Ported from ERA.turntable in design/source/engine.js.
const CX = 180, CY = 398, DISC = 150
const AX = 344, AY = 276

const Deck = memo(({ t, device, icon }: { t: Theme; device: string; icon: IconName }) => {
  const mid = mix(t.shell, t.deep, 0.3)
  const knob = (x: number, y: number, r: number) => G(C(x, y + 3, r, t.keyLip), C(x, y, r, 'url(#tt-edge)'), C(x, y, r - 3, 'url(#tt-alu)'))
  return (
    <>
      <defs>
        {lin('tt-alu', [[0, W], [0.35, '#D9D8D4'], [0.6, '#F2F1EE'], [1, '#A3A19B']], { x1: 0, y1: 0, x2: 1, y2: 1 })}
        {lin('tt-edge', [[0, '#F4F3EF'], [1, '#8B8983']])}
        {rad('tt-vin', [[0, '#2C282B'], [1, '#121013']])}
        {lin('tt-arm', [[0, '#8F8D87'], [0.45, W], [1, '#A19F99']], ACROSS)}
      </defs>
      {backdrop(t.shell)}
      {times(13, (i) => {
        const y = 106 + i * 56
        const end = y + 5
        return L(`M-${FAR} ${y}H-10C80 ${y - 14 + (i % 3) * 9} 150 ${y + 18 - (i % 4) * 7} 240 ${y + 2}S360 ${y - 12 + (i % 5) * 6} 400 ${end}H${FAR}`, mid, i % 2 ? 3 : 7)
      })}
      {each([t.acc, t.light, t.acc2], (colour, i) => band(620 + i * 14, 14, colour))}{band(662, FAR, mid)}
      {knob(42, 74, 21)}{I('down', 42, 75, 24, '#2A2622')}
      {knob(348, 74, 21)}{dots(t, 348, 74)}
      {R(104, 54, 182, 40, t.ink, 20)}{I(icon, 126, 74, 20, t.light)}
      <Name x={140} y={79} text={device} size={14} least={12} width={136} fill={t.light} />
      {C(CX, CY + 7, DISC + 9, t.keyLip, { opacity: 0.55 })}{C(CX, CY, DISC + 9, 'url(#tt-edge)')}{C(CX, CY, DISC + 3, '#5B5853')}
      {times(72, (i) => C(...pt(CX, CY, DISC + 6, (i * Math.PI) / 36), 1.3, '#3A3733'))}
    </>
  )
})

const Record = memo(({ t, name, on }: { t: Theme; name: string; on: boolean }) => (
  <>
    <Spin x={CX} y={CY} seconds={1.8} on={on}>
      {C(CX, CY, DISC, 'url(#tt-vin)')}
      {each([145, 138, 131, 125, 118, 111, 103, 96, 89, 82, 75, 68], (q) => C(CX, CY, q, 'none', { stroke: W, strokeOpacity: q % 2 ? 0.1 : 0.17, strokeWidth: 1 }))}
      {C(CX, CY, 107, 'none', { stroke: '#0B090B', strokeWidth: 3 })}
      {C(CX, CY, 54, t.acc)}{wedge(CX, CY, 0, 54, 0, Math.PI, t.acc2, 1)}
      {C(CX, CY, 54, 'none', { stroke: t.light, strokeWidth: 2 })}{C(CX, CY, 48, 'none', { stroke: t.ink, strokeWidth: 1 })}
      {T(CX, CY - 24, '33⅓ stereo', 11, t.ink, { a: 'middle', w: 700 })}
      <Name x={CX} y={CY + 22} text={name} size={14} least={11} width={88} fill={t.ink} o={{ a: 'middle', font: 'serif', w: 400 }} />
      {T(CX, CY + 37, 'Side A', 11, t.ink, { a: 'middle' })}
    </Spin>
    {each([[-0.62, -0.38], [2.52, 2.76]], ([a, b]) => G(wedge(CX, CY, 57, 148, a, b, W, 0.13), wedge(CX, CY, 57, 148, a + 0.07, b - 0.07, W, 0.1)))}
    {C(CX, CY, 5, 'url(#tt-edge)')}{C(CX, CY, 2, '#2A2622')}
  </>
))

const Sleeve = memo(({ t, song, roll }: { t: Theme; song: Song; roll: boolean }) => {
  useFontsReady()
  // Three lines at full size would push the year onto the record, so longer titles are set smaller.
  let size = 29
  let lines = wrap(song.name, 'serif', size, 400, 204, 3)
  if (lines.length > 2) lines = wrap(song.name, 'serif', (size = 24), 400, 204, 3)
  const step = size === 29 ? 32 : 26
  const first = size === 29 ? 134 : 128
  const under = size === 29 ? 136 + lines.length * 33 : first + lines.length * step + 3
  return (
    <>
      {R(26, 108, 132, 132, t.keyLip, 2, { opacity: 0.5 })}{R(22, 104, 132, 132, W, 2)}
      <Cover href={song.cover} x={25} y={107} size={126} />
      {lines.map((line, i) => <Name key={i} x={170} y={first + i * step} text={line} size={size} width={204} fill={t.ink} o={{ font: 'serif', w: 400 }} roll={roll} />)}
      <Name x={171} y={under - 6} text={song.artists} size={15} width={196} fill={t.ink} />
      {T(171, under + (size === 29 ? 14 : 12), String(song.year ?? ''), 15, t.quiet)}
    </>
  )
})

/** The arm sweeps inwards as the song plays, and rests when nothing has started. */
function Tonearm({ t, on, length }: { t: Theme; on: boolean; length: number }) {
  const s = useSeconds()
  const angle = on || s > 0 ? 7 + 15 * (length ? Math.min(1, s / length) : 0) : 0
  return (
    <>
      {C(AX, AY + 5, 34, t.keyLip, { opacity: 0.5 })}{C(AX, AY, 34, 'url(#tt-edge)')}{C(AX, AY, 29, 'url(#tt-alu)')}{C(AX, AY, 19, t.ink)}
      <g className="arm" style={{ transform: `rotate(${angle.toFixed(2)}deg)`, transformOrigin: `${AX}px ${AY}px` }}>
        {L(`M${AX} ${AY}V${AY + 128}l-16 34`, '#5A5751', 9)}{L(`M${AX} ${AY}V${AY + 128}l-16 34`, '#D8D7D2', 6)}{L(`M${AX - 1} ${AY}V${AY + 127}l-15 32`, W, 2)}
        {R(AX - 12, AY - 46, 24, 30, '#8B8983', 4)}{R(AX - 12, AY - 46, 24, 30, 'url(#tt-arm)', 4)}
        {Gx({ transform: `translate(${AX - 16} ${AY + 162}) rotate(25)` }, R(-9, -4, 18, 34, t.ink, 3), R(-9, 6, 18, 4, t.acc), R(9, 18, 8, 3, '#D8D7D2', 1))}
        {C(AX, AY, 9, 'url(#tt-alu)')}
      </g>
    </>
  )
}

function Progress({ t, length }: { t: Theme; length: number }) {
  const s = useSeconds()
  const f = length ? Math.min(1, s / length) : 0
  return (
    <>
      {R(24, 574, 342, 9, t.ink, 4.5)}{R(24, 574, 342 * f, 9, t.key, 4.5)}
      <g transform={`translate(${(24 + 342 * f).toFixed(1)} 578)`}>
        {R(-15, -9, 30, 23, t.keyLip, 4)}{R(-15, -12, 30, 23, 'url(#tt-alu)', 4)}{R(-1.5, -12, 3, 23, t.ink)}{each([-10, -6, 5, 9], (x) => R(x, -9, 1.2, 17, '#8B8983'))}
      </g>
      {T(24, 606, clock(s * 1000), 14, t.ink)}{T(366, 606, clock(length * 1000), 14, t.ink, { a: 'end' })}
    </>
  )
}

const Controls = memo(({ t, on, shuffle, repeat }: { t: Theme; on: boolean; shuffle: boolean; repeat: boolean }) => {
  const rocker = (x: number, icon: IconName) => G(
    R(x - 33, 655, 66, 66, t.keyLip, 13), R(x - 33, 651, 66, 66, 'url(#tt-edge)', 13), R(x - 29, 655, 58, 58, 'url(#tt-alu)', 10),
    times(4, (i) => G(R(x - 20, 662 + i * 3.5, 40, 1, '#8B8983', 0, { opacity: 0.7 }), R(x - 20, 696 + i * 3.5, 40, 1, '#8B8983', 0, { opacity: 0.7 }))),
    I(icon, x, 686, 28, '#2A2622'))
  const push = (x: number, icon: IconName, active: boolean) => G(C(x, 689, 22, t.keyLip), C(x, 686, 22, 'url(#tt-edge)'), C(x, 686, 18.5, active ? t.ink : 'url(#tt-alu)'), I(icon, x, 686, 22, active ? t.light : '#2A2622'))
  return (
    <>
      {C(354, 503, 20, t.keyLip)}{C(354, 500, 20, 'url(#tt-edge)')}{C(354, 500, 17, 'url(#tt-alu)')}{I('external', 354, 500, 20, '#2A2622')}
      <g transform="translate(0 20)">
        {rocker(113, 'previous')}{rocker(277, 'next')}{push(46, 'shuffle', shuffle)}{push(344, 'repeat', repeat)}
        {C(195, 692, 44, t.keyLip)}{C(195, 686, 44, '#8B8983')}
        {times(48, (i) => L(`M${pt(195, 686, 39, (i * Math.PI) / 24)}L${pt(195, 686, 43.5, (i * Math.PI) / 24)}`, '#EDECE8', 1.7))}
        {C(195, 686, 37, 'url(#tt-alu)')}{each([0.5, 1.3, 3.64, 4.44], (a) => wedge(195, 686, 0, 37, a, a + 0.45, W, 0.4))}
        {C(195, 686, 30, 'none', { stroke: '#A3A19B', strokeWidth: 1 })}{I(on ? 'pause' : 'play', 195, 686, 40, '#2A2622')}
      </g>
      {T(195, 808, 'Music from Spotify', 14, t.ink, { a: 'middle' })}{C(28, 803.5, 5, on ? '#FF5A3C' : '#8A5A50')}{T(39, 808, 'Power', 13, t.ink)}
    </>
  )
})

export function Turntable({ t, song, on, shuffle, repeat, device, deviceIcon, steady }: ArtProps) {
  return (
    <>
      <Deck t={t} device={device} icon={deviceIcon} />
      <Record t={t} name={song.name} on={on} />
      <Sleeve t={t} song={song} roll={on && !steady} />
      <Tonearm t={t} on={on} length={song.seconds} />
      <Progress t={t} length={song.seconds} />
      <Controls t={t} on={on} shuffle={shuffle} repeat={repeat} />
    </>
  )
}
