import type { Network } from './config'

// A project registered moments ago may not be served by the node yet. Pages
// remember fresh slugs so they wait for the chain instead of saying "not found".
const FRESH = 'shiplog.fresh:'
const SHIP_NEXT = 'shiplog.shipnext'

export function markFresh(slug: string) {
  sessionStorage.setItem(FRESH + slug, String(Date.now()))
}

export function isFresh(slug: string, windowMs = 60_000): boolean {
  const t = Number(sessionStorage.getItem(FRESH + slug))
  return !!t && Date.now() - t < windowMs
}

// shipNext asks the project page to open the release composer once.
export function setShipNext(slug: string) {
  sessionStorage.setItem(SHIP_NEXT, slug)
}

export function takeShipNext(slug: string): boolean {
  if (sessionStorage.getItem(SHIP_NEXT) !== slug) return false
  sessionStorage.removeItem(SHIP_NEXT)
  return true
}

// waitFor retries fn until it resolves, up to tries times.
export async function waitFor(fn: () => Promise<unknown>, tries = 20, ms = 1000): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    try {
      await fn()
      return true
    } catch {
      await new Promise((r) => setTimeout(r, ms))
    }
  }
  return false
}

// gnowebUrl links a realm path on the network's gnoweb.
export function gnowebUrl(net: Network, path = ''): string {
  return `${net.gnoweb}/r/${net.realm.replace(/^gno\.land\/r\//, '')}${path ? `:${path}` : ''}`
}
