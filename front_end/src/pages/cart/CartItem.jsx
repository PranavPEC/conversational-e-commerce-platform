import { Loader } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatCurrency } from '../../utils/CommonFunctions.js'
// Props:
//   item              — one cart line: { product: {_id, title, price, image}, quantity }
//   isItemLoading     — true while THIS line's request is in flight (disables its buttons)
//   onView            — opens the product detail page
//   onQuantityChange  — called with -1 or +1 (Cart.jsx removes the line when it would drop below 1)
//   onRemove          — removes this line from the cart

function CartItem({ item, isItemLoading, onView, onQuantityChange, onRemove }) {
    const { t, i18n } = useTranslation('cart')
    const isRTL = i18n.dir() === 'rtl'

    return (
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex gap-4 items-center'>

            <div
                onClick={onView}
                className='w-20 h-20 rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0 cursor-pointer'
            >
                {item.product.image ? (
                    <img src={item.product.image} alt={item.product.title} loading='lazy' decoding='async' className='w-full h-full object-cover' />
                ) : (
                    <div className='w-full h-full flex items-center justify-center text-zinc-600 text-xs'>{t("no_image")}</div>
                )}
            </div>

            <div className='flex-1 flex flex-col gap-1'>
                <h2
                    onClick={onView}
                    className='text-white text-sm font-medium cursor-pointer hover:text-emerald-400 transition-colors duration-200'
                >
                    {item.product.title}
                </h2>
                <p className='text-emerald-400 text-sm font-semibold'>{formatCurrency(item.product.price, isRTL)}</p>
            </div>

            <div className='flex items-center gap-3'>
                <button
                    onClick={() => onQuantityChange(-1)}
                    disabled={isItemLoading}
                    className='w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 text-white hover:border-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center'
                >
                    {isItemLoading ? <Loader size={10} className='animate-spin' /> : '-'}
                </button>
                <span className='text-white font-medium w-5 text-center text-sm'>{item.quantity}</span>
                <button
                    onClick={() => onQuantityChange(+1)}
                    disabled={isItemLoading}
                    className='w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 text-white hover:border-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200 flex items-center justify-center'
                >
                    {isItemLoading ? <Loader size={10} className='animate-spin' /> : '+'}
                </button>
            </div>

            <div className='w-24 text-right'>
                <p className='text-white text-sm font-semibold'>{formatCurrency(item.product.price * item.quantity, isRTL)}</p>
            </div>

            <button
                onClick={onRemove}
                disabled={isItemLoading}
                className='text-zinc-600 hover:text-red-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-200 text-lg ml-2 cursor-pointer'
            >
                ✕
            </button>
        </div>
    )
}

export default CartItem
