import { useEffect, useSyncExternalStore } from 'react'
import { SignedOutError } from '../auth'
import { clearSearches, getLikedSongs, getPlaylists, getPlaylistSongs, getTopTracks, type ListPage, type Playlist, type Track } from '../spotify'

export type ListState<T> = { items: T[]; next: number | null; total: number; loading: boolean; error: unknown }

/** A list that grows page by page. It lives in memory for this visit, so going back never asks Spotify twice. */
class Pages<T> {
  state: ListState<T> = { items: [], next: 0, total: 0, loading: false, error: null }
  #load: (offset: number) => Promise<ListPage<T>>
  #listeners = new Set<() => void>()
  constructor(load: (offset: number) => Promise<ListPage<T>>) {
    this.#load = load
  }
  #set(change: Partial<ListState<T>>) {
    this.state = { ...this.state, ...change }
    this.#listeners.forEach((listener) => listener())
  }
  get = () => this.state
  subscribe = (listener: () => void) => {
    this.#listeners.add(listener)
    return () => void this.#listeners.delete(listener)
  }
  more = async () => {
    if (this.state.loading || this.state.next === null) return
    this.#set({ loading: true, error: null })
    try {
      let page = await this.#load(this.state.next)
      // A page can be all gaps and podcasts. Look a little further before showing nothing.
      for (let tries = 0; page.items.length === 0 && page.next !== null && tries < 4; tries++) page = await this.#load(page.next)
      this.#set({ items: [...this.state.items, ...page.items], next: page.next, total: page.total, loading: false })
    } catch (error) {
      this.#set({ loading: false, error })
    }
  }
}

export const FEW_SONGS = 5
export type HomeKind = 'most' | 'liked' | 'none'

/** Most played, or liked songs when there is too little history. */
async function homePage(): Promise<ListPage<Track> & { kind: HomeKind }> {
  const most = await getTopTracks()
  if (most.items.length >= FEW_SONGS) return { ...most, next: null, kind: 'most' }
  const liked = await getLikedSongs(0)
  if (liked.items.length > most.items.length) return { ...liked, items: liked.items.slice(0, 24), next: null, kind: 'liked' }
  return { ...most, next: null, kind: most.items.length ? 'most' : 'none' }
}

let homeKind: HomeKind = 'most'
const make = () => ({
  home: new Pages<Track>(async () => {
    const page = await homePage()
    homeKind = page.kind
    return page
  }),
  liked: new Pages<Track>(getLikedSongs),
  playlists: new Pages<Playlist>(getPlaylists),
  songs: new Map<string, Pages<Track>>(),
})
let store = make()
export const getHomeKind = () => homeKind
export const homeList = () => store.home
export const likedList = () => store.liked
export const playlistList = () => store.playlists
export function songsIn(id: string) {
  let pages = store.songs.get(id)
  if (!pages) store.songs.set(id, (pages = new Pages((offset) => getPlaylistSongs(id, offset))))
  return pages
}
/** Forget everything when she disconnects, so the next person never sees it. */
export function clearLists() {
  store = make()
  clearSearches()
}

/** Shows a list and loads its first page once. */
export function usePages<T>(pages: Pages<T>, onSignedOut: (message: string) => void) {
  const state = useSyncExternalStore(pages.subscribe, pages.get)
  useEffect(() => {
    if (pages.state.next === 0) void pages.more()
  }, [pages])
  useEffect(() => {
    if (state.error instanceof SignedOutError) onSignedOut(state.error.message)
  }, [state.error, onSignedOut])
  return { ...state, more: pages.more, first: state.items.length === 0 && !state.error && (state.loading || state.next === 0) }
}

export const problemText = (cause: unknown) =>
  cause instanceof TypeError ? 'No connection to Spotify. Check your internet.' : (cause as Error).message
