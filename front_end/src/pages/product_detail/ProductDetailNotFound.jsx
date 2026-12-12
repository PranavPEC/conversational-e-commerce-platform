import { useTranslation } from 'react-i18next'
// Props:
//   onBack — navigates to /products (defined in ProductDetail.jsx)

function ProductDetailNotFound({ onBack }) {
    const { t } = useTranslation('product')
    return (
        <div className='w-full min-h-screen bg-[var(--color-bg)] flex flex-col justify-center items-center gap-4'>
            <p className='text-zinc-400 text-sm'>{t('product_not_found')}</p>
            <button onClick={onBack} className='text-emerald-400 text-sm hover:text-emerald-300 transition-colors duration-200'>
                {t('back_to_products')}
            </button>
        </div>
    )
}

export default ProductDetailNotFound
