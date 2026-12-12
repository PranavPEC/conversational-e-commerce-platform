import { useTranslation } from 'react-i18next'
// Props:
//   sentinelRef      — ref from useInfiniteScroll; the observer watches the div it is attached to
//   hasNextPage      — true while the server still has more pages
//   hasProducts      — true when at least one product is loaded (decides if "end of results" shows)
//   loadingMore      — true while the next page is loading
//   loadMoreError    — true when the last "next page" request failed (auto-loading stops)
//   onRetry          — requests the next page again (defined in ProductListing.jsx)

function ProductListingFooter({ sentinelRef, hasNextPage, hasProducts, loadingMore, loadMoreError, onRetry }) {
  const { t } = useTranslation('product')

  return (
    <>
      {/* Sentinel: while it is near the screen, the next page is requested. */}
      {hasNextPage && (
        <div ref={sentinelRef} className='flex flex-col items-center gap-3 py-10 min-h-[80px]'>
          {loadingMore && (
            <p className='text-zinc-500 text-sm' role='status'>{t('loading_more_products')}</p>
          )}
          {loadMoreError && (
            <>
              <p className='text-zinc-400 text-sm'>{t('load_more_failed')}</p>
              <button
                onClick={onRetry}
                className='px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm transition-colors duration-200 cursor-pointer'
              >
                {t('retry')}
              </button>
            </>
          )}
        </div>
      )}

      {!hasNextPage && hasProducts && (
        <p className='text-center text-zinc-600 text-sm py-10'>{t('end_of_results')}</p>
      )}
    </>
  )
}

export default ProductListingFooter
