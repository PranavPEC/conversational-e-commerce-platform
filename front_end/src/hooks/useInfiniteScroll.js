import { useEffect, useRef } from 'react'

// ── useInfiniteScroll ──
// Calls `onLoadMore` when an invisible "sentinel" element near the bottom of the list
// scrolls into view. Put the returned ref on that element:
//
//   const sentinelRef = useInfiniteScroll({ onLoadMore, enabled })
//   <div ref={sentinelRef} />
//
// Why IntersectionObserver and not a `scroll` listener?
//   A scroll listener fires dozens of times per second and makes us measure the page on
//   every event. IntersectionObserver lets the BROWSER tell us, once, when the element
//   becomes visible — much cheaper and no manual throttling.
//
// `enabled` must be FALSE while a page is loading, when there is nothing left to load, or
// after an error. That does two jobs:
//   1. No duplicate requests.
//   2. Each time `enabled` flips false -> true the effect below re-runs and creates a NEW
//      observer. A new observer reports the sentinel's current state immediately, so if the
//      sentinel is STILL on screen after a page arrives (tall monitor, short page), the
//      next page loads straight away. A single long-lived observer would stay silent,
//      because it only reports changes.
function useInfiniteScroll({ onLoadMore, enabled, rootMargin = '400px' }) {
  const sentinelRef = useRef(null)

  // Always call the newest callback without tearing down the observer on every render
  const onLoadMoreRef = useRef(onLoadMore)
  useEffect(() => {
    onLoadMoreRef.current = onLoadMore
  })

  useEffect(() => {
    const node = sentinelRef.current
    if (!enabled || !node) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) onLoadMoreRef.current()
      },
      // rootMargin grows the "visible" area by 400px at the bottom, so loading starts
      // BEFORE the shopper reaches the end and the list feels endless, not stop-and-go.
      { rootMargin }
    )

    observer.observe(node)
    return () => observer.disconnect()   // cleanup: no leaked observers
  }, [enabled, rootMargin])

  return sentinelRef
}

export default useInfiniteScroll
