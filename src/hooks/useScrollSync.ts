import { useRef, useCallback } from 'react'

export function useScrollSync() {
  const syncing = useRef(false)

  const sync = useCallback((source: HTMLElement, target: HTMLElement) => {
    if (syncing.current) return
    syncing.current = true
    const ratio = source.scrollTop / (source.scrollHeight - source.clientHeight)
    const targetTop = ratio * (target.scrollHeight - target.clientHeight)
    target.scrollTo({ top: isNaN(targetTop) ? 0 : targetTop, behavior: 'instant' as ScrollBehavior })
    requestAnimationFrame(() => { syncing.current = false })
  }, [])

  return { sync }
}
