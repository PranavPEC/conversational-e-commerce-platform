import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
// Props:
//   product            — the selected product ({ image, title, ... })
//   isWishlisted       — true when this product is in the user's wishlist (heart is filled)
//   togglingWishlist   — true while the wishlist request is in flight (disables the heart)
//   onToggleWishlist   — adds/removes the product (defined in ProductDetail.jsx)

function ProductDetailImage({ product, isWishlisted, togglingWishlist, onToggleWishlist }) {
    const { t } = useTranslation('product')
    return (
        <div className='relative w-full md:w-[45%] bg-zinc-800 rounded-2xl overflow-hidden h-80 md:h-auto flex-shrink-0'>
            {product.image ? (
                <img src={product.image} alt={product.title} className='w-full h-full object-cover' />
            ) : (
                <div className='w-full h-full flex items-center justify-center text-zinc-600 text-sm'>{t('no_image')}</div>
            )}

            <button
                onClick={onToggleWishlist}
                disabled={togglingWishlist}
                aria-label={isWishlisted ? t('remove_from_wishlist') : t('add_to_wishlist')}
                className='absolute top-3 right-3 w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-black/60'
            >
                <Heart
                    size={20}
                    className={isWishlisted ? 'text-red-500' : 'text-white'}
                    fill={isWishlisted ? 'currentColor' : 'none'}
                />
            </button>
        </div>
    )
}

export default ProductDetailImage
