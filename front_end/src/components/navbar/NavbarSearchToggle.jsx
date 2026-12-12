import { Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
// Props:
//   onClick — shows / hides the mobile search bar (defined in Navbar.jsx)
// Only visible below the md breakpoint — on desktop the search bar is always shown.

function NavbarSearchToggle({ onClick }) {
  const { t } = useTranslation('common')
  return (
    <button
      onClick={onClick}
      aria-label={t('open_search')}
      className='md:hidden text-[var(--color-text-secondary)] hover:text-emerald-400 transition-colors duration-200 cursor-pointer p-1'
    >
      <Search size={19} />
    </button>
  )
}

export default NavbarSearchToggle
