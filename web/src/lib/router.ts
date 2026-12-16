import { useEffect, useState } from 'react'

// Hash routes work on any static host, GitHub Pages included.
export type Route =
  | { name: 'home' }
  | { name: 'explore'; category?: string }
  | { name: 'feed' }
  | { name: 'leaderboard' }
  | { name: 'project'; slug: string }
  | { name: 'release'; slug: string; n: number }
  | { name: 'builder'; addr: string }
  | { name: 'new' }
  | { name: 'notfound' }

export function parse(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0]
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent)
  switch (parts[0] ?? '') {
    case '':
      return { name: 'home' }
    case 'explore':
      return { name: 'explore', category: parts[1] }
    case 'feed':
      return { name: 'feed' }
    case 'leaderboard':
      return { name: 'leaderboard' }
    case 'new':
      return { name: 'new' }
    case 'p':
      if (parts[1] && parts[2] && /^\d+$/.test(parts[2])) return { name: 'release', slug: parts[1], n: Number(parts[2]) }
      if (parts[1]) return { name: 'project', slug: parts[1] }
      break
    case 'u':
      if (parts[1]) return { name: 'builder', addr: parts[1] }
      break
  }
  return { name: 'notfound' }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parse(location.hash))
  useEffect(() => {
    const on = () => {
      setRoute(parse(location.hash))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export const href = {
  home: () => '#/',
  explore: (category?: string) => (category ? `#/explore/${category}` : '#/explore'),
  feed: () => '#/feed',
  leaderboard: () => '#/leaderboard',
  project: (slug: string) => `#/p/${slug}`,
  release: (slug: string, n: number) => `#/p/${slug}/${n}`,
  builder: (addr: string) => `#/u/${addr}`,
  new: () => '#/new',
}

export function go(to: string) {
  location.hash = to.replace(/^#/, '')
}
