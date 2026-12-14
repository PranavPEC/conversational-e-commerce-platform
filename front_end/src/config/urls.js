// src/utils/urls.js
// All API endpoint URLs in one place
// Pattern from inspiration project's config/urls.ts
//
// Benefits:
// - Change the base URL once → everything updates
// - No hardcoded strings scattered across action files
// - Easy to see all endpoints at a glance
// - If backend renames a route, you fix it in one place

import { SERVER_URL } from "../utils/APIConfig.js"

// ── Auth ──
export const LOGIN_URL = SERVER_URL + "/login"
export const SIGNUP_URL = SERVER_URL + "/signup"
export const GET_USER_DATA_URL = SERVER_URL + "/getuserdata"
export const LOGOUT_URL = SERVER_URL + "/logout"
export const FORGOT_PASSWORD_URL = SERVER_URL + "/forgot-password";
export const VERIFY_OTP_URL = SERVER_URL + "/verify-otp";
export const RESET_PASSWORD_URL = SERVER_URL + "/reset-password";
export const UPDATE_USER_URL = (id) => SERVER_URL + "/update/" + id
export const SOCIAL_AUTH_URL = SERVER_URL + "/social-auth"

// ── Products ──
// Third argument is optional pagination/sorting: { page, limit, sort }
//   GET_ALL_PRODUCTS_URL("audio", null, { page: 2, limit: 12 })
//     -> /product/all?category=audio&page=2&limit=12
// Old two-argument calls keep working because the third argument defaults to {}.
export const GET_ALL_PRODUCTS_URL = (category = null, search = null, { page, limit, sort } = {}) => {
    const params = new URLSearchParams()
    if (category) params.set("category", category)
    if (search) params.set("search", search)
    if (page) params.set("page", page)
    if (limit) params.set("limit", limit)
    if (sort) params.set("sort", sort)

    const queryString = params.toString()
    if (!queryString) return SERVER_URL + "/product/all"
    return SERVER_URL + "/product/all?" + queryString
}
export const GET_PRODUCT_BY_ID_URL = (id) => SERVER_URL + "/product/" + id

// ── Cart ──
export const GET_CART_URL = SERVER_URL + "/cart/"
export const ADD_TO_CART_URL = SERVER_URL + "/cart/add"
export const UPDATE_CART_URL = SERVER_URL + "/cart/update"
export const REMOVE_CART_ITEM_URL = (id) => SERVER_URL + "/cart/remove/" + id
export const CLEAR_CART_URL = SERVER_URL + "/cart/clear"

// ── Orders ──
export const GET_MY_ORDERS_URL = (page = 1, limit = 10) =>
    SERVER_URL + "/order/myorders?page=" + page + "&limit=" + limit
export const CANCEL_ORDER_URL = (id) => SERVER_URL + "/order/cancel/" + id
export const GET_ORDER_INVOICE_URL = (id) => SERVER_URL + "/order/" + id + "/invoice"
export const REQUEST_RETURN_URL = (id) => SERVER_URL + "/order/return/" + id
export const GET_SELLER_ORDERS_URL = (page = 1, limit = 10) =>
    SERVER_URL + "/order/seller/my-orders?page=" + page + "&limit=" + limit
export const UPDATE_ORDER_STATUS_URL = (id) => SERVER_URL + "/order/status/" + id

// ── Payment ──
export const CREATE_RAZORPAY_ORDER_URL = SERVER_URL + "/payment/create-order"
export const VERIFY_PAYMENT_URL = SERVER_URL + "/payment/verify"
export const RELEASE_CHECKOUT_URL = SERVER_URL + "/payment/release"

// ── Seller / Products CRUD ──
export const CREATE_PRODUCT_URL = SERVER_URL + "/product/create"
export const UPDATE_PRODUCT_URL = (id) => SERVER_URL + "/product/update/" + id
export const DELETE_PRODUCT_URL = (id) => SERVER_URL + "/product/delete/" + id
export const GET_MY_PRODUCTS_URL = (page = 1, limit = 10) =>
    SERVER_URL + "/product/my-products?page=" + page + "&limit=" + limit
export const GET_SELLER_DASHBOARD_URL = SERVER_URL + "/seller/dashboard"
export const SUBMIT_SELLER_KYC_URL = SERVER_URL + "/seller/kyc-documents"

// ── Admin ──
export const GET_ADMIN_DASHBOARD_URL = SERVER_URL + "/admin/dashboard"
export const GET_SELLER_APPLICATIONS_URL = (page = 1, limit = 10) =>
    SERVER_URL + "/admin/sellers?page=" + page + "&limit=" + limit
export const UPDATE_SELLER_STATUS_URL = (id) => SERVER_URL + "/admin/sellers/" + id + "/status"


// ── Addresses ──
export const ADD_ADDRESS_URL = SERVER_URL + "/address/add"
export const GET_MY_ADDRESSES_URL = SERVER_URL + "/address/myaddresses"
export const UPDATE_ADDRESS_URL = (id) => SERVER_URL + "/address/update/" + id
export const DELETE_ADDRESS_URL = (id) => SERVER_URL + "/address/delete/" + id
export const SET_DEFAULT_ADDRESS_URL = (id) => SERVER_URL + "/address/set-default/" + id

// ── Wishlist ──
export const ADD_TO_WISHLIST_URL = SERVER_URL + "/wishlist/add"
export const GET_MY_WISHLIST_URL = SERVER_URL + "/wishlist/mywishlist"
export const REMOVE_FROM_WISHLIST_URL = (productId) => SERVER_URL + "/wishlist/remove/" + productId

export const APPLY_COUPON_URL = SERVER_URL + "/cart/apply-coupon"
export const REMOVE_COUPON_URL = SERVER_URL + "/cart/remove-coupon"

export const CREATE_COUPON_URL = SERVER_URL + "/coupon"
export const GET_MY_COUPONS_URL = (page = 1, limit = 10) =>
    SERVER_URL + "/coupon/my-coupons?page=" + page + "&limit=" + limit
export const UPDATE_COUPON_STATUS_URL = (id) => SERVER_URL + "/coupon/" + id + "/status"
export const DELETE_COUPON_URL = (id) => SERVER_URL + "/coupon/" + id