import { useTranslation } from 'react-i18next'
// Props:
//   search    — active search term (or null)
//   category  — active category, lower-cased (or null)
//   shown     — how many products are loaded so far
//   total     — how many products match in total (from the server's pagination info)

const CATEGORY_LABELS = {
  electronics: 'electronics',
  fashion: 'fashion',
  home: 'home',
  beauty: 'beauty',
  accessories: 'accessories',
  audio: 'audio',
  laptops: 'laptops',
  premium: 'premium',
  uncategorized: 'uncategorized',
}

function ProductListingHeader({ search, category, shown, total }) {
  const { t } = useTranslation('product')

  const heading = search
    ? t('search_results_for', { query: search })
    : category
      ? t(CATEGORY_LABELS[category] || category)
      : t('all_products')

  return (
    <>
      <h1 className='text-white text-2xl font-semibold tracking-tight mb-2'>
        {heading}
      </h1>
      <p className='text-zinc-500 text-sm mb-8' aria-live='polite'>
        {t('showing_products', { shown, total })}
      </p>
    </>
  )
}

export default ProductListingHeader
