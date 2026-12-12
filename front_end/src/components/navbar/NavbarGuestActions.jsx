import { useTranslation } from 'react-i18next'
import PrimaryButton from '../common_components/PrimaryButton.jsx'
import { prefetch } from '../../route/lazyPages.js'
import NavbarSearchToggle from './NavbarSearchToggle.jsx'
// Props:
//   onToggleSearch — shows / hides the mobile search bar
//   onLogin        — navigates to the login page
//   onSignup       — navigates to the sign-up page
// The right-hand side of the Navbar for visitors who are not logged in.

function NavbarGuestActions({ onToggleSearch, onLogin, onSignup }) {
  const { t } = useTranslation('common')

  return (
    <div className='flex items-center gap-2 md:gap-3'>
      <NavbarSearchToggle onClick={onToggleSearch} />

      {/* ── Login — outline/secondary style, sized to match the navbar's natural height ── */}
      <button
        onClick={onLogin}
        onMouseEnter={prefetch.login}
        onFocus={prefetch.login}
        className='flex items-center justify-center gap-2 px-4 md:px-5 py-2.5 bg-transparent border border-[var(--color-input-border)] hover:border-emerald-500 hover:-translate-y-1 active:scale-95 text-[var(--color-text-primary)] rounded-xl text-sm transition-all duration-300 cursor-pointer'
      >
        {t('login')}
      </button>

      {/* ── Sign Up — reuses PrimaryButton, opted into the compact "sm" size for Navbar ── */}
      <PrimaryButton
        text={t('sign_up')}
        onClick={onSignup}
        onMouseEnter={prefetch.signup}
        onFocus={prefetch.signup}
        size='sm'
      />
    </div>
  )
}

export default NavbarGuestActions
