import { useTranslation } from 'react-i18next'
// Props:
//   couponRemovedNotice — reason string (or null) when the server dropped the coupon
//   onBrowse            — navigates to /products (defined in Cart.jsx)

function CartEmpty({ couponRemovedNotice, onBrowse }) {
    const { t } = useTranslation('cart')
    return (
        <div className='w-full min-h-screen bg-[var(--color-bg)] flex flex-col justify-center items-center gap-4'>
            {couponRemovedNotice && (
                <p className='text-amber-400 text-sm text-center'>{t('coupon_removed_notice', { reason: couponRemovedNotice })}</p>
            )}
            <p className='text-white text-lg font-medium'>{t("cart_empty")}</p>
            <p className='text-zinc-400 text-sm'>{t("cart_empty_description")}</p>
            <button
                onClick={onBrowse}
                className='mt-2 px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-xl text-sm transition-colors duration-200 cursor-pointer'
            >
                {t("browse_products")}
            </button>
        </div>
    )
}

export default CartEmpty
