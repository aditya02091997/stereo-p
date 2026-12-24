import { useSyncExternalStore } from 'react'

export const THEMES = {
  butter: { name: 'Butter yellow', shell: '#FFE28A', deep: '#F3C54B', light: '#FFF0BD', ink: '#33260A', lip: '#150F02', key: '#6B5320', keyLip: '#46350F', quiet: '#6A5524', acc: '#FFB3CB', acc2: '#A9CFFA' },
  pink: { name: 'Pink', shell: '#FFBCD1', deep: '#F691B2', light: '#FFDDE8', ink: '#3E1025', lip: '#1D040F', key: '#7D3250', keyLip: '#561B34', quiet: '#7A3450', acc: '#FFE28A', acc2: '#CDBBF8' },
  lilac: { name: 'Lilac', shell: '#CFBEF8', deep: '#AE94EC', light: '#E6DCFD', ink: '#271650', lip: '#10062B', key: '#574089', keyLip: '#38255F', quiet: '#54407F', acc: '#FFE28A', acc2: '#FFB3CB' },
  blue: { name: 'Blue', shell: '#ACD2FB', deep: '#78B0F0', light: '#D6E9FE', ink: '#0D2949', lip: '#031224', key: '#31588A', keyLip: '#1C3A61', quiet: '#33506F', acc: '#FFB3CB', acc2: '#FFE28A' },
}
export type ThemeName = keyof typeof THEMES
export type Theme = (typeof THEMES)[ThemeName]

const KEY = 'remote.colour'
const read = () => {
  const saved = localStorage.getItem(KEY)
  return saved && saved in THEMES ? (saved as ThemeName) : null
}
let current: ThemeName = read() ?? 'butter'
const listeners = new Set<() => void>()

function paint() {
  const theme = THEMES[current]
  for (const [part, colour] of Object.entries(theme)) {
    if (part !== 'name') document.documentElement.style.setProperty(`--${part}`, colour)
  }
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme.shell)
}

export const hasPickedColour = () => read() !== null
export const keepColour = () => localStorage.setItem(KEY, current)
/** Shows a colour everywhere at once. The first-time screen saves it only when she confirms. */
export function setColour(name: ThemeName, save = true) {
  current = name
  if (save) keepColour()
  paint()
  listeners.forEach((listener) => listener())
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const useColour = () => useSyncExternalStore(subscribe, () => current)
paint()

export function mix(a: string, b: string, amount: number) {
  const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16)
  return '#' + [1, 3, 5].map((i) => Math.round(part(a, i) * (1 - amount) + part(b, i) * amount).toString(16).padStart(2, '0')).join('')
}
