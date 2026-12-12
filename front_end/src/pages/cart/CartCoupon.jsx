import { useTranslation } from 'react-i18next'
// Props:
//   appliedCode   — the coupon code already applied to the cart (pricing.couponCode), or empty
//   inputValue    — current text in the coupon box
//   onInputChange — called with the new text
//   loading       — true while apply/remove is in flight
//   error         — coupon error string from Redux (or null)
//   onApply       — form submit handler (defined in Cart.jsx)
//   onRemove      — removes the applied coupon (defined in Cart.jsx)
//
// Returns a fragment so its children stay direct children of the summary card's flex column.

function CartCoupon({ appliedCode, inputValue, onInputChange, loading, error, onApply, onRemove }) {
    const { t } = useTranslation('cart')
    return (
        <>
            {appliedCode ? (
                <div className='flex items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3'>
                    <span className='text-emerald-300 text-sm font-medium'>{appliedCode}</span>
                    <button
                        type='button'
                        onClick={onRemove}
                        disabled={loading}
                        className='text-sm text-zinc-300 hover:text-white disabled:opacity-50 cursor-pointer'
                    >
                        {t('remove_coupon')}
                    </button>
                </div>
            ) : (
                <form onSubmit={onApply} className='flex flex-col gap-2'>
                    <label htmlFor='coupon-code' className='text-zinc-300 text-sm font-medium'>{t('have_coupon')}</label>
                    <div className='flex gap-2'>
                        <input
                            id='coupon-code'
                            type='text'
                            value={inputValue}
                            onChange={event => onInputChange(event.target.value)}
                            placeholder={t('coupon_code_placeholder')}
                            disabled={loading}
                            className='min-w-0 flex-1 h-11 bg-zinc-800 text-white placeholder-zinc-500 outline-none border border-zinc-700 focus:border-emerald-500 rounded-xl px-4 text-sm disabled:opacity-60'
                        />
                        <button
                            type='submit'
                            disabled={loading || !inputValue.trim()}
                            className='px-4 h-11 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer'
                        >
                            {loading ? t('applying') : t('apply')}
                        </button>
                    </div>
                </form>
            )}
            {error && <p className='text-red-400 text-sm'>{error}</p>}
        </>
    )
}

export default CartCoupon
