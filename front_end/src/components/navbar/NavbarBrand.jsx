// Props:
//   onClick — navigates to the home page (defined in Navbar.jsx)

function NavbarBrand({ onClick }) {
  return (
    <div
      onClick={onClick}
      className='text-[var(--color-text-primary)] font-bold text-lg tracking-tight cursor-pointer flex-shrink-0'
    >
      Shop<span className='text-emerald-400'>AI</span>
    </div>
  )
}

export default NavbarBrand
