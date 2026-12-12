import { useEffect, useRef } from 'react'

// ── useClickOutside ──
// Calls `onClickOutside` when the user presses the mouse anywhere EXCEPT inside
// one of the given elements. Used to close dropdowns and suggestion lists.
//
// Usage:
//   const menuRef = useRef(null)
//   useClickOutside([menuRef], () => setOpen(false))
//   <div ref={menuRef}> ...dropdown... </div>
//
// Pass several refs when two separate elements both count as "inside"
// (the Navbar has a desktop and a mobile search bar sharing one suggestion list).
function useClickOutside(refs, onClickOutside) {
    // Keep the newest refs/callback in refs, so the listener below is added ONCE
    // and never has to be removed and re-added on every render.
    const refsRef = useRef(refs)
    const callbackRef = useRef(onClickOutside)
    useEffect(() => {
        refsRef.current = refs
        callbackRef.current = onClickOutside
    })

    useEffect(() => {
        const handleMouseDown = (event) => {
            const clickedInside = refsRef.current.some(ref => ref.current?.contains(event.target))
            if (!clickedInside) callbackRef.current(event)
        }

        document.addEventListener('mousedown', handleMouseDown)
        return () => document.removeEventListener('mousedown', handleMouseDown)
    }, [])
}

export default useClickOutside
