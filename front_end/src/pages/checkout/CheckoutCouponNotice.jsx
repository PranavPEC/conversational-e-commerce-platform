import { useTranslation } from 'react-i18next'
// Props:
//   reason      — why the server removed the coupon before payment
//   onContinue  — dismisses the notice and goes on to payment (defined in CheckoutModal.jsx)
// The sentence lives in the cart namespace (shared with the cart page); the button in checkout.

function CheckoutCouponNotice({ reason, onContinue }) {
    const { t } = useTranslation('checkout')
    const { t: tCart } = useTranslation('cart')

    return (
        <div className='flex flex-col gap-3 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-3'>
            <p className='text-amber-300 text-sm'>
                {tCart('coupon_removed_notice', { reason })}
            </p>
            <button
                onClick={onContinue}
                className='self-end text-amber-200 hover:text-white text-sm font-medium cursor-pointer'
            >
                {t('continue_to_payment')}
            </button>
        </div>
    )
}

export default CheckoutCouponNotice
