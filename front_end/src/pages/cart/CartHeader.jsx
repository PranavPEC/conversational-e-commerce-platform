import { useTranslation } from 'react-i18next'
// Props:
//   count    — number of distinct items in the cart (cartItems.length from Cart.jsx)
//   onClear  — empties the whole cart (defined in Cart.jsx)

function CartHeader({ count, onClear }) {
    const { t } = useTranslation('cart')
    return (
        <div className='max-w-3xl mx-auto flex items-center justify-between mb-8'>
            <h1 className='text-white text-2xl font-semibold tracking-tight'>
                {t("your_cart")}
                <span className='text-zinc-500 text-base font-normal ml-2'>
                    ({count} {count === 1 ? t("item_singular") : t("item_plural")})
                </span>
            </h1>
            <button
                onClick={onClear}
                className='text-sm text-zinc-500 hover:text-red-400 transition-colors duration-200 cursor-pointer'
            >
                {t("clear_cart")}
            </button>
        </div>
    )
}

export default CartHeader
