import { useTranslation } from 'react-i18next'
import PrimaryButton from '../../components/common_components/PrimaryButton.jsx'
import { formatCurrency } from '../../utils/CommonFunctions.js'
import CartCoupon from './CartCoupon.jsx'
// Props:
//   pricing             — { subtotal, discountAmount, total, couponCode } from the cart slice
//   couponInput         — current text in the coupon box (state lives in Cart.jsx)
//   onCouponInputChange — called with the new coupon text
//   couponLoading       — true while a coupon request is in flight
//   couponError         — coupon error string from Redux (or null)
//   onApplyCoupon       — coupon form submit handler
//   onRemoveCoupon      — removes the applied coupon
//   onCheckout          — opens the checkout modal
//   onContinueShopping  — navigates to /products

function CartSummary({
    pricing,
    couponInput,
    onCouponInputChange,
    couponLoading,
    couponError,
    onApplyCoupon,
    onRemoveCoupon,
    onCheckout,
    onContinueShopping,
}) {
    const { t, i18n } = useTranslation('cart')
    const isRTL = i18n.dir() === 'rtl'

    return (
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl p-6 mt-4 flex flex-col gap-4'>
            <CartCoupon
                appliedCode={pricing.couponCode}
                inputValue={couponInput}
                onInputChange={onCouponInputChange}
                loading={couponLoading}
                error={couponError}
                onApply={onApplyCoupon}
                onRemove={onRemoveCoupon}
            />
            <div className='flex justify-between items-center'>
                <span className='text-zinc-400 text-sm'>{t("subtotal")}</span>
                <span className='text-white text-sm'>{formatCurrency(pricing.subtotal, isRTL)}</span>
            </div>
            <div className='flex justify-between items-center'>
                <span className='text-zinc-400 text-sm'>{t("shipping")}</span>
                <span className='text-emerald-400 text-sm'>{t("free")}</span>
            </div>
            <div className='h-px bg-zinc-800' />
            {pricing.discountAmount > 0 && (
                <div className='flex justify-between items-center'>
                    <span className='text-zinc-400 text-sm'>{t("discount")} {pricing.couponCode && `(${pricing.couponCode})`}</span>
                    <span className='text-emerald-400 text-sm'>−{formatCurrency(pricing.discountAmount, isRTL)}</span>
                </div>
            )}
            <div className='flex justify-between items-center'>
                <span className='text-white font-semibold'>{t("total")}</span>
                <span className='text-emerald-400 text-xl font-bold'>{formatCurrency(pricing.total, isRTL)}</span>
            </div>
            <PrimaryButton
                text={t("proceed_to_checkout")}
                onClick={onCheckout}
                className='w-full mt-2'
            />
            <button
                onClick={onContinueShopping}
                className='w-full text-center text-zinc-400 hover:text-white text-sm transition-colors duration-200 cursor-pointer'
            >
                {t("continue_shopping")}
            </button>
        </div>
    )
}

export default CartSummary
