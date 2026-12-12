import { useTranslation } from 'react-i18next'
// Props:
//   onRetry — loads page 1 again (defined in ProductListing.jsx)
// Shown when the FIRST page failed and there is nothing to display.

function ProductListingError({ onRetry }) {
  const { t } = useTranslation('product')
  return (
    <div className='w-full min-h-screen bg-[var(--color-bg)] flex flex-col gap-4 justify-center items-center'>
      <p className='text-zinc-400 text-sm'>{t('load_products_failed')}</p>
      <button
        onClick={onRetry}
        className='px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm transition-colors duration-200 cursor-pointer'
      >
        {t('retry')}
      </button>
    </div>
  )
}

export default ProductListingError
