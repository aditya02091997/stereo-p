import { useSyncExternalStore } from 'react'

/** One small choice kept on the phone. If saving fails, it still lasts until the app closes. */
export function saved<T extends string>(key: string, allowed: readonly T[], start: T) {
  const read = (): T => {
    try {
      const value = localStorage.getItem(key) as T
      return allowed.includes(value) ? value : start // missing, or from another version of the app
    } catch {
      return start
    }
  }
  let current = read()
  const listeners = new Set<() => void>()
  const get = () => current
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  }
  return {
    get,
    set(value: T) {
      current = value
      try {
        localStorage.setItem(key, value)
      } catch {
        // Storage is full or blocked.
      }
      listeners.forEach((listener) => listener())
    },
    use: () => useSyncExternalStore(subscribe, get),
  }
}
