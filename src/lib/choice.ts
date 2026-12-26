import { ERA_NAMES, eraOf, type Era } from './era'
import { saved } from './saved'

/** `auto` matches each song's year. Anything else is the one player she keeps for every song. */
export type Choice = 'auto' | Era
export const ERAS = Object.keys(ERA_NAMES) as Era[]
export const choice = saved<Choice>('remote.player', ['auto', ...ERAS], 'auto')

/** The player to show for a song. The screen, wheel menu and spoken labels all ask this. */
export const playerFor = (year: number | null, chosen: Choice): Era => (chosen === 'auto' ? eraOf(year) : chosen)
