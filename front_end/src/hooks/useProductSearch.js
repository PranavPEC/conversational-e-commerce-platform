import { useEffect, useState } from 'react'
import axios from 'axios'
import { GET_ALL_PRODUCTS_URL } from '../config/urls'
import useDebounce from './useDebounce'

// The suggestion list never shows more than this many products,
// so that is also all we ask the server for.
const MAX_SUGGESTIONS = 5

// ── useProductSearch ──
// Everything the Navbar search needs besides the visuals:
//   • the text the shopper typed
//   • a debounced product lookup (waits 300ms after the last keystroke)
//   • the suggestion list and whether it is open / loading
//
// Returns:
//   searchInput, setSearchInput     — the text box value
//   suggestions                     — up to 5 matching products
//   suggestionsOpen                 — whether the dropdown is visible
//   suggestionsLoading              — true while the lookup request is in flight
//   openSuggestionsIfTyped()        — re-open the list on focus (only if there is text)
//   closeSuggestions()              — close the list
function useProductSearch() {
    const [searchInput, setSearchInput] = useState('')
    const debouncedSearch = useDebounce(searchInput.trim(), 300)
    const [suggestions, setSuggestions] = useState([])
    const [suggestionsOpen, setSuggestionsOpen] = useState(false)
    const [suggestionsLoading, setSuggestionsLoading] = useState(false)

    // ── Fetch search suggestions (max 5) ──
    // An empty search box clears the old results (done while rendering, not in an effect)
    if (!debouncedSearch && (suggestions.length > 0 || suggestionsOpen || suggestionsLoading)) {
        setSuggestions([])
        setSuggestionsOpen(false)
        setSuggestionsLoading(false)
    }

    useEffect(() => {
        if (!debouncedSearch) return

        // `isActive` goes false when the text changes again (or the component unmounts)
        // before this request finishes, so a slow OLD response can never overwrite a newer one.
        let isActive = true

        const fetchSuggestions = async () => {
            setSuggestionsLoading(true)

            try {
                const { data } = await axios.get(GET_ALL_PRODUCTS_URL(null, debouncedSearch, { limit: MAX_SUGGESTIONS }))
                if (!isActive) return

                setSuggestions((data.data.products || []).slice(0, MAX_SUGGESTIONS))
                setSuggestionsOpen(true)
            } catch {
                if (!isActive) return
                setSuggestions([])
                setSuggestionsOpen(false)
            } finally {
                if (isActive) setSuggestionsLoading(false)
            }
        }

        fetchSuggestions()

        return () => {
            isActive = false
        }
    }, [debouncedSearch])

    const openSuggestionsIfTyped = () => {
        if (searchInput.trim()) setSuggestionsOpen(true)
    }

    const closeSuggestions = () => setSuggestionsOpen(false)

    return {
        searchInput,
        setSearchInput,
        suggestions,
        suggestionsOpen,
        suggestionsLoading,
        openSuggestionsIfTyped,
        closeSuggestions,
    }
}

export default useProductSearch
