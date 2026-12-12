import { Heart } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatCurrency } from '../../utils/CommonFunctions.js'
// Props:
//   product            — one product ({ _id, title, description, price, image, stock })
//   isWishlisted       — true when the product is in the user's wishlist (heart is filled)
//   isToggling         — true while THIS product's wishlist request is in flight
//   onOpen             — opens the product detail page
//   onToggleWishlist   — called with the click event (so the parent can stop it opening the card)

function ProductCard({ product, isWishlisted, isToggling, onOpen, onToggleWishlist }) {
  const { t, i18n } = useTranslation('product')
  const isRTL = i18n.dir() === 'rtl'

  return (
    <div
      onClick={onOpen}
      className='relative bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden cursor-pointer hover:border-emerald-500 transition-colors duration-200 flex flex-col'
    >
      <button
        onClick={onToggleWishlist}
        disabled={isToggling}
        aria-label={isWishlisted ? t('remove_from_wishlist') : t('add_to_wishlist')}
        className='absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:bg-black/60'
      >
        <Heart
          size={16}
          className={isWishlisted ? 'text-red-500' : 'text-white'}
          fill={isWishlisted ? 'currentColor' : 'none'}
        />
      </button>

      <div className='w-full h-48 overflow-hidden bg-zinc-800'>
        {product.image ? (
          <img src={product.image} alt={product.title} loading='lazy' decoding='async' className='w-full h-full object-cover' />
        ) : (
          <div className='w-full h-full flex items-center justify-center text-zinc-600 text-sm'>
            {t('no_image')}
          </div>
        )}
      </div>

      <div className='p-4 flex flex-col gap-2 flex-1'>
        <h2 className='text-white text-sm font-medium leading-tight'>{product.title}</h2>
        <p className='text-zinc-400 text-xs line-clamp-2'>{product.description}</p>

        <div className='mt-auto pt-3 flex items-center justify-between'>
          <span className='text-emerald-400 font-semibold text-sm'>
            {formatCurrency(product.price, isRTL)}
          </span>
          {product.stock === 0 ? (
            <span className='text-xs text-red-400 font-medium'>{t('out_of_stock')}</span>
          ) : (
            <span className='text-xs text-zinc-500'>{product.stock} {t('left')}</span>
          )}
        </div>
      </div>
    </div>
  )
}

export default ProductCard
