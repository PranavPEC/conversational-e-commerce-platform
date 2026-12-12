import { useTranslation } from 'react-i18next'
// No props — plain loading screen
// Shown while productLoading is true in ProductDetail.jsx

function ProductDetailLoading() {
    const { t } = useTranslation('product')
    return (
        <div className='w-full min-h-screen bg-[var(--color-bg)] flex justify-center items-center'>
            <p className='text-zinc-400 text-sm'>{t('loading_product')}</p>
        </div>
    )
}

export default ProductDetailLoading
