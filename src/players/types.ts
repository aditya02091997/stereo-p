import type { ComponentType } from 'react'
import type { Band } from '../lib/band'
import type { Theme } from '../lib/themes'
import type { IconName } from './draw'

export type Song = { name: string; artists: string; year: number | null; seconds: number; cover?: string }
export type ArtProps = {
  t: Theme
  song: Song
  on: boolean
  shuffle: boolean
  repeat: boolean
  /** For example "Playing on my phone", shown on the device button. */
  device: string
  deviceName: string
  deviceIcon: IconName
  /** Place in the list the app started, when it is known. */
  place?: { at: number; of: number | null }
  menu?: boolean
  /** Which dial the radio shows. */
  band: Band
  steady: boolean
}
export type Art = ComponentType<ArtProps>

/** One set of control positions for every era. Only the drawing changes. `band` is the radio's extra, and `menu` the click wheel's. */
export const POS = {
  back: [42, 74], device: [195, 74], colour: [348, 74], open: [354, 500], band: [208, 448], menu: [195, 636], seek: [195, 578],
  shuffle: [46, 706], previous: [113, 706], play: [195, 706], next: [277, 706], repeat: [344, 706],
} as const
export const SIZE = {
  back: [48, 48], device: [182, 48], colour: [48, 48], open: [46, 46], band: [88, 48], menu: [72, 42], seek: [356, 44],
  shuffle: [50, 58], previous: [78, 84], play: [86, 100], next: [78, 84], repeat: [50, 58],
} as const
