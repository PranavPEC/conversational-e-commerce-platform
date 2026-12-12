import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import NavbarSearchSuggestions from './NavbarSearchSuggestions.jsx'
// Props:
//   searchRef             — ref on the outer div; Navbar uses it to detect clicks outside the search
//   value / onChange      — the text box (state lives in useProductSearch, called in Navbar.jsx)
//   onFocus               — re-opens the suggestion list when the box already has text
//   onSubmit              — runs the search (Enter key or the search icon)
//   suggestionsOpen       — whether the dropdown is visible
//   suggestionsLoading    — true while suggestions are loading
//   suggestions           — up to 5 matching products
//   onSelectSuggestion    — called with a product id when a suggestion is clicked
//
// Navbar renders this TWICE (desktop bar + mobile bar) with the same props, so both stay in sync.

function NavbarSearch({
  searchRef,
  value,
  onChange,
  onFocus,
  onSubmit,
  suggestionsOpen,
  suggestionsLoading,
  suggestions,
  onSelectSuggestion,
}) {
  const { t } = useTranslation('common')

  return (
    <div ref={searchRef} className='relative w-full'>
      <div className='flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[var(--color-input-bg)] border border-[var(--color-input-border)] focus-within:border-emerald-500 transition-colors duration-200'>
        <Search size={16} className='text-[var(--color-text-secondary)] flex-shrink-0' />
        <input
          type='text'
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              onSubmit()
            }
          }}
          placeholder={t('search_products')}
          className='w-full bg-transparent text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] outline-none'
        />
        <button
          onClick={onSubmit}
          aria-label={t('search_products_label')}
          className='text-[var(--color-text-secondary)] hover:text-emerald-400 transition-colors duration-200 cursor-pointer'
        >
          <Search size={16} />
        </button>
      </div>

      {suggestionsOpen && (
        <NavbarSearchSuggestions
          loading={suggestionsLoading}
          suggestions={suggestions}
          onSelect={onSelectSuggestion}
        />
      )}
    </div>
  )
}

export default NavbarSearch
