import { Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
// Props:
//   activeCategory — the category currently in the URL (?category=...), or null for "All"
//   onSelect       — called with a category key, or null for "All" (defined in Navbar.jsx)

// `label` is a translation KEY (common.json), not display text — t() only exists inside the component.
const NAV_CATEGORIES = [
  { key: 'electronics', label: 'category_electronics' },
  { key: 'fashion', label: 'category_fashion' },
  { key: 'home', label: 'category_home' },
  { key: 'beauty', label: 'category_beauty' },
  { key: 'accessories', label: 'category_accessories' },
  { key: 'audio', label: 'category_audio' },
  { key: 'laptops', label: 'category_laptops' },
  { key: 'premium', label: 'category_premium' },
]

const BASE_CHIP = 'px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors duration-200 cursor-pointer'
const ACTIVE_CHIP = 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
const IDLE_CHIP = 'text-[var(--color-text-secondary)] border-transparent hover:text-[var(--color-text-primary)] hover:bg-[var(--color-input-bg)]'

function NavbarCategoryStrip({ activeCategory, onSelect }) {
  const { t } = useTranslation('common')

  return (
    <div className='mt-3 pt-3 border-t border-[var(--color-border)]'>
      <div
        className='overflow-x-auto whitespace-nowrap [&::-webkit-scrollbar]:hidden'
        style={{ scrollbarWidth: 'none' }}
      >
        <div className='w-max min-w-full flex items-center justify-center gap-2 md:gap-3'>
          <div className='hidden md:flex items-center gap-2 px-2 py-1.5 rounded-xl text-xs font-semibold text-[var(--color-text-primary)] bg-[var(--color-input-bg)] border border-[var(--color-input-border)]'>
            <Menu size={14} />
            {t('shop_by_categories')}
          </div>

          <button
            onClick={() => onSelect(null)}
            className={`${BASE_CHIP} ${!activeCategory ? ACTIVE_CHIP : IDLE_CHIP}`}
          >
            {t('all')}
          </button>

          {NAV_CATEGORIES.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => onSelect(key)}
              className={`${BASE_CHIP} ${activeCategory === key ? ACTIVE_CHIP : IDLE_CHIP}`}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default NavbarCategoryStrip
