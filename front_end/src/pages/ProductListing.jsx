import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useLocation, useNavigationType } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Heart } from 'lucide-react'
import { fetchProducts, fetchMoreProducts, productListKey, saveListScroll, fetchUserWishlist, addToWishlist, removeFromWishlist } from '../redux/reduxActions'
import useInfiniteScroll from '../hooks/useInfiniteScroll.js'
import { useTranslation } from 'react-i18next'
import { formatCurrency } from '../utils/CommonFunctions.js'
import navigationStrings from '../constants/navigationStrings/navigationStrings.js'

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

function ProductListing() {
  const { t, i18n } = useTranslation('product')
  const isRTL = i18n.dir() === 'rtl'
  const navigate = useNavigate()
  const location = useLocation()
  const getProductDetailRoute = (id) => navigationStrings.PRODUCT_DETAIL.replace(':id', id)

  const { products, productsLoading, productsLoadingMore, loadMoreError, pagination, error, listKey: storedListKey, listScrollY } = useSelector(state => state.products)
  const navigationType = useNavigationType()   // 'POP' = Back/Forward button, 'PUSH' = clicked a link
  const { userData } = useSelector(state => state.auth)
  const { wishlist } = useSelector(state => state.wishlist)
  const [togglingWishlistId, setTogglingWishlistId] = useState(null)

  const wishlistedIds = useMemo(
    () => new Set(wishlist.map(item => item.product?._id).filter(Boolean)),
    [wishlist]
  )

  const searchParams = new URLSearchParams(location.search)
  const categoryParam = searchParams.get('category')
  const searchParam = searchParams.get('search')

  const normalizedCategory = categoryParam ? categoryParam.toLowerCase() : null
  const normalizedSearch = searchParam ? searchParam.trim() : null

  const currentListKey = productListKey(normalizedCategory, normalizedSearch)

  // ── Coming BACK to the listing (browser Back button) ──
  // The loaded pages are still in Redux. If the shopper returns to the SAME list (same category
  // and search) via Back/Forward, we keep them instead of starting over at page 1, and scroll to
  // where they were. A normal link click (PUSH) still loads fresh data.
  //
  // Decided ONCE, on the first render, from what Redux holds at that moment:
  const savedScrollRef = useRef(listScrollY)                       // where we were when we left
  const restoreOnMount = navigationType === 'POP' && storedListKey === currentListKey && products.length > 0
  const restoreOnMountRef = useRef(restoreOnMount)
  // The list we are allowed to keep without fetching (null = nothing to keep). Cleared as soon
  // as the shopper switches to a different list, so coming back to this key later fetches fresh.
  const keptListKeyRef = useRef(restoreOnMount ? currentListKey : null)

  useLayoutEffect(() => {
    // Layout effect = runs right after the DOM is built but BEFORE the browser paints,
    // so the shopper never sees the list flash at the top and then jump.
    if (restoreOnMountRef.current) window.scrollTo(0, savedScrollRef.current)
  }, [])

  // Remember how far down we are, and save it when the page closes. A plain ref update on
  // each scroll event is cheap (no re-render); Redux is only written once, on leave.
  const scrollYRef = useRef(0)
  useEffect(() => {
    scrollYRef.current = window.scrollY
    const onScroll = () => { scrollYRef.current = window.scrollY }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      saveListScroll(scrollYRef.current)
    }
  }, [])

  // Category or search changed (or first visit): start the list over from page 1 —
  // UNLESS we just came Back to the same list, whose pages we already have.
  // The error is stored in Redux, so the empty catch just avoids an "unhandled rejection".
  useEffect(() => {
    if (keptListKeyRef.current === currentListKey) return   // restored from Redux: nothing to fetch
    keptListKeyRef.current = null                            // a different list from now on
    fetchProducts(normalizedCategory, normalizedSearch).catch(() => {})
  }, [normalizedCategory, normalizedSearch, currentListKey])

  // ── Infinite scroll ──
  // The sentinel (a div below the grid) tells us when the shopper is close to the bottom.
  // `enabled` is false while loading / after an error / when there is no next page, so the
  // observer is only active when asking for another page makes sense.
  const handleLoadMore = useCallback(
    () => fetchMoreProducts(normalizedCategory, normalizedSearch),
    [normalizedCategory, normalizedSearch]
  )

  const sentinelRef = useInfiniteScroll({
    onLoadMore: handleLoadMore,
    enabled: pagination.hasNextPage && !productsLoading && !productsLoadingMore && !loadMoreError,
  })

  useEffect(() => {
    if (userData) fetchUserWishlist().catch(() => {})
  }, [userData])

  const handleToggleWishlist = async (e, productId) => {
    e.stopPropagation()   // don't trigger the card's navigate onClick
    if (!userData) {
      navigate(navigationStrings.LOGIN)
      return
    }
    setTogglingWishlistId(productId)
    try {
      if (wishlistedIds.has(productId)) {
        await removeFromWishlist(productId)
      } else {
        await addToWishlist(productId)
      }
    } catch {
      // wishlistError is already in Redux if this fails
    } finally {
      setTogglingWishlistId(null)
    }
  }

  const heading = normalizedSearch
    ? t('search_results_for', { query: normalizedSearch })
    : normalizedCategory
      ? t(CATEGORY_LABELS[normalizedCategory] || normalizedCategory)
      : t('all_products')

  if (productsLoading) {
    return (
      <div className='w-full min-h-screen bg-[var(--color-bg)] flex justify-center items-center'>
        <p className='text-zinc-400 text-sm'>{t('loading_products')}</p>
      </div>
    )
  }

  // The FIRST page failed: nothing to show, so offer a retry instead of "no products"
  if (error && products.length === 0) {
    return (
      <div className='w-full min-h-screen bg-[var(--color-bg)] flex flex-col gap-4 justify-center items-center'>
        <p className='text-zinc-400 text-sm'>{t('load_products_failed')}</p>
        <button
          onClick={() => fetchProducts(normalizedCategory, normalizedSearch).catch(() => {})}
          className='px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm transition-colors duration-200 cursor-pointer'
        >
          {t('retry')}
        </button>
      </div>
    )
  }

  if (products.length === 0) {
    return (
      <div className='w-full min-h-screen bg-[var(--color-bg)] flex justify-center items-center'>
        <p className='text-zinc-400 text-sm'>
          {normalizedSearch
            ? t('no_products_match_search')
            : normalizedCategory
              ? t('no_products_in_category')
              : t('no_products_found')}
        </p>
      </div>
    )
  }

  return (
    <div className='w-full min-h-screen bg-[var(--color-bg)] px-6 py-10'>

      <h1 className='text-white text-2xl font-semibold tracking-tight mb-2'>
        {heading}
      </h1>
      <p className='text-zinc-500 text-sm mb-8' aria-live='polite'>
        {t('showing_products', { shown: products.length, total: pagination.totalItems })}
      </p>

      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
        {products.map((product) => (
          <div
            key={product._id}
            onClick={() => navigate(getProductDetailRoute(product._id))}
            className='relative bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden cursor-pointer hover:border-emerald-500 transition-colors duration-200 flex flex-col'
          >
            <button
              onClick={(e) => handleToggleWishlist(e, product._id)}
              disabled={togglingWishlistId === product._id}
              aria-label={wishlistedIds.has(product._id) ? t('remove_from_wishlist') : t('add_to_wishlist')}
              className='absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-black/60'
            >
              <Heart
                size={16}
                className={wishlistedIds.has(product._id) ? 'text-red-500' : 'text-white'}
                fill={wishlistedIds.has(product._id) ? 'currentColor' : 'none'}
              />
            </button>

            <div className='w-full h-48 overflow-hidden bg-zinc-800'>
              {product.image ? (
                <img src={product.image} alt={product.title} loading='lazy' decoding='async' className='w-full h-full object-cover' />
              ) : (
                <div className='w-full h-full flex items-center justify-center text-zinc-600 text-sm'>
                  {t('no_image')}
                </div>
              )}
            </div>

            <div className='p-4 flex flex-col gap-2 flex-1'>
              <h2 className='text-white text-sm font-medium leading-tight'>{product.title}</h2>
              <p className='text-zinc-400 text-xs line-clamp-2'>{product.description}</p>

              <div className='mt-auto pt-3 flex items-center justify-between'>
                <span className='text-emerald-400 font-semibold text-sm'>
                  {formatCurrency(product.price, isRTL)}
                </span>
                {product.stock === 0 ? (
                  <span className='text-xs text-red-400 font-medium'>{t('out_of_stock')}</span>
                ) : (
                  <span className='text-xs text-zinc-500'>{product.stock} {t('left')}</span>
                )}
              </div>
            </div>
          </div>
        ))}

        {/* Skeleton cards while the next page loads — the grid keeps its place, so nothing jumps */}
        {productsLoadingMore && Array.from({ length: 4 }).map((_, i) => (
          <div key={`skeleton-${i}`} className='bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden animate-pulse' aria-hidden='true'>
            <div className='w-full h-48 bg-zinc-800' />
            <div className='p-4 flex flex-col gap-3'>
              <div className='h-3 w-3/4 bg-zinc-800 rounded' />
              <div className='h-3 w-full bg-zinc-800 rounded' />
              <div className='h-3 w-1/3 bg-zinc-800 rounded mt-3' />
            </div>
          </div>
        ))}
      </div>

      {/* Sentinel: while it is near the screen, the next page is requested. */}
      {pagination.hasNextPage && (
        <div ref={sentinelRef} className='flex flex-col items-center gap-3 py-10 min-h-[80px]'>
          {productsLoadingMore && (
            <p className='text-zinc-500 text-sm' role='status'>{t('loading_more_products')}</p>
          )}
          {loadMoreError && (
            <>
              <p className='text-zinc-400 text-sm'>{t('load_more_failed')}</p>
              <button
                onClick={handleLoadMore}
                className='px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm transition-colors duration-200 cursor-pointer'
              >
                {t('retry')}
              </button>
            </>
          )}
        </div>
      )}

      {!pagination.hasNextPage && products.length > 0 && (
        <p className='text-center text-zinc-600 text-sm py-10'>{t('end_of_results')}</p>
      )}

    </div>
  )
}

export default ProductListing