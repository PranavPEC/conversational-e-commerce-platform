import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useLocation, useNavigationType } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { fetchProducts, fetchMoreProducts, productListKey, saveListScroll, fetchUserWishlist, addToWishlist, removeFromWishlist } from '../../redux/reduxActions'
import useInfiniteScroll from '../../hooks/useInfiniteScroll.js'
import navigationStrings from '../../constants/navigationStrings/navigationStrings.js'
import ProductListingLoading from './ProductListingLoading.jsx'
import ProductListingError from './ProductListingError.jsx'
import ProductListingEmpty from './ProductListingEmpty.jsx'
import ProductListingHeader from './ProductListingHeader.jsx'
import ProductCard from './ProductCard.jsx'
import ProductCardSkeleton from './ProductCardSkeleton.jsx'
import ProductListingFooter from './ProductListingFooter.jsx'

function ProductListing() {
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

  if (productsLoading) return <ProductListingLoading />

  // The FIRST page failed: nothing to show, so offer a retry instead of "no products"
  if (error && products.length === 0) {
    return <ProductListingError onRetry={() => fetchProducts(normalizedCategory, normalizedSearch).catch(() => {})} />
  }

  if (products.length === 0) {
    return <ProductListingEmpty hasSearch={!!normalizedSearch} hasCategory={!!normalizedCategory} />
  }

  return (
    <div className='w-full min-h-screen bg-[var(--color-bg)] px-6 py-10'>

      <ProductListingHeader
        search={normalizedSearch}
        category={normalizedCategory}
        shown={products.length}
        total={pagination.totalItems}
      />

      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6'>
        {products.map((product) => (
          <ProductCard
            key={product._id}
            product={product}
            isWishlisted={wishlistedIds.has(product._id)}
            isToggling={togglingWishlistId === product._id}
            onOpen={() => navigate(getProductDetailRoute(product._id))}
            onToggleWishlist={(e) => handleToggleWishlist(e, product._id)}
          />
        ))}

        {/* Skeleton cards while the next page loads — the grid keeps its place, so nothing jumps */}
        {productsLoadingMore && Array.from({ length: 4 }).map((_, i) => (
          <ProductCardSkeleton key={`skeleton-${i}`} />
        ))}
      </div>

      <ProductListingFooter
        sentinelRef={sentinelRef}
        hasNextPage={pagination.hasNextPage}
        hasProducts={products.length > 0}
        loadingMore={productsLoadingMore}
        loadMoreError={loadMoreError}
        onRetry={handleLoadMore}
      />

    </div>
  )
}

export default ProductListing
