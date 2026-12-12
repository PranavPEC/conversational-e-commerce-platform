import { useTranslation } from 'react-i18next'
import { formatCurrency } from '../../utils/CommonFunctions.js'
// Props:
//   cartItems — cart lines: [{ product: {_id, title, price}, quantity }]
//   pricing   — { subtotal, discountAmount, total, couponCode } from the cart slice

function CheckoutOrderSummary({ cartItems, pricing }) {
    const { t, i18n } = useTranslation('checkout')
    const isRTL = i18n.dir() === 'rtl'

    return (
        <div className='flex flex-col gap-2'>
            <p className='text-zinc-400 text-xs font-medium uppercase tracking-widest'>{t('order_summary')}</p>
            <div className='bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl p-4 flex flex-col gap-2 max-h-40 overflow-y-auto'>
                {cartItems.map(item => (
                    <div key={item.product._id} className='flex items-center justify-between gap-3'>
                        <span className='text-zinc-300 text-sm truncate flex-1'>{item.product.title}</span>
                        <span className='text-zinc-500 text-xs flex-shrink-0'>×{item.quantity}</span>
                        <span className='text-white text-sm font-medium flex-shrink-0'>{formatCurrency(item.product.price * item.quantity, isRTL)}</span>
                    </div>
                ))}
            </div>
            <div className='flex justify-between items-center pt-1'>
                <span className='text-zinc-400 text-sm'>{t('subtotal')}</span>
                <span className='text-white text-sm'>{formatCurrency(pricing.subtotal, isRTL)}</span>
            </div>
            {pricing.discountAmount > 0 && (
                <div className='flex justify-between items-center'>
                    <span className='text-zinc-400 text-sm'>{t('discount')} {pricing.couponCode && `(${pricing.couponCode})`}</span>
                    <span className='text-emerald-400 text-sm'>−{formatCurrency(pricing.discountAmount, isRTL)}</span>
                </div>
            )}
            <div className='flex justify-between items-center pt-1'>
                <span className='text-zinc-400 text-sm'>{t('total')}</span>
                <span className='text-emerald-400 text-lg font-bold'>{formatCurrency(pricing.total, isRTL)}</span>
            </div>
        </div>
    )
}

export default CheckoutOrderSummary
