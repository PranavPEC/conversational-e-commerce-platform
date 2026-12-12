// Props:
//   icon        — a lucide-react icon component (rendered at size 16)
//   label       — already-translated text
//   onClick     — what the item does
//   onPrefetch  — optional: warms up the target page on hover / keyboard focus
//   danger      — true for the red "Logout" style
// One row of the profile dropdown. Keeps the six menu rows from repeating the same JSX.

const NORMAL_CLASSES = 'w-full flex items-center gap-3 px-4 py-2.5 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-input-bg)] hover:text-[var(--color-text-primary)] transition-colors duration-200 cursor-pointer'
const DANGER_CLASSES = 'w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-[var(--color-input-bg)] hover:text-red-300 transition-colors duration-200 cursor-pointer'

function NavbarMenuItem({ icon: Icon, label, onClick, onPrefetch, danger = false }) {
  return (
    <button
      onClick={onClick}
      onMouseEnter={onPrefetch}
      onFocus={onPrefetch}
      className={danger ? DANGER_CLASSES : NORMAL_CLASSES}
    >
      <Icon size={16} /> {label}
    </button>
  )
}

export default NavbarMenuItem
