import { memo } from 'react'
import { clock } from '../format'
import { useSeconds } from '../lib/position'
import { mix, type Theme } from '../lib/themes'
import { ACROSS, backdrop, band, C, Cover, dots, each, G, Gx, I, L, lin, Name, onStage, P, pt, R, Spin, T, times, W, type IconName } from './draw'
import { LcdTitle } from './Lcd'
import type { ArtProps, Song } from './types'

// Ported from ERA.cassette in design/source/engine.js.
const LCD = '#A7B892'
const SEG = '#1B2618'
const X = 45, Y = 229, LEFT = X + 88, RIGHT = X + 212, REEL = Y + 82

const Shell = memo(({ t }: { t: Theme }) => {
  const small = (x: number, w: number) => G(R(x, 56, w, 38, t.keyLip, 7), R(x, 53, w, 37, 'url(#cs-key)', 7))
  return (
    <>
      <defs>
        {lin('cs-body', [[0, t.light], [0.12, t.shell], [1, mix(t.shell, t.deep, 0.45)]], onStage())}
        {lin('cs-key', [[0, W], [0.18, '#ECEBE6'], [1, '#C9C7C0']])}
        {lin('cs-kf', [[0, '#A9A79F'], [1, '#7F7D76']])}
        {lin('cs-hot', [[0, mix(t.acc, W, 0.55)], [0.2, t.acc], [1, mix(t.acc, t.ink, 0.12)]])}
        {lin('cs-win', [[0, W, 0.34], [1, W, 0.04]], ACROSS)}
        {lin('cs-lcd', [[0, '#97A982'], [0.2, LCD], [1, '#B7C6A2']])}
        <clipPath id="cs-w"><rect x={X + 58} y={REEL - 24} width="184" height="48" rx="24" /></clipPath>
      </defs>
      {backdrop('url(#cs-body)')}
      {band(98, 2, t.deep)}{band(100, 2, t.light)}
      {times(5, (i) => G(band(780 + i * 7, 3, t.deep), band(783 + i * 7, 1.5, t.light)))}
      {each([[14, 112], [376, 112], [14, 822], [376, 822]], ([x, y]) => G(C(x, y, 5, '#B9B7B0'), C(x, y, 4, '#DEDCD6'), L(`M${x - 2.5} ${y - 2.5}l5 5`, '#77756E', 1.4)))}
      {small(22, 40)}{I('down', 42, 72, 24, '#26241F')}
      {small(328, 40)}{dots(t, 348, 71)}
      {R(24, 112, 342, 90, '#17171A', 10)}{R(24, 112, 342, 2, '#4A4A50', 1)}
      {R(34, 121, 322, 72, 'url(#cs-lcd)', 4)}{R(34, 121, 322, 4, '#6E7D5D', 2, { opacity: 0.5 })}
      {R(24, 212, 342, 186, t.ink, 14)}{R(24, 212, 342, 186, 'none', 14, { stroke: t.light, strokeWidth: 1.5 })}{R(34, 222, 322, 166, '#0F0E10', 8)}
      {R(X, Y, 300, 152, t.acc, 9)}{R(X, Y, 300, 3, W, 2, { opacity: 0.5 })}
      {each([[10, 10], [290, 10], [10, 142], [290, 142]], ([a, b]) => C(X + a, Y + b, 3.5, t.ink, { opacity: 0.5 }))}
      {R(X + 20, Y + 12, 260, 98, '#FFFDF6', 6)}{R(X + 20, Y + 90, 260, 8, t.acc2)}{R(X + 20, Y + 98, 260, 4, t.shell)}
      {T(X + 32, Y + 35, 'A', 20, t.ink, { w: 700 })}
      {R(X + 52, Y + 42, 216, 1, t.ink, 0, { opacity: 0.3 })}
      {R(X + 58, REEL - 24, 184, 48, '#1A1719', 24)}
      {P(`M${X + 68} ${Y + 152}l10 -34h144l10 34z`, mix(t.acc, t.ink, 0.18))}
      {each([100, 130, 170, 200], (a, i) => C(X + a, Y + 137, i % 3 ? 3 : 4.5, '#0F0E10'))}
      {R(24, 408, 138, 138, t.keyLip, 6)}{R(26, 410, 134, 134, t.light, 4)}
      {R(172, 408, 194, 64, '#17171A', 8)}{T(184, 426, 'LEVEL', 11, '#E8E6DF', { ls: 1 })}{T(184, 444, 'L', 11, '#E8E6DF')}{T(184, 461, 'R', 11, '#E8E6DF')}
      {times(4, (r) => times(15, (c) => C(180 + c * 10.2, 488 + r * 10.2, 3, t.ink, { opacity: 0.78 })))}
      {R(334, 480, 32, 40, t.shell)}{R(334, 480, 40, 40, t.keyLip, 7)}{R(334, 478, 40, 39, 'url(#cs-key)', 7)}{I('external', 354, 498, 20, '#26241F')}
      {T(180, 541, 'AUTO REVERSE', 12, t.ink, { w: 700, ls: 1.5 })}
      {times(35, (i) => R(24 + (i * 342) / 34 - 0.6, 556, 1.2, i % 5 ? 6 : 10, t.ink))}
      {R(24, 571, 342, 14, '#17171A', 4)}{R(24, 584, 342, 1.5, t.light)}
      {R(116, 784, 158, 24, mix(t.shell, t.deep, 0.45), 12)}{T(195, 801, 'Music from Spotify', 14, t.ink, { a: 'middle' })}
    </>
  )
})

const DeviceLabel = memo(({ t, name, icon, on }: { t: Theme; name: string; icon: IconName; on: boolean }) => (
  <>
    {R(106, 54, 178, 40, t.ink, 7)}{C(122, 74, 4, on ? '#FF4B3A' : '#7A2A22')}{I(icon, 142, 74, 18, t.light)}
    <Name x={156} y={79} text={name.toUpperCase()} size={13} least={11} width={name.length > 9 ? 120 : 88} fill={t.light} o={{ w: 700, ls: name.length > 12 ? 0.3 : 1.2 }} />
    {name.length > 9 ? null : T(272, 78.5, 'OUT', 11, t.light, { a: 'end', ls: 0.8 })}
  </>
))

const Labels = memo(({ t, song, steady }: { t: Theme; song: Song; steady: boolean }) => (
  <>
    <LcdTitle title={song.name} x={44} y={160} size={24.5} cells={15} colour={SEG} steady={steady} />
    <Name x={44} y={183} text={song.artists.toUpperCase()} size={18} width={186} fill={SEG} o={{ font: 'pixel', w: 400, ls: 0.5 }} />
    {T(346, 183, String(song.year ?? ''), 18, SEG, { font: 'pixel', w: 400, a: 'end' })}
    <Name x={X + 54} y={Y + 35} text={song.name} size={25} least={20} width={214} fill={t.ink} o={{ font: 'hand', w: 700 }} />
    <Cover href={song.cover} x={30} y={414} size={126} />
  </>
))

/** Tape moves from the left reel to the right one as the song plays. */
function Tape({ length }: { length: number }) {
  const s = useSeconds()
  const f = length ? Math.min(1, s / length) : 0
  return Gx({ clipPath: 'url(#cs-w)' }, C(LEFT, REEL, 46 - 22 * f, '#4B3A33'), C(LEFT, REEL, 42 - 22 * f, '#574339'), C(RIGHT, REEL, 24 + 22 * f, '#4B3A33'), C(RIGHT, REEL, 20 + 22 * f, '#574339'))
}

const Moving = memo(({ on }: { on: boolean }) => (
  <>
    {each([LEFT, RIGHT], (cx) => (
      <Spin x={cx} y={REEL} seconds={3.2} on={on}>
        {C(cx, REEL, 17, '#F7F5EF')}{C(cx, REEL, 11, '#1A1719')}
        {times(6, (i) => L(`M${pt(cx, REEL, 11, (i * Math.PI) / 3)}L${pt(cx, REEL, 5.5, (i * Math.PI) / 3)}`, '#F7F5EF', 3.4))}
      </Spin>
    ))}
    {P('M60 222h70l-70 166H34V230a8 8 0 0 1 8-8z', 'url(#cs-win)')}{P('M150 222h22l-70 166H80z', 'url(#cs-win)')}
    {on ? P('M238 171v12l10-6z', SEG) : P('M238 171h3.5v12H238zM244.5 171h3.5v12h-3.5z', SEG)}
    {T(254, 183, on ? 'PLAY' : 'PAUSE', 18, SEG, { font: 'pixel', w: 400 })}
    {/* Each row shares one level, and every light below it is on, so the row always fills from the left. */}
    {each([9, 7], (level, r) => times(12, (i) => {
      const [x, y] = [198 + i * 13.2, 435 + r * 17]
      return G(R(x, y, 10.5, 9, '#35353A', 1.5), on ? R(x, y, 10.5, 9, i > 9 ? '#FF4B3A' : i > 7 ? '#FFC23A' : '#7BE06A', 1.5, {
        className: 'lit', opacity: i < level ? 1 : 0, style: i > 3 ? { animationName: `lv${i}`, animationDelay: `-${(r * 0.13).toFixed(2)}s` } : undefined,
      }) : null)
    }))}
  </>
))

function Progress({ t, length }: { t: Theme; length: number }) {
  const s = useSeconds()
  return (
    <>
      <g transform={`translate(${(24 + 342 * (length ? Math.min(1, s / length) : 0)).toFixed(1)} 578)`}>
        {R(-8, -14, 16, 30, t.keyLip, 3)}{R(-8, -15, 16, 28, 'url(#cs-key)', 3)}{R(-1.5, -15, 3, 28, '#E23B2E')}
      </g>
      {T(24, 608, clock(s * 1000), 14, t.ink)}{T(366, 608, clock(length * 1000), 14, t.ink, { a: 'end' })}
    </>
  )
}

const Keys = memo(({ t, on, shuffle, repeat }: { t: Theme; on: boolean; shuffle: boolean; repeat: boolean }) => {
  const key = (x: number, w: number, icon: IconName, size: number, down: boolean, hot: boolean, led?: boolean) => {
    const y = down ? 646 : 638
    const h = down ? 92 : 100
    return G(
      R(x, y, w, h, 'url(#cs-kf)', 5), R(x, y, w, h - (down ? 8 : 16), hot ? 'url(#cs-hot)' : 'url(#cs-key)', 5), R(x + 3, y + 2, w - 6, 1.5, W, 0.7, { opacity: 0.9 }),
      down ? R(x, y, w, 5, '#000000', 4, { opacity: 0.18 }) : null,
      led === undefined ? null : R(x + w / 2 - 6, y + 9, 12, 4, led ? '#FF4B3A' : '#8E8B84', 2),
      I(icon, x + w / 2, down ? 690 : 686, size, '#26241F'),
      hot || led !== undefined ? null : times(3, (i) => R(x + w / 2 - 13, y + 62 + i * 4, 26, 1.5, '#8E8B84')),
    )
  }
  return Gx({ transform: 'translate(0 20)' },
    R(18, 632, 354, 114, '#17171A', 12), R(18, 744, 354, 2, t.light, 1),
    key(22, 47, 'shuffle', 24, shuffle, false, shuffle), key(71, 82, 'previous', 30, false, false), key(155, 80, on ? 'pause' : 'play', 40, on, true), key(237, 82, 'next', 30, false, false), key(321, 47, 'repeat', 24, repeat, false, repeat))
})

export function Cassette({ t, song, on, shuffle, repeat, deviceName, deviceIcon, steady }: ArtProps) {
  return (
    <>
      <Shell t={t} />
      <DeviceLabel t={t} name={deviceName} icon={deviceIcon} on={on} />
      <Tape length={song.seconds} />
      <Moving on={on} />
      <Labels t={t} song={song} steady={steady} />
      <Progress t={t} length={song.seconds} />
      <Keys t={t} on={on} shuffle={shuffle} repeat={repeat} />
    </>
  )
}
