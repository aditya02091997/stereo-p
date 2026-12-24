import glyphs from './glyphs.json'

export const SHAPES = glyphs as Record<string, { d: string }>
export const BLANK = '!' // the LCD font's name for an empty cell
export const LIT = '~' // every segment at once, used for the faint ones behind

/** The title in LCD letters, or null when the panel has no shape for one of them. */
export function lcdText(title: string): string | null {
  const plain = title
    .normalize('NFKD')
    .replace(/([a-z])\p{M}+/giu, '$1') // é becomes E, but Hindi vowel signs are left alone
    .replace(/[‘’]/g, "'")
    .replace(/[‐-―]/g, '-')
    .toUpperCase()
  return [...plain].every((letter) => letter === ' ' || (letter in SHAPES && letter !== BLANK && letter !== LIT)) ? plain : null
}
