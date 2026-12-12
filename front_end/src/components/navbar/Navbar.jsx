import { useRef, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { logoutUser, clearCart } from '../../redux/reduxActions'
import navigationStrings from '../../constants/navigationStrings/navigationStrings.js'
import useClickOutside from '../../hooks/useClickOutside.js'
import useProductSearch from '../../hooks/useProductSearch.js'
import NavbarBrand from './NavbarBrand.jsx'
import NavbarSearch from './NavbarSearch.jsx'
import NavbarGuestActions from './NavbarGuestActions.jsx'
import NavbarAuthActions from './NavbarAuthActions.jsx'
import NavbarCategoryStrip from './NavbarCategoryStrip.jsx'

const getProductDetailRoute = (id) => navigationStrings.PRODUCT_DETAIL.replace(':id', id)

// ── Navbar (container) ──
// Owns the Redux reads, the router calls and the handlers. Everything visual lives in the
// small Navbar* components next to this file; search behaviour lives in useProductSearch.
function Navbar() {
  const dispatch = useDispatch()    // still needed for clearCart (RTK action)
  const navigate = useNavigate()
  const location = useLocation()

  const { cartCount } = useSelector(state => state.cart)
  const { userData } = useSelector(state => state.auth)

  // ── Search ──
  // ONE search state shared by the desktop bar and the mobile bar (so the typed text and the
  // suggestions survive opening / closing the mobile bar). Each bar gets its own ref so a click
  // inside EITHER one does not close the suggestion list.
  const search = useProductSearch()
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const desktopSearchRef = useRef(null)
  const mobileSearchRef = useRef(null)

  useClickOutside([desktopSearchRef, mobileSearchRef], search.closeSuggestions)

  const handleLogout = async () => {
    // logoutUser is a plain async function — call directly, no dispatch()
    await logoutUser()
    // clearCart is still an RTK action — needs dispatch() until cart is migrated
    dispatch(clearCart())
    navigate(navigationStrings.LOGIN, { replace: true })
  }

  const isActive = (path) => location.pathname === path
  const activeCategory = new URLSearchParams(location.search).get('category')?.toLowerCase() || null

  const handleSearchSubmit = () => {
    const query = search.searchInput.trim()
    search.closeSuggestions()
    setMobileSearchOpen(false)

    if (!query) {
      navigate(navigationStrings.PRODUCTS)
      return
    }

    navigate(navigationStrings.PRODUCTS + '?search=' + encodeURIComponent(query))
  }

  const handleSuggestionClick = (id) => {
    search.closeSuggestions()
    setMobileSearchOpen(false)
    navigate(getProductDetailRoute(id))
  }

  const handleCategoryNav = (category = null) => {
    if (!category) {
      navigate(navigationStrings.PRODUCTS)
      return
    }
    navigate(navigationStrings.PRODUCTS + '?category=' + encodeURIComponent(category))
  }

  const toggleMobileSearch = () => setMobileSearchOpen(prev => !prev)

  // Props shared by the desktop and the mobile search bar
  const searchProps = {
    value: search.searchInput,
    onChange: search.setSearchInput,
    onFocus: search.openSuggestionsIfTyped,
    onSubmit: handleSearchSubmit,
    suggestionsOpen: search.suggestionsOpen,
    suggestionsLoading: search.suggestionsLoading,
    suggestions: search.suggestions,
    onSelectSuggestion: handleSuggestionClick,
  }

  return (
    <nav className='w-full bg-[var(--color-card)] border-b border-[var(--color-border)] px-4 md:px-6 py-3 md:py-4 sticky top-0 z-50'>

      <div className='flex items-center justify-between gap-3'>
        <NavbarBrand onClick={() => navigate(navigationStrings.HOME)} />

        <div className='hidden md:block flex-1 max-w-2xl px-2'>
          <NavbarSearch searchRef={desktopSearchRef} {...searchProps} />
        </div>

        {userData ? (
          <NavbarAuthActions
            userData={userData}
            cartCount={cartCount}
            isProductsActive={isActive(navigationStrings.PRODUCTS)}
            isCartActive={isActive(navigationStrings.CART)}
            onToggleSearch={toggleMobileSearch}
            onNavigate={navigate}
            onLogout={handleLogout}
          />
        ) : (
          <NavbarGuestActions
            onToggleSearch={toggleMobileSearch}
            onLogin={() => navigate(navigationStrings.LOGIN)}
            onSignup={() => navigate(navigationStrings.SIGNUP)}
          />
        )}
      </div>

      {mobileSearchOpen && (
        <div className='md:hidden mt-3'>
          <NavbarSearch searchRef={mobileSearchRef} {...searchProps} />
        </div>
      )}

      <NavbarCategoryStrip activeCategory={activeCategory} onSelect={handleCategoryNav} />

    </nav>
  )
}

export default Navbar
