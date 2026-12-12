import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, LogOut, Package, Settings, User } from 'lucide-react'
import { getInitial } from '../../utils/CommonFunctions.js'
import navigationStrings from '../../constants/navigationStrings/navigationStrings.js'
import useClickOutside from '../../hooks/useClickOutside.js'
import { prefetch } from '../../route/lazyPages.js'
import NavbarMenuItem from './NavbarMenuItem.jsx'
// Props:
//   userData    — the logged-in user ({ name, role, profileImage, ... })
//   onNavigate  — navigates to a path (defined in Navbar.jsx)
//   onLogout    — logs the user out and sends them to /login (defined in Navbar.jsx)
//
// Owns its own open/closed state (nothing else in the app needs to know it) and closes
// itself when the shopper clicks anywhere outside it.

function NavbarProfileMenu({ userData, onNavigate, onLogout }) {
  const { t } = useTranslation('common')
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)

  useClickOutside([menuRef], () => setOpen(false))

  // Close the menu first, then move on — same order as before
  const goTo = (path) => {
    setOpen(false)
    onNavigate(path)
  }

  const handleLogout = async () => {
    await onLogout()
    setOpen(false)
  }

  return (
    <div className='relative' ref={menuRef}>
      <button
        onClick={() => setOpen(prev => !prev)}
        className='flex items-center gap-1.5 cursor-pointer'
      >
        {userData?.profileImage ? (
          <img
            src={userData.profileImage}
            alt={userData.name}
            referrerPolicy='no-referrer'
            className='w-9 h-9 rounded-full object-cover border border-[var(--color-input-border)]'
          />
        ) : (
          <div className='w-9 h-9 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-sm font-semibold'>
            {getInitial(userData)}
          </div>
        )}
        <ChevronDown
          size={16}
          className={`text-[var(--color-text-secondary)] transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div className='absolute right-0 mt-3 w-52 bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl shadow-2xl shadow-black/20 py-2 z-50'>

          <NavbarMenuItem
            icon={User}
            label={t('profile')}
            onClick={() => goTo(navigationStrings.PROFILE)}
            onPrefetch={prefetch.profile}
          />

          <NavbarMenuItem
            icon={Package}
            label={t('my_orders')}
            onClick={() => goTo(navigationStrings.ORDERS)}
            onPrefetch={prefetch.orders}
          />

          {(userData?.role === 'seller' || userData?.role === 'admin') && (
            <NavbarMenuItem
              icon={Package}
              label={t('seller_dashboard')}
              onClick={() => goTo(navigationStrings.SELLER)}
              onPrefetch={prefetch.seller}
            />
          )}

          {userData?.role === 'admin' && (
            <NavbarMenuItem
              icon={Package}
              label={t('admin_dashboard')}
              onClick={() => goTo(navigationStrings.ADMIN)}
              onPrefetch={prefetch.admin}
            />
          )}

          <NavbarMenuItem
            icon={Settings}
            label={t('settings')}
            onClick={() => goTo(navigationStrings.SETTINGS)}
            onPrefetch={prefetch.settings}
          />

          <div className='my-1.5 border-t border-[var(--color-border)]' />

          <NavbarMenuItem
            icon={LogOut}
            label={t('logout')}
            onClick={handleLogout}
            danger
          />

        </div>
      )}
    </div>
  )
}

export default NavbarProfileMenu
