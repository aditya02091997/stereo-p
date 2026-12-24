import { useId } from 'react'
import { useSeconds } from '../lib/position'
import { lettersOf, shorten, useFontsReady, widthOf } from '../lib/text'
import { each, Gx, P, T } from './draw'
import { BLANK, lcdText, LIT, SHAPES } from './lcdText'

const run = (text: string, x: number, y: number, size: number) =>
  each([...text], (letter, i) => {
    const shape = SHAPES[letter === ' ' ? BLANK : letter]
    return shape?.d ? P(shape.d, 'inherit', { transform: `translate(${(x + i * 0.816 * size).toFixed(1)} ${y}) scale(${size / 100})` }) : null
  })

type Props = { title: string; x: number; y: number; size: number; cells: number; colour: string; steady: boolean }

function Scrolling({ letters, show }: { letters: string[]; show: (text: string) => React.ReactNode }) {
  const at = useSeconds() % letters.length
  return show([...letters.slice(at), ...letters.slice(0, at)].join(''))
}

export function LcdTitle({ title, x, y, size, cells, colour, steady }: Props) {
  const clip = useId()
  useFontsReady()
  const width = cells * 0.816 * size
  const text = lcdText(title)
  const faint = Gx({ fill: colour, opacity: 0.07 }, run(LIT.repeat(cells), x, y, size))
  if (text !== null) {
    const show = (part: string) => Gx({ fill: colour }, run(part.slice(0, cells), x, y, size))
    return <>{faint}{text.length <= cells || steady ? show(text) : <Scrolling letters={[...text, ' ', ' ', ' ']} show={show} />}</>
  }
  // Other scripts and marks use ordinary letters on the same panel, so nothing goes missing.
  const big = size * 1.05
  const show = (part: string) => T(x, y, part, big, colour, { w: 700 })
  const letters = [...lettersOf(title), ' ', ' ', ' ']
  return (
    <>
      <clipPath id={clip}><rect x={x - 2} y={y - size * 1.4} width={width + 2} height={size * 1.9} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        {widthOf(title, 'body', big, 700) <= width ? show(title) : steady ? show(shorten(title, 'body', big, 700, width)) : <Scrolling letters={letters} show={show} />}
      </g>
    </>
  )
}
