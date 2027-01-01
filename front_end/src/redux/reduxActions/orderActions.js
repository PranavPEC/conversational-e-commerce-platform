// src/redux/reduxActions/orderActions.js

import axios from "axios"
import { CREATE_RAZORPAY_ORDER_URL,VERIFY_PAYMENT_URL,RELEASE_CHECKOUT_URL,GET_MY_ORDERS_URL,CANCEL_ORDER_URL,GET_ORDER_INVOICE_URL,REQUEST_RETURN_URL,GET_SELLER_ORDERS_URL,UPDATE_ORDER_STATUS_URL } from "../../config/urls"
import store from "../reduxStore"
import {
    setPendingOrder,
    setPaymentSuccess,
    resetOrder,
    setOrderLoading,
    setOrderError,
    setOrders,
    setOrdersPagination,
    setOrdersLoading,
    setOrdersError,
    updateOrderInList,
    setSellerOrders,
    setSellerOrdersPagination,
    setSellerOrdersLoading,
    setSellerOrdersError,
    updateSellerOrderInList,
} from "../reduxReducers/orderReducers"

const { dispatch } = store

// ── Create Razorpay order ──
// Returns the pendingOrder object that CheckoutModal uses to open Razorpay SDK
export const createRazorpayOrder = async ({ addressId }) => {
    dispatch(setOrderLoading(true))
    dispatch(setOrderError(null))

    try {
        const { data } = await axios.post(
            CREATE_RAZORPAY_ORDER_URL,
            { addressId },
            { withCredentials: true }
        )
        dispatch(setPendingOrder(data.data))
        return data.data
    } catch (error) {
        const msg = error.response?.data?.message || "Failed to create order."
        dispatch(setOrderError(msg))
        throw error
    } finally {
        dispatch(setOrderLoading(false))
    }
}

// ── Verify Razorpay payment signature ──
// Called after Razorpay SDK handler fires with payment proof
export const verifyRazorpayPayment = async ({
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    orderId
}) => {
    dispatch(setOrderLoading(true))
    dispatch(setOrderError(null))

    try {
        const { data } = await axios.post(
            VERIFY_PAYMENT_URL,
            { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId },
            { withCredentials: true }
        )
        dispatch(setPaymentSuccess(true))
        dispatch(setPendingOrder(null))
        return data.data
    } catch (error) {
        const msg = error.response?.data?.message || "Payment verification failed."
        dispatch(setOrderError(msg))
        throw error
    } finally {
        dispatch(setOrderLoading(false))
    }
}

// ── Release the stock held for an unpaid checkout ──
// Called when the buyer closes the payment window without paying.
// Best effort: the server also releases it by itself after the timeout.
export const releaseCheckout = async (razorpayOrderId) => {
    try {
        await axios.post(
            RELEASE_CHECKOUT_URL,
            { razorpay_order_id: razorpayOrderId },
            { withCredentials: true }
        )
    } catch {
        // Intentionally ignored: nothing the buyer can do, and the timeout covers it
    }
}

const ORDERS_PAGE_SIZE = 10

// ── Fetch ONE page of orders for the logged-in user ──
// fetchUserOrders(2) loads page 2 and replaces the list with it.
export const fetchUserOrders = async (page = 1) => {
    dispatch(setOrdersLoading(true))
    dispatch(setOrdersError(null))

    try {
        const { data } = await axios.get(
            GET_MY_ORDERS_URL(page, ORDERS_PAGE_SIZE),
            { withCredentials: true }
        )
        dispatch(setOrders(data.data.orders))
        dispatch(setOrdersPagination(data.data.pagination))
        return data.data.orders
    } catch (error) {
        dispatch(setOrdersError(
            error.response?.data?.message || "Failed to fetch orders."
        ))
        throw error
    } finally {
        dispatch(setOrdersLoading(false))
    }
}

// ── Cancel an order ──
export const cancelOrder = async (orderId) => {
    dispatch(setOrdersError(null))

    try {
        const { data } = await axios.post(
            CANCEL_ORDER_URL(orderId),
            {},
            { withCredentials: true }
        )
        // Patch just this one order in the list — no need to re-fetch all
        dispatch(updateOrderInList(data.data.order))
        return data.data.order
    } catch (error) {
        dispatch(setOrdersError(
            error.response?.data?.message || "Failed to cancel order."
        ))
        throw error
    }
}

// ── Request a return for a delivered order ──
export const requestReturn = async (orderId, reason) => {
    dispatch(setOrdersError(null))

    try {
        const { data } = await axios.post(
            REQUEST_RETURN_URL(orderId),
            { reason },
            { withCredentials: true }
        )
        // Patch just this one order in the list — no need to re-fetch all
        dispatch(updateOrderInList(data.data.order))
        return data.data.order
    } catch (error) {
        dispatch(setOrdersError(
            error.response?.data?.message || "Failed to request return."
        ))
        throw error
    }
}

// ── Reset order state (called when checkout modal closes) ──
export { resetOrder }

// ── Download the invoice PDF of one of the buyer's orders ──
// The server answers with a PDF FILE, not JSON, so the request asks for a "blob" and the
// browser is then told to save it. Nothing goes into Redux: a download changes no app data.
// On failure this throws an Error whose message is safe to show the buyer.

// 'attachment; filename="INV-20261211-A1B2C3.pdf"'  ->  'INV-20261211-A1B2C3.pdf'
// (readable cross-origin because the backend lists Content-Disposition in CORS exposedHeaders)
const getFileNameFromHeader = (header) => {
    const match = /filename="?([^";]+)"?/i.exec(header || "")
    return match ? match[1].replace(/[^\w.-]/g, "_") : null
}

const saveBlobAsFile = (blob, fileName) => {
    const url = URL.createObjectURL(new Blob([blob], { type: "application/pdf" }))
    const link = document.createElement("a")
    link.href = url
    link.download = fileName
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    // Release the memory later — revoking at once can cancel the save in some browsers
    setTimeout(() => URL.revokeObjectURL(url), 10000)
}

// With responseType "blob" even an error body (JSON) arrives as a Blob, so read it as text first
const getInvoiceErrorMessage = async (error) => {
    const data = error.response?.data
    if (data instanceof Blob) {
        try {
            const parsed = JSON.parse(await data.text())
            if (parsed?.message) return parsed.message
        } catch {
            // not JSON — use the default message below
        }
    }
    return "Failed to download invoice."
}

export const downloadInvoice = async (orderId) => {
    try {
        const response = await axios.get(GET_ORDER_INVOICE_URL(orderId), {
            withCredentials: true,
            responseType: "blob",
        })

        const fileName = getFileNameFromHeader(response.headers["content-disposition"])
            || `invoice-${orderId.slice(-6).toUpperCase()}.pdf`
        saveBlobAsFile(response.data, fileName)
    } catch (error) {
        throw new Error(await getInvoiceErrorMessage(error), { cause: error })
    }
}

// ── Fetch ONE page of orders for the logged-in seller ──
// fetchSellerOrders({ page: 2 }) loads page 2. With no page it RELOADS THE CURRENT PAGE, which is
// what the Socket.io "new order" refresh (silent: true) wants: the seller keeps their place
// instead of being thrown back to page 1.
export const fetchSellerOrders = async ({ silent = false, page } = {}) => {
    const targetPage = page ?? store.getState().order.sellerOrdersPagination.page
    if (!silent) dispatch(setSellerOrdersLoading(true))
    dispatch(setSellerOrdersError(null))

    try {
        const { data } = await axios.get(
            GET_SELLER_ORDERS_URL(targetPage, ORDERS_PAGE_SIZE),
            { withCredentials: true }
        )
        dispatch(setSellerOrders(data.data.orders))
        dispatch(setSellerOrdersPagination(data.data.pagination))
        return data.data.orders
    } catch (error) {
        // A failed background refresh shouldn't put an error banner on screen
        if (!silent) {
            dispatch(setSellerOrdersError(
                error.response?.data?.message || "Failed to fetch seller orders."
            ))
        }
        throw error
    } finally {
        if (!silent) dispatch(setSellerOrdersLoading(false))
    }
}

// ── Update an order's status (approve / reject / ship / deliver) ──
export const updateSellerOrderStatus = async (orderId, status) => {
    dispatch(setSellerOrdersError(null))

    try {
        const { data } = await axios.patch(
            UPDATE_ORDER_STATUS_URL(orderId),
            { status },
            { withCredentials: true }
        )
        // Patch just this one order in the list — no need to re-fetch all
        dispatch(updateSellerOrderInList(data.data.order))
        return data.data.order
    } catch (error) {
        dispatch(setSellerOrdersError(
            error.response?.data?.message || "Failed to update order status."
        ))
        throw error
    }
}