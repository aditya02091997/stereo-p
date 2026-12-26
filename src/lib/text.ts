import { useSyncExternalStore } from 'react'

const BODY = "'Familjen Grotesk Variable', system-ui, 'Noto Sans Devanagari', sans-serif"
/** Each display font ends in ordinary ones, so letters it lacks, such as Hindi, still show. */
export const FONTS = {
  body: BODY,
  serif: `Shrikhand, ${BODY}`,
  hand: `Caveat, ${BODY}`,
  pixel: `VT323, ${BODY}`,
  radio: `Archivo, ${BODY}`,
  screen: `'Source Sans 3', system-ui, 'Noto Sans Devanagari', sans-serif`,
}
export type Font = keyof typeof FONTS

const segmenter = new Intl.Segmenter()
/** Splits text into what a reader sees as letters, so a Hindi syllable or an emoji is never cut in half. */
export const lettersOf = (text: string) => Array.from(segmenter.segment(text), (part) => part.segment)

let brush: CanvasRenderingContext2D | null | undefined
let ready = 0
const listeners = new Set<() => void>()
/** Text is measured again once the display fonts arrive. */
export function loadFonts() {
  const wanted = ['600 20px "Familjen Grotesk Variable"', '700 20px "Familjen Grotesk Variable"', '20px Shrikhand', '700 20px Caveat', '20px VT323', '600 20px Archivo', '700 20px Archivo', '400 20px "Source Sans 3"', '600 20px "Source Sans 3"', '700 20px "Source Sans 3"']
  void Promise.all(wanted.map((font) => document.fonts?.load(font))).then(() => {
    ready++
    listeners.forEach((listener) => listener())
  }, () => {})
}
export const useFontsReady = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    () => ready,
  )

export function widthOf(text: string, font: Font, size: number, weight: number, spacing = 0) {
  if (brush === undefined) brush = import.meta.env.MODE === 'test' ? null : document.createElement('canvas').getContext('2d')
  const letters = lettersOf(text).length
  if (!brush) return letters * size * 0.5
  brush.font = `${weight} ${size}px ${FONTS[font]}`
  return brush.measureText(text).width + spacing * letters
}

export function shorten(text: string, font: Font, size: number, weight: number, width: number, spacing = 0) {
  if (widthOf(text, font, size, weight, spacing) <= width) return text
  const letters = lettersOf(text)
  let low = 0
  let high = letters.length
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (widthOf(letters.slice(0, middle).join('').trimEnd() + '…', font, size, weight, spacing) <= width) low = middle
    else high = middle - 1
  }
  return letters.slice(0, low).join('').trimEnd() + '…'
}

/** Breaks a title into lines. Whatever is left goes on the last line, which can then be too long. */
export function wrap(text: string, font: Font, size: number, weight: number, width: number, most: number) {
  const lines: string[] = []
  const words = text.split(/\s+/).filter(Boolean)
  for (let i = 0; i < words.length; i++) {
    const last = lines.at(-1)
    if (last !== undefined && widthOf(`${last} ${words[i]}`, font, size, weight) <= width) lines[lines.length - 1] = `${last} ${words[i]}`
    else if (lines.length === most) {
      lines[most - 1] = `${last} ${words.slice(i).join(' ')}`
      break
    } else lines.push(words[i])
  }
  return lines
}
