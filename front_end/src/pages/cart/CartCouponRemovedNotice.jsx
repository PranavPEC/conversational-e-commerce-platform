import { useTranslation } from 'react-i18next'
// Props:
//   reason     — why the server removed the coupon (shown inside the sentence)
//   onDismiss  — hides the notice (defined in Cart.jsx)

function CartCouponRemovedNotice({ reason, onDismiss }) {
    const { t } = useTranslation('cart')
    return (
        <div className='max-w-3xl mx-auto mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3'>
            <p className='text-amber-300 text-sm'>{t('coupon_removed_notice', { reason })}</p>
            <button onClick={onDismiss} className='text-amber-300 hover:text-white' aria-label='Dismiss'>
                ×
            </button>
        </div>
    )
}

export default CartCouponRemovedNotice
