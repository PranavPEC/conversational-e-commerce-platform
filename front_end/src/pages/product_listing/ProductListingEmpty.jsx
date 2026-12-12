import { useTranslation } from 'react-i18next'
// Props:
//   hasSearch    — true when a ?search= term is active
//   hasCategory  — true when a ?category= filter is active (used when there is no search)

function ProductListingEmpty({ hasSearch, hasCategory }) {
  const { t } = useTranslation('product')
  return (
    <div className='w-full min-h-screen bg-[var(--color-bg)] flex justify-center items-center'>
      <p className='text-zinc-400 text-sm'>
        {hasSearch
          ? t('no_products_match_search')
          : hasCategory
            ? t('no_products_in_category')
            : t('no_products_found')}
      </p>
    </div>
  )
}

export default ProductListingEmpty
