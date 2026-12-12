import { useTranslation } from 'react-i18next'
import { formatCurrency } from '../../utils/CommonFunctions.js'
// Props:
//   product — the selected product ({ title, seller, description, price, stock })
//
// Returns a fragment so its children stay direct children of the page's flex column.

function ProductDetailInfo({ product }) {
    const { t, i18n } = useTranslation('product')
    const isRTL = i18n.dir() === 'rtl'

    return (
        <>
            <div className='flex flex-col gap-2'>
                <h1 className='text-white text-2xl font-semibold tracking-tight'>{product.title}</h1>
                {product.seller?.name && (
                    <p className='text-zinc-500 text-xs'>
                        {t('sold_by', { name: product.seller.name })}
                    </p>
                )}
                <p className='text-zinc-400 text-sm leading-relaxed'>{product.description}</p>
            </div>

            <span className='text-emerald-400 text-3xl font-bold'>{formatCurrency(product.price, isRTL)}</span>

            {product.stock === 0 ? (
                <span className='text-red-400 text-sm font-medium'>{t('out_of_stock')}</span>
            ) : (
                <span className='text-zinc-500 text-sm'>{product.stock} {t('items_in_stock')}</span>
            )}

            <div className='h-px bg-zinc-800 w-full' />
        </>
    )
}

export default ProductDetailInfo
