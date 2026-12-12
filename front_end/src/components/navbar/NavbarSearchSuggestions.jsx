import { useTranslation } from 'react-i18next'
import { formatCurrency } from '../../utils/CommonFunctions.js'
// Props:
//   loading      — true while the lookup request is in flight
//   suggestions  — up to 5 matching products ({ _id, title, price, image })
//   onSelect     — called with a product id when a suggestion is clicked
// Rendered by NavbarSearch only while the suggestion list is open.

function NavbarSearchSuggestions({ loading, suggestions, onSelect }) {
  const { t, i18n } = useTranslation('common')
  const isRTL = i18n.dir() === 'rtl'

  return (
    <div className='absolute left-0 right-0 mt-2 bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl shadow-2xl shadow-black/20 py-2 z-50 max-h-80 overflow-y-auto'>
      {loading && (
        <p className='px-4 py-2.5 text-sm text-[var(--color-text-secondary)]'>{t('searching')}</p>
      )}

      {!loading && suggestions.length === 0 && (
        <p className='px-4 py-2.5 text-sm text-[var(--color-text-secondary)]'>{t('no_products_found')}</p>
      )}

      {!loading && suggestions.map((product) => (
        <button
          key={product._id}
          onClick={() => onSelect(product._id)}
          className='w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-[var(--color-input-bg)] transition-colors duration-200 cursor-pointer'
        >
          <div className='w-10 h-10 rounded-lg bg-zinc-800 overflow-hidden flex-shrink-0'>
            {product.image ? (
              <img src={product.image} alt={product.title} loading='lazy' decoding='async' className='w-full h-full object-cover' />
            ) : (
              <div className='w-full h-full flex items-center justify-center text-[10px] text-zinc-500'>{t('no_image_short')}</div>
            )}
          </div>
          <div className='min-w-0'>
            <p className='text-sm text-[var(--color-text-primary)] font-medium line-clamp-1'>{product.title}</p>
            <p className='text-xs text-emerald-400 font-semibold'>{formatCurrency(product.price ?? 0, isRTL)}</p>
          </div>
        </button>
      ))}
    </div>
  )
}

export default NavbarSearchSuggestions
