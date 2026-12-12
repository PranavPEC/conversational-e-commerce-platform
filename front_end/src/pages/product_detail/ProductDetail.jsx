import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { fetchProductById, addCartItem, fetchUserWishlist, addToWishlist, removeFromWishlist } from '../../redux/reduxActions'
import navigationStrings from '../../constants/navigationStrings/navigationStrings.js'
import ProductDetailLoading from './ProductDetailLoading.jsx'
import ProductDetailNotFound from './ProductDetailNotFound.jsx'
import ProductDetailImage from './ProductDetailImage.jsx'
import ProductDetailInfo from './ProductDetailInfo.jsx'
import ProductDetailPurchase from './ProductDetailPurchase.jsx'

function ProductDetail() {
    const { t } = useTranslation('product')
    const { id } = useParams()
    const navigate = useNavigate()

    const { selectedProduct: product, productLoading } = useSelector(state => state.products)
    const { userData } = useSelector(state => state.auth)
    const { wishlist } = useSelector(state => state.wishlist)

    const [quantity, setQuantity] = useState(1)
    const [adding, setAdding] = useState(false)
    const [feedback, setFeedback] = useState(null)
    const [togglingWishlist, setTogglingWishlist] = useState(false)

    useEffect(() => {
        fetchProductById(id)   // plain call
    }, [id])

    useEffect(() => {
        if (userData) fetchUserWishlist().catch(() => { })
    }, [userData])

    const isWishlisted = useMemo(
        () => wishlist.some(item => item.product?._id === product?._id),
        [wishlist, product]
    )

    const handleAddToCart = async () => {
        if (!userData) {
            navigate(navigationStrings.LOGIN)
            return
        }

        setAdding(true)
        setFeedback(null)

        try {
            await addCartItem({ productId: product._id, quantity })
            setFeedback({ success: true, msg: t('added_to_cart_successfully') })
        } catch (err) {
            setFeedback({ success: false, msg: err.response?.data?.message || t('something_went_wrong') })
        }
        finally {
            setAdding(false)
            setTimeout(() => setFeedback(null), 3000)
        }
    }

    const handleToggleWishlist = async () => {
        if (!userData) {
            navigate(navigationStrings.LOGIN)
            return
        }
        setTogglingWishlist(true)
        try {
            if (isWishlisted) {
                await removeFromWishlist(product._id)
            } else {
                await addToWishlist(product._id)
            }
        } catch {
            // wishlistError is already in Redux if this fails
        } finally {
            setTogglingWishlist(false)
        }
    }

    if (productLoading) return <ProductDetailLoading />

    if (!product) return <ProductDetailNotFound onBack={() => navigate(navigationStrings.PRODUCTS)} />

    return (
        <div className='w-full min-h-screen bg-[var(--color-bg)] px-6 py-10'>

            <button
                onClick={() => navigate(navigationStrings.PRODUCTS)}
                className='text-zinc-400 text-sm hover:text-white transition-colors duration-200 mb-8 flex items-center gap-2 cursor-pointer'
            >
                ← {t('back_to_products')}
            </button>

            <div className='max-w-4xl mx-auto flex flex-col md:flex-row gap-10'>

                <ProductDetailImage
                    product={product}
                    isWishlisted={isWishlisted}
                    togglingWishlist={togglingWishlist}
                    onToggleWishlist={handleToggleWishlist}
                />

                <div className='flex flex-col gap-5 flex-1'>

                    <ProductDetailInfo product={product} />

                    <ProductDetailPurchase
                        product={product}
                        quantity={quantity}
                        onDecrease={() => setQuantity(q => Math.max(1, q - 1))}
                        onIncrease={() => setQuantity(q => Math.min(product.stock, q + 1))}
                        feedback={feedback}
                        adding={adding}
                        onAddToCart={handleAddToCart}
                    />

                </div>
            </div>
        </div>
    )
}

export default ProductDetail
