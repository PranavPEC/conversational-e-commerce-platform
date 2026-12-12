import { useTranslation } from 'react-i18next'
// No props — plain loading screen
// Shown while cartLoading is true in Cart.jsx

function CartLoading() {
    const { t } = useTranslation('cart')
    return (
        <div className='w-full min-h-screen bg-[var(--color-bg)] flex justify-center items-center'>
            <p className='text-zinc-400 text-sm'>{t("loading_cart")}</p>
        </div>
    )
}

export default CartLoading
