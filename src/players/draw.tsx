import { createElement, Fragment, useId, type CSSProperties, type ReactNode, type SVGProps } from 'react'
import type { Theme } from '../lib/themes'
import { FONTS, shorten, useFontsReady, widthOf, type Font } from '../lib/text'

// Small drawing helpers, named after the ones in the prototype's engine.js so the two are easy to compare.
type Extra = SVGProps<SVGElement> & Record<string, unknown>
export const W = '#FFFFFF'
const at = (n: number) => +n.toFixed(2)

export const R = (x: number, y: number, w: number, h: number, fill: string, r = 0, extra: Extra = {}) =>
  createElement('rect', { x: at(x), y: at(y), width: Math.max(0, at(w)), height: Math.max(0, at(h)), fill, ...(r ? { rx: r } : {}), ...extra })
export const C = (cx: number | string, cy: number | string, r: number, fill: string, extra: Extra = {}) => createElement('circle', { cx, cy, r, fill, ...extra })
export const E = (cx: number, cy: number, rx: number, ry: number, fill: string, extra: Extra = {}) => createElement('ellipse', { cx, cy, rx, ry, fill, ...extra })
export const P = (d: string, fill: string, extra: Extra = {}) => createElement('path', { d, fill, ...extra })
export const L = (d: string, stroke: string, width = 2, extra: Extra = {}) =>
  createElement('path', { d, fill: 'none', stroke, strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round', ...extra })
/** Groups parts without needing keys. */
export const G = (...parts: ReactNode[]) => createElement(Fragment, null, ...parts)
export const Gx = (extra: Extra, ...parts: ReactNode[]) => createElement('g', extra, ...parts)
export const each = <T,>(items: readonly T[], draw: (item: T, index: number) => ReactNode) => G(...items.map(draw))
export const times = (count: number, draw: (index: number) => ReactNode) => G(...Array.from({ length: count }, (_, i) => draw(i)))

type TextOptions = { font?: Font; w?: number; a?: 'start' | 'middle' | 'end'; ls?: number }
export const T = (x: number, y: number, text: string, size: number, fill: string, o: TextOptions = {}) =>
  createElement('text', { x, y, fontFamily: FONTS[o.font ?? 'body'], fontSize: size, fontWeight: o.w ?? 600, fill, textAnchor: o.a, letterSpacing: o.ls }, text)

const GAP = 36 // space before a rolling name comes round again
const PACE = 32 // how fast it rolls, in drawing units a second
/** Text for names that can be any length: it shrinks a little, then rolls sideways, or ends in … when it must stay still. */
export function Name({ x, y, text, size, least = size, width, fill, o = {}, roll = false }: {
  x: number; y: number; text: string; size: number; least?: number; width: number; fill: string; o?: TextOptions; roll?: boolean
}) {
  const clip = useId()
  useFontsReady()
  const font = o.font ?? 'body'
  const weight = o.w ?? 600
  const full = widthOf(text, font, size, weight, o.ls)
  const fitted = Math.max(least, Math.min(size, Math.floor(((size * width) / full) * 2) / 2))
  const long = widthOf(text, font, fitted, weight, o.ls)
  if (!roll || long <= width) return T(x, y, shorten(text, font, fitted, weight, width, o.ls), fitted, fill, o)

  // Two copies follow each other, so the end of one round is the start of the next.
  const left = o.a === 'middle' ? x - width / 2 : o.a === 'end' ? x - width : x
  const round = long + GAP
  const style = { '--round': `${-round}px`, animationDuration: `${(round / PACE / 0.8).toFixed(1)}s` } as CSSProperties // it rests for the first fifth
  const start: TextOptions = { ...o, a: 'start' }
  return (
    <>
      <clipPath id={clip}><rect x={left - 1} y={y - fitted * 1.2} width={width + 2} height={fitted * 1.7} /></clipPath>
      <g clipPath={`url(#${clip})`}><g className="roll" key={text} style={style}>{T(left, y, text, fitted, fill, start)}{T(left + round, y, text, fitted, fill, start)}</g></g>
    </>
  )
}

type Stop = [offset: number, colour: string, opacity?: number]
const stopsOf = (stops: Stop[]) => stops.map(([offset, stopColor, stopOpacity]) => createElement('stop', { key: offset, offset, stopColor, stopOpacity }))
const DOWN = { x1: 0, y1: 0, x2: 0, y2: 1 }
export const ACROSS = { x1: 0, y1: 0, x2: 1, y2: 0 }
export const lin = (id: string, stops: Stop[], extra: Extra = DOWN) => createElement('linearGradient', { id, ...extra }, stopsOf(stops))
export const rad = (id: string, stops: Stop[], extra: Extra = {}) => createElement('radialGradient', { id, ...extra }, stopsOf(stops))
/** Measures a gradient on the 390 by 844 drawing even when its shape reaches past the edges. */
export const onStage = (extra: Extra = DOWN): Extra => ({ ...extra, gradientUnits: 'userSpaceOnUse', gradientTransform: 'scale(390 844)' })

/** Backgrounds reach this far past the drawing, to fill any screen shape. */
export const FAR = 2000
export const backdrop = (fill: string) => R(-FAR, -FAR, 390 + FAR * 2, 844 + FAR * 2, fill)
export const band = (y: number, h: number, fill: string) => R(-FAR, y, 390 + FAR * 2, h, fill)

export const pt = (cx: number, cy: number, r: number, a: number): [string, string] => [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)]
export const wedge = (cx: number, cy: number, inner: number, outer: number, a: number, b: number, fill: string, opacity: number) =>
  P(`M${pt(cx, cy, outer, a)}A${outer} ${outer} 0 0 1 ${pt(cx, cy, outer, b)}L${pt(cx, cy, inner, b)}A${inner} ${inner} 0 0 0 ${pt(cx, cy, inner, a)}Z`, fill, { opacity })
export const Spin = ({ x, y, seconds, on, children }: { x: number; y: number; seconds: number; on: boolean; children: ReactNode }) => (
  <g className={on ? 'spin' : 'spin still'} style={{ transformOrigin: `${x}px ${y}px`, animationDuration: `${seconds}s` }}>{children}</g>
)
export const dots = (t: Theme, cx: number, cy: number) =>
  each([[t.shell, -6, -4], [t.acc, 6, -4], [t.acc2, 0, 6]] as [string, number, number][], ([fill, x, y]) => C(cx + x, cy + y, 6, fill, { stroke: t.ink, strokeWidth: 1.5 }))

type Draw = (colour: string) => ReactNode
export const ICONS = {
  play: (c) => P('M7 4.5v15l12.5-7.5z', c),
  pause: (c) => P('M6.5 5h4v14h-4zM13.5 5h4v14h-4z', c),
  next: (c) => P('M5 5.5v13l9.5-6.5zM16 5.5h3v13h-3z', c),
  previous: (c) => P('M19 5.5v13L9.5 12zM5 5.5h3v13H5z', c),
  shuffle: (c) => L('M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.7 0 2.9-1.2 3.9-2.7M13.6 9.7C14.6 8.2 15.8 7 17.5 7H21M18.5 4.5 21 7l-2.5 2.5M18.5 14.5 21 17l-2.5 2.5', c, 1.9),
  repeat: (c) => L('M4 11V9.5A2.5 2.5 0 0 1 6.5 7H20M17 4l3 3-3 3M20 13v1.5a2.5 2.5 0 0 1-2.5 2.5H4M7 20l-3-3 3-3', c, 1.9),
  external: (c) => L('M13 5h6v6M19 5l-9 9M10 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-4', c, 1.9),
  laptop: (c) => L('M5 5h14v10H5zM2.5 19h19', c, 1.9),
  speaker: (c) => L('M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM12 11.5a3 3 0 1 0 .01 0zM12 6.8v.1', c, 1.9),
  phone: (c) => L('M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2', c, 1.9),
  down: (c) => L('M6 9.5l6 6 6-6', c, 2.1),
  match: (c) => G(L('M9 17V5.5l9-2V15', c, 1.9), C(6.8, 17, 2.3, c), C(15.8, 15, 2.3, c), L('M3 9.5 4.5 8M21.5 9.5 20 8', c, 1.7)),
  home: (c) => G(L('M9 18V6l11-2v12', c, 2), C(6.5, 18, 2.5, c), C(17.5, 16, 2.5, c)),
  library: (c) => L('M4 5v14M9 5v14M14 5.5l5.5 13', c, 2.2),
  search: (c) => L('M10.5 4a6.5 6.5 0 1 0 .01 0zM15.5 15.5 20 20', c, 2.2),
  close: (c) => L('M6 6l12 12M18 6 6 18', c, 2.2),
  left: (c) => L('M15 5l-7 7 7 7', c, 2.2),
  check: (c) => L('M5 12.5l4.5 4.5L19 7.5', c, 2.6),
  share: (c) => L('M12 15V3.5M8 7l4-3.5L16 7M7.5 10.5H5.5v10h13v-10h-2', c, 1.9),
  add: (c) => L('M5 4h14v16H5zM12 8.5v7M8.5 12h7', c, 1.9),
  more: (c) => G(C(12, 5, 1.9, c), C(12, 12, 1.9, c), C(12, 19, 1.9, c)),
  heart: (c) => P('M12 20C5 15 3 11.5 3 8.5A4.5 4.5 0 0 1 12 6.5 4.5 4.5 0 0 1 21 8.5C21 11.5 19 15 12 20z', c),
  off: (c) => L('M4 9.5a12 12 0 0 1 16 0M7.5 13.5a7 7 0 0 1 9 0M12 18v.1M4 3l16 18', c, 2.1),
  radio: (c) => G(L('M3.5 8h17v12h-17zM6 8 17 3', c, 1.8), C(8.7, 14, 2.6, c), L('M14 11.5h4M14 14h4M14 16.5h4', c, 1.6)),
  turntable: (c) => G(L('M12 3a9 9 0 1 0 .01 0zM12 8.5a3.5 3.5 0 1 0 .01 0z', c, 1.8), C(12, 12, 1.2, c)),
  cassette: (c) => L('M3 5.5h18v13H3zM8 10a2 2 0 1 0 .01 0zM16 10a2 2 0 1 0 .01 0zM10 12h4', c, 1.8),
  cd: (c) => L('M12 3a9 9 0 1 0 .01 0zM12 10a2 2 0 1 0 .01 0zM12 6a6 6 0 0 1 6 6', c, 1.8),
  wheel: (c) => G(L('M6 2.5h12v19H6zM8.5 5h7v5h-7zM12 12.5a3.3 3.3 0 1 0 .01 0z', c, 1.7), C(12, 15.8, 1, c)),
  modern: (c) => G(L('M7.5 2.5h9v19h-9zM11 18.5h2', c, 1.8), L('M10 9v3M12 7.5v6M14 9v3', c, 1.5)),
} satisfies Record<string, Draw>
export type IconName = keyof typeof ICONS

/** An icon inside a drawing, centred on a point. */
export const I = (name: IconName, cx: number, cy: number, size: number, colour: string) =>
  Gx({ transform: `translate(${cx - size / 2} ${cy - size / 2}) scale(${+(size / 24).toFixed(3)})` }, ICONS[name](colour))

/** Her song's real cover: whole, square and untouched. */
export function Cover({ href, x, y, size }: { href?: string; x: number; y: number; size: number }) {
  if (!href) return G(R(x, y, size, size, '#E4E6EA'), I('home', x + size / 2, y + size / 2, size * 0.4, '#5A5F68'))
  return <image href={href} x={x} y={y} width={size} height={size} preserveAspectRatio="xMidYMid meet" />
}
