import { useEffect, useState } from 'react'

// useMedia tracks a CSS media query.
export function useMedia(query: string) {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const f = () => setOn(m.matches)
    f()
    m.addEventListener('change', f)
    return () => m.removeEventListener('change', f)
  }, [query])
  return on
}

// Phones get their own, shorter layouts below the md breakpoint.
export const useMobile = () => useMedia('(max-width: 767px)')
