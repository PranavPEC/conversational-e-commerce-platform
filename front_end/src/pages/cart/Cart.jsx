import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { fetchCart, updateCart, removeCartItem, clearEntireCart, applyCoupon, removeCoupon } from '../../redux/reduxActions'
import navigationStrings from '../../constants/navigationStrings/navigationStrings.js'
import CartLoading from './CartLoading.jsx'
import CartEmpty from './CartEmpty.jsx'
import CartHeader from './CartHeader.jsx'
import CartCouponRemovedNotice from './CartCouponRemovedNotice.jsx'
import CartItem from './CartItem.jsx'
import CartSummary from './CartSummary.jsx'

const CheckoutModal = lazy(() => import('../checkout/CheckoutModal.jsx'))

function Cart() {
    const navigate = useNavigate()
    const getProductDetailRoute = (id) => navigationStrings.PRODUCT_DETAIL.replace(':id', id)
    const [showCheckout, setShowCheckout] = useState(false)
    const [couponCode, setCouponCode] = useState('')
    const [couponRemovedNotice, setCouponRemovedNotice] = useState(null)

    const { cartItems, cartLoading, itemLoading, error, pricing, couponLoading, couponError } = useSelector(state => state.cart)

    useEffect(() => {
        fetchCart().then(data => {
            if (data?.couponRemoved) setCouponRemovedNotice(data.couponRemoved)
        }).catch(() => {
            // Intentionally ignored here — cart error state is already rendered inline below.
        })
    }, [])

    const handleQuantityChange = async (productId, currentQty, change) => {
        const newQty = currentQty + change
        if (newQty < 1) {
            try {
                await removeCartItem(productId)
            } catch {
                // Intentionally ignored here — cart error state is already rendered inline below.
            }
            return
        }
        try {
            await updateCart({ productId, quantity: newQty })
        } catch {
            // Intentionally ignored here — cart error state is already rendered inline below.
        }
    }

    const handleRemove = async (productId) => {
        try {
            await removeCartItem(productId)
        } catch {
            // Intentionally ignored here — cart error state is already rendered inline below.
        }
    }
    const handleClearCart = async () => {
        try {
            await clearEntireCart()
        } catch {
            // Intentionally ignored here — cart error state is already rendered inline below.
        }
    }
    const handleApplyCoupon = async (event) => {
        event.preventDefault()
        try {
            await applyCoupon(couponCode)
            setCouponCode('')
            setCouponRemovedNotice(null)
        } catch {
            // Intentionally ignored here — couponError is rendered in the summary.
        }
    }
    const handleRemoveCoupon = async () => {
        try {
            await removeCoupon()
        } catch {
            // Intentionally ignored here — couponError is rendered in the summary.
        }
    }

    if (cartLoading) return <CartLoading />

    if (cartItems.length === 0) {
        return (
            <CartEmpty
                couponRemovedNotice={couponRemovedNotice}
                onBrowse={() => navigate(navigationStrings.PRODUCTS)}
            />
        )
    }

    return (
        <div className='w-full min-h-screen bg-[var(--color-bg)] px-6 py-10'>

            <Suspense fallback={null}>
                {showCheckout && <CheckoutModal onClose={() => setShowCheckout(false)} />}
            </Suspense>

            <CartHeader count={cartItems.length} onClear={handleClearCart} />

            {error && (
                <div className='max-w-3xl mx-auto mb-4'>
                    <p className='text-red-400 text-sm'>{error}</p>
                </div>
            )}
            {couponRemovedNotice && (
                <CartCouponRemovedNotice
                    reason={couponRemovedNotice}
                    onDismiss={() => setCouponRemovedNotice(null)}
                />
            )}

            <div className='max-w-3xl mx-auto flex flex-col gap-4'>

                {cartItems.map((item) => (
                    <CartItem
                        key={item.product._id}
                        item={item}
                        isItemLoading={itemLoading[item.product._id] || false}
                        onView={() => navigate(getProductDetailRoute(item.product._id))}
                        onQuantityChange={(change) => handleQuantityChange(item.product._id, item.quantity, change)}
                        onRemove={() => handleRemove(item.product._id)}
                    />
                ))}

                <CartSummary
                    pricing={pricing}
                    couponInput={couponCode}
                    onCouponInputChange={setCouponCode}
                    couponLoading={couponLoading}
                    couponError={couponError}
                    onApplyCoupon={handleApplyCoupon}
                    onRemoveCoupon={handleRemoveCoupon}
                    onCheckout={() => setShowCheckout(true)}
                    onContinueShopping={() => navigate(navigationStrings.PRODUCTS)}
                />
            </div>
        </div>
    )
}

export default Cart
