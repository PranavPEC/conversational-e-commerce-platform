import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import navigationStrings from '../../constants/navigationStrings/navigationStrings.js'
import { prefetch } from '../../route/lazyPages.js'
import NavbarSearchToggle from './NavbarSearchToggle.jsx'
import NavbarCartButton from './NavbarCartButton.jsx'
import NavbarProfileMenu from './NavbarProfileMenu.jsx'
// Props:
//   userData          — the logged-in user
//   cartCount         — number of items in the cart (for the badge)
//   isProductsActive  — true while the shopper is on /products
//   isCartActive      — true while the shopper is on /cart
//   onToggleSearch    — shows / hides the mobile search bar
//   onNavigate        — navigates to a path (defined in Navbar.jsx)
//   onLogout          — logs the user out (defined in Navbar.jsx)
// The right-hand side of the Navbar for logged-in users: Products, Wishlist, Cart, Profile menu.

function NavbarAuthActions({
  userData,
  cartCount,
  isProductsActive,
  isCartActive,
  onToggleSearch,
  onNavigate,
  onLogout,
}) {
  const { t } = useTranslation('common')

  return (
    <div className='flex items-center gap-3 md:gap-5'>
      <NavbarSearchToggle onClick={onToggleSearch} />

      <button
        onClick={() => onNavigate(navigationStrings.PRODUCTS)}
        onMouseEnter={prefetch.products}
        onFocus={prefetch.products}
        className={`text-sm transition-colors duration-200 ${isProductsActive ? 'text-[var(--color-text-primary)] font-medium' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
      >
        {t('products')}
      </button>

      {/* ── Wishlist ── */}
      <button
        onClick={() => onNavigate(navigationStrings.WISHLIST)}
        onMouseEnter={prefetch.wishlist}
        onFocus={prefetch.wishlist}
        aria-label={t('wishlist')}
        className='text-[var(--color-text-secondary)] hover:text-emerald-400 transition-colors duration-200 cursor-pointer'
      >
        <Heart size={20} />
      </button>

      {/* ── Cart — icon only, stays outside the dropdown ── */}
      <NavbarCartButton
        count={cartCount}
        active={isCartActive}
        onClick={() => onNavigate(navigationStrings.CART)}
      />

      <NavbarProfileMenu userData={userData} onNavigate={onNavigate} onLogout={onLogout} />
    </div>
  )
}

export default NavbarAuthActions
