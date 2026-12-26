import { saved } from './saved'

/** Which dial the radio shows. It changes only the look, never the music. */
export type Band = 'FM' | 'AM'
export const band = saved<Band>('remote.band', ['FM', 'AM'], 'FM')
