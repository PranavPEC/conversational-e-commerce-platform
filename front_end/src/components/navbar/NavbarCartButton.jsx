import { ShoppingCart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { prefetch } from '../../route/lazyPages.js'
// Props:
//   count    — number of items in the cart (badge hidden when 0, shows "9+" above 9)
//   active   — true while the shopper is on the cart page (icon turns green)
//   onClick  — navigates to the cart page

function NavbarCartButton({ count, active, onClick }) {
  const { t } = useTranslation('common')

  return (
    <button
      onClick={onClick}
      onMouseEnter={prefetch.cart}
      onFocus={prefetch.cart}
      aria-label={t('cart')}
      className={`relative transition-colors duration-200 cursor-pointer ${active ? 'text-emerald-400' : 'text-[var(--color-text-secondary)] hover:text-emerald-400'}`}
    >
      <ShoppingCart size={20} />
      {count > 0 && (
        <span className='absolute -top-2 -right-2 bg-emerald-500 text-zinc-950 text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center'>
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  )
}

export default NavbarCartButton
