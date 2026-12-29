import { useState, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import {useTranslation} from "react-i18next"
import { X, ArrowRight, Loader, AlertCircle } from 'lucide-react'
import {
    createRazorpayOrder,
    verifyRazorpayPayment,
    releaseCheckout,
    resetOrder,
    fetchUserAddresses,
    fetchCart,
} from '../../redux/reduxActions'
import { formatCurrency } from '../../utils/CommonFunctions.js'
import CheckoutSuccess from './CheckoutSuccess.jsx'
import CheckoutOrderSummary from './CheckoutOrderSummary.jsx'
import CheckoutAddressSelect from './CheckoutAddressSelect.jsx'
import CheckoutCouponNotice from './CheckoutCouponNotice.jsx'

function CheckoutModal({ onClose }) {
    const { t, i18n } = useTranslation('checkout')
    const isRTL = i18n.dir() === 'rtl'
    const [selectedAddressId, setSelectedAddressId] = useState(null)
    const [couponRemovedNotice, setCouponRemovedNotice] = useState(null)
    const [checkoutReady, setCheckoutReady] = useState(false)
    const [sdkMissing, setSdkMissing] = useState(false)
    const [unconfirmedPaymentId, setUnconfirmedPaymentId] = useState(null)
    // True once Razorpay reports a payment. From then on the held stock must never be released.
    const paymentStartedRef = useRef(false)
    const { addresses, addressesLoading, addressesError } = useSelector(state => state.address)

    // New state keys from orderReducers — orderLoading/orderError instead of loading/error
    const { pendingOrder, orderLoading, orderError, paymentSuccess } = useSelector(state => state.order)
    const { cartItems, pricing } = useSelector(state => state.cart)

    const handleClose = () => {
        // Left before paying (for example at the coupon notice): free the held stock
        if (pendingOrder && !paymentSuccess && !paymentStartedRef.current) releaseCheckout(pendingOrder.razorpayOrderId)
        resetOrder()   // plain call — no dispatch()
        onClose()
    }

    const handleProceedToPayment = async () => {
        if (!selectedAddressId) return
        // Razorpay's script can be blocked (ad blocker, bad network). Stop before any stock is reserved.
        if (!window.Razorpay) {
            setSdkMissing(true)
            return
        }
        try {
            const result = await createRazorpayOrder({ addressId: selectedAddressId })
            if (result?.couponRemoved) {
                setCouponRemovedNotice(result.couponRemoved)
                await fetchCart()
            } else {
                setCheckoutReady(true)
            }
        } catch {
            // Intentionally ignored here — orderError is already rendered in this modal.
        }
    }

    // Ensure addresses are available when checkout opens.
    useEffect(() => {
        fetchUserAddresses().catch(() => {
            // Intentionally ignored here — addressesError / orderError are already rendered in this modal.
        })
    }, [])

    // Auto-select default address (or first address) once list is loaded.
    useEffect(() => {
        if (!addresses || addresses.length === 0) {
            setSelectedAddressId(null)
            return
        }
        const defaultAddress = addresses.find(addr => addr.isDefault) || addresses[0]
        setSelectedAddressId(defaultAddress._id)
    }, [addresses])

    // Open Razorpay SDK when pendingOrder is set
    useEffect(() => {
        if (!pendingOrder || !checkoutReady) return

        paymentStartedRef.current = false

        const options = {
            key: pendingOrder.keyId,
            amount: pendingOrder.amount,
            currency: pendingOrder.currency,
            name: "ShopAI",
            description: "Order Payment",
            order_id: pendingOrder.razorpayOrderId,

            handler: function (response) {
                paymentStartedRef.current = true
                verifyRazorpayPayment({
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    orderId: pendingOrder.orderId
                }).catch(() => {
                    // The buyer may already be charged, so warn them not to pay a second time
                    setUnconfirmedPaymentId(response.razorpay_payment_id)
                })
            },

            prefill: { name: "", email: "", contact: "" },
            theme: { color: "#10b981" },
            modal: {
                ondismiss: () => {
                    // Closed without paying: give the held stock back right away
                    if (!paymentStartedRef.current) releaseCheckout(pendingOrder.razorpayOrderId)
                    resetOrder()   // plain call
                }
            }
        }

        const rzp = new window.Razorpay(options)
        rzp.open()
    }, [pendingOrder, checkoutReady])

    // Reset stale paymentSuccess on mount
    useEffect(() => {
        resetOrder()
    }, [])

    // Clear cart after successful payment
    useEffect(() => {
        if (paymentSuccess) {
            fetchCart()   // plain call
        }
    }, [paymentSuccess])

    // ── Success screen ──
    if (paymentSuccess) return <CheckoutSuccess onClose={handleClose} />

    // ── Address + summary ──
    return (
        <div className='fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 px-4'>
            <div className='bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md flex flex-col'>

                <div className='flex items-center justify-between p-6 border-b border-zinc-800'>
                    <h2 className='text-white text-lg font-bold tracking-tight'>{t('checkout')}</h2>
                    <button onClick={handleClose} className='text-zinc-500 hover:text-white transition-colors duration-200 cursor-pointer'>
                        <X size={18} />
                    </button>
                </div>

                <div className='p-6 flex flex-col gap-5'>

                    <CheckoutOrderSummary cartItems={cartItems} pricing={pricing} />

                    <CheckoutAddressSelect
                        addresses={addresses}
                        selectedAddressId={selectedAddressId}
                        onChange={setSelectedAddressId}
                        loading={addressesLoading}
                        error={addressesError}
                    />

                    {sdkMissing && (
                        <div role='alert' className='flex items-center gap-2 bg-red-500 bg-opacity-10 border border-red-500 border-opacity-30 rounded-xl px-4 py-3'>
                            <AlertCircle size={15} className='text-red-400 flex-shrink-0' />
                            <p className='text-white text-sm'>{t('payment_unavailable')}</p>
                        </div>
                    )}
                    {unconfirmedPaymentId && (
                        <div role='alert' className='flex items-center gap-2 bg-red-500 bg-opacity-10 border border-red-500 border-opacity-30 rounded-xl px-4 py-3'>
                            <AlertCircle size={15} className='text-red-400 flex-shrink-0' />
                            <p className='text-white text-sm break-all'>{t('payment_unconfirmed', { paymentId: unconfirmedPaymentId })}</p>
                        </div>
                    )}
                    {orderError && !unconfirmedPaymentId && (
                        <div className='flex items-center gap-2 bg-red-500 bg-opacity-10 border border-red-500 border-opacity-30 rounded-xl px-4 py-3'>
                            <AlertCircle size={15} className='text-red-400 flex-shrink-0' />
                            <p className='text-white text-sm'>{orderError}</p>
                        </div>
                    )}
                    {couponRemovedNotice && (
                        <CheckoutCouponNotice
                            reason={couponRemovedNotice}
                            onContinue={() => {
                                setCouponRemovedNotice(null)
                                setCheckoutReady(true)
                            }}
                        />
                    )}

                    <button
                        onClick={handleProceedToPayment}
                        disabled={orderLoading || !selectedAddressId || !!couponRemovedNotice || !!unconfirmedPaymentId}
                        className='w-full h-12 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-zinc-950 font-semibold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors duration-200 cursor-pointer'
                    >
                        {orderLoading ? (
                            <><Loader size={16} className='animate-spin' />{t('processing')}</>
                        ) : (
                            <>{t('pay')} {formatCurrency(pricing.total, isRTL)} <ArrowRight size={16} /></>
                        )}
                    </button>

                    <p className='text-zinc-600 text-xs text-center'>{t('razorpay_secure')}</p>
                </div>
            </div>
        </div>
    )
}

export default CheckoutModal