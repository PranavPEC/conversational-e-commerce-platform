import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'

// Which page buttons to draw. Always: first page, last page, current page and one page on
// each side. Gaps become "ellipsis" markers.
//   page 1 of 10 -> 1 2 ... 10
//   page 5 of 10 -> 1 ... 4 5 6 ... 10
//   page 9 of 10 -> 1 ... 8 9 10
// A gap of exactly ONE page is filled with that page: "1 ... 3" would hide only page 2,
// and showing "2" is shorter than showing "...".
export const getPageItems = (page, totalPages, siblings = 1) => {
  const keep = new Set([1, totalPages])
  for (let i = page - siblings; i <= page + siblings; i++) {
    if (i >= 1 && i <= totalPages) keep.add(i)
  }

  const items = []
  let previous = 0
  for (const n of [...keep].sort((a, b) => a - b)) {
    if (n - previous === 2) items.push(previous + 1)
    else if (n - previous > 2) items.push('ellipsis')
    items.push(n)
    previous = n
  }
  return items
}

// ── Pagination ──
// Reusable numbered pager. It owns NO state: the parent says which page is current and
// what to do when a button is pressed (so it works with Redux, URL params, anything).
//
// Props:
//   page          current page (1-based)
//   totalPages    total number of pages
//   onPageChange  (newPage) => void
//   disabled      true while a page is loading (blocks double clicks)
//   totalItems / limit   optional, enables the "Showing 11-20 of 47" text
function Pagination({ page, totalPages, onPageChange, disabled = false, totalItems, limit }) {
  const { t, i18n } = useTranslation('common')
  const isRTL = i18n.dir() === 'rtl'

  if (!totalPages || totalPages <= 1) return null   // one page needs no pager

  // In right-to-left languages "previous" points right, so swap the arrows
  const PrevIcon = isRTL ? ChevronRight : ChevronLeft
  const NextIcon = isRTL ? ChevronLeft : ChevronRight

  const goTo = (target) => {
    if (disabled || target < 1 || target > totalPages || target === page) return
    onPageChange(target)
  }

  const baseButton =
    'min-w-9 h-9 px-3 rounded-lg text-sm flex items-center justify-center transition-colors duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'

  const showingFrom = totalItems && limit ? (page - 1) * limit + 1 : null
  const showingTo = totalItems && limit ? Math.min(page * limit, totalItems) : null

  return (
    <div className='flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 border-t border-zinc-800'>

      {showingFrom !== null ? (
        <p className='text-zinc-500 text-xs' aria-live='polite'>
          {t('pagination_showing', { from: showingFrom, to: showingTo, total: totalItems })}
        </p>
      ) : <span />}

      <nav aria-label={t('pagination_label')} className='flex items-center gap-1'>
        <button
          type='button'
          onClick={() => goTo(page - 1)}
          disabled={disabled || page === 1}
          aria-label={t('pagination_previous')}
          className={`${baseButton} bg-zinc-800 text-zinc-300 hover:bg-zinc-700`}
        >
          <PrevIcon size={16} />
        </button>

        {getPageItems(page, totalPages).map((item, index) =>
          item === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} className='min-w-9 h-9 flex items-center justify-center text-zinc-600 text-sm'>
              &hellip;
            </span>
          ) : (
            <button
              type='button'
              key={item}
              onClick={() => goTo(item)}
              disabled={disabled}
              aria-label={t('pagination_go_to_page', { page: item })}
              aria-current={item === page ? 'page' : undefined}
              className={`${baseButton} ${item === page
                ? 'bg-emerald-500 text-white font-semibold'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}`}
            >
              {item}
            </button>
          )
        )}

        <button
          type='button'
          onClick={() => goTo(page + 1)}
          disabled={disabled || page === totalPages}
          aria-label={t('pagination_next')}
          className={`${baseButton} bg-zinc-800 text-zinc-300 hover:bg-zinc-700`}
        >
          <NextIcon size={16} />
        </button>
      </nav>
    </div>
  )
}

export default Pagination
