import { useTranslation } from 'react-i18next'
// No props — plain loading screen
// Shown while the FIRST page is loading (productsLoading in ProductListing.jsx)

function ProductListingLoading() {
  const { t } = useTranslation('product')
  return (
    <div className='w-full min-h-screen bg-[var(--color-bg)] flex justify-center items-center'>
      <p className='text-zinc-400 text-sm'>{t('loading_products')}</p>
    </div>
  )
}

export default ProductListingLoading
