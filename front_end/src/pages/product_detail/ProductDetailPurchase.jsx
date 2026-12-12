import { useTranslation } from 'react-i18next'
import PrimaryButton from '../../components/common_components/PrimaryButton.jsx'
// Props:
//   product       — the selected product (stock decides whether the picker and button are active)
//   quantity      — chosen quantity (state lives in ProductDetail.jsx)
//   onDecrease    — quantity − 1 (never below 1)
//   onIncrease    — quantity + 1 (never above stock)
//   feedback      — { success, msg } shown for 3 seconds after adding to cart, or null
//   adding        — true while the add-to-cart request is in flight
//   onAddToCart   — adds the product (defined in ProductDetail.jsx)
//
// Returns a fragment so its children stay direct children of the page's flex column.

function ProductDetailPurchase({ product, quantity, onDecrease, onIncrease, feedback, adding, onAddToCart }) {
    const { t } = useTranslation('product')

    return (
        <>
            {product.stock > 0 && (
                <div className='flex items-center gap-4'>
                    <span className='text-zinc-400 text-sm'>{t('quantity')}</span>
                    <div className='flex items-center gap-3'>
                        <button onClick={onDecrease} className='w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 text-white hover:border-emerald-500 transition-colors duration-200 flex items-center justify-center text-lg'>−</button>
                        <span className='text-white font-medium w-6 text-center'>{quantity}</span>
                        <button onClick={onIncrease} className='w-8 h-8 rounded-lg bg-zinc-800 border border-zinc-700 text-white hover:border-emerald-500 transition-colors duration-200 flex items-center justify-center text-lg'>+</button>
                    </div>
                </div>
            )}

            {feedback && (
                <p className={`text-sm font-medium ${feedback.success ? 'text-emerald-400' : 'text-red-400'}`}>
                    {feedback.msg}
                </p>
            )}

            <PrimaryButton
                onClick={onAddToCart}
                text={t('add_to_cart')}
                LoadingText={t('adding')}
                className='w-full'
                disabled={product.stock === 0 || adding}
                loading={adding}
            />
        </>
    )
}

export default ProductDetailPurchase
