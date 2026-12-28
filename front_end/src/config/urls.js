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

// Every REST endpoint lives under /api/v1 on the backend (see back_end/src/routes/index.js).
// Defined ONCE here, so changing the version later is a one-line edit.
// The Socket.io client keeps using SERVER_URL on its own (its path is /socket.io, not /api).
const API_URL = SERVER_URL + "/api/v1"

// ── Auth ──
export const LOGIN_URL = API_URL + "/auth/login"
export const SIGNUP_URL = API_URL + "/auth/signup"
export const GET_USER_DATA_URL = API_URL + "/users/me"
export const LOGOUT_URL = API_URL + "/auth/logout"
export const FORGOT_PASSWORD_URL = API_URL + "/auth/forgot-password";
export const VERIFY_OTP_URL = API_URL + "/auth/verify-otp";
export const RESET_PASSWORD_URL = API_URL + "/auth/reset-password";
// "me" = the logged-in user, so no id is needed (GET_USER_DATA_URL and this one are the same address; GET reads, PATCH edits)
export const UPDATE_USER_URL = API_URL + "/users/me"
export const SOCIAL_AUTH_URL = API_URL + "/auth/social"
export const VERIFY_EMAIL_URL = API_URL + "/auth/verify-email"
export const RESEND_VERIFICATION_URL = API_URL + "/auth/resend-verification"

// ── Products ──
// Third argument is optional pagination/sorting: { page, limit, sort }
//   GET_ALL_PRODUCTS_URL("audio", null, { page: 2, limit: 12 })
//     -> /api/v1/products?category=audio&page=2&limit=12
// Old two-argument calls keep working because the third argument defaults to {}.
export const GET_ALL_PRODUCTS_URL = (category = null, search = null, { page, limit, sort } = {}) => {
    const params = new URLSearchParams()
    if (category) params.set("category", category)
    if (search) params.set("search", search)
    if (page) params.set("page", page)
    if (limit) params.set("limit", limit)
    if (sort) params.set("sort", sort)

    const queryString = params.toString()
    if (!queryString) return API_URL + "/products"
    return API_URL + "/products?" + queryString
}
export const GET_PRODUCT_BY_ID_URL = (id) => API_URL + "/products/" + id

// ── Cart ──
export const GET_CART_URL = API_URL + "/cart"
export const ADD_TO_CART_URL = API_URL + "/cart/items"
export const UPDATE_CART_URL = (productId) => API_URL + "/cart/items/" + productId
export const REMOVE_CART_ITEM_URL = (id) => API_URL + "/cart/items/" + id
export const CLEAR_CART_URL = API_URL + "/cart/items"

// ── Orders ──
export const GET_MY_ORDERS_URL = (page = 1, limit = 10) =>
    API_URL + "/orders?page=" + page + "&limit=" + limit
export const CANCEL_ORDER_URL = (id) => API_URL + "/orders/" + id + "/cancel"
export const GET_ORDER_INVOICE_URL = (id) => API_URL + "/orders/" + id + "/invoice"
export const REQUEST_RETURN_URL = (id) => API_URL + "/orders/" + id + "/return"
export const GET_SELLER_ORDERS_URL = (page = 1, limit = 10) =>
    API_URL + "/seller/orders?page=" + page + "&limit=" + limit
export const UPDATE_ORDER_STATUS_URL = (id) => API_URL + "/orders/" + id + "/status"

// ── Payment ──
export const CREATE_RAZORPAY_ORDER_URL = API_URL + "/payments/orders"
export const VERIFY_PAYMENT_URL = API_URL + "/payments/verify"
export const RELEASE_CHECKOUT_URL = API_URL + "/payments/release"

// ── Seller / Products CRUD ──
export const CREATE_PRODUCT_URL = API_URL + "/products"
export const UPDATE_PRODUCT_URL = (id) => API_URL + "/products/" + id
export const DELETE_PRODUCT_URL = (id) => API_URL + "/products/" + id
export const GET_MY_PRODUCTS_URL = (page = 1, limit = 10) =>
    API_URL + "/seller/products?page=" + page + "&limit=" + limit
export const GET_SELLER_DASHBOARD_URL = API_URL + "/seller/dashboard"
export const SUBMIT_SELLER_KYC_URL = API_URL + "/seller/kyc-documents"

// ── Admin ──
export const GET_ADMIN_DASHBOARD_URL = API_URL + "/admin/dashboard"
export const GET_SELLER_APPLICATIONS_URL = (page = 1, limit = 10) =>
    API_URL + "/admin/sellers?page=" + page + "&limit=" + limit
export const UPDATE_SELLER_STATUS_URL = (id) => API_URL + "/admin/sellers/" + id + "/status"


// ── Addresses ──
export const ADD_ADDRESS_URL = API_URL + "/addresses"
export const GET_MY_ADDRESSES_URL = API_URL + "/addresses"
export const UPDATE_ADDRESS_URL = (id) => API_URL + "/addresses/" + id
export const DELETE_ADDRESS_URL = (id) => API_URL + "/addresses/" + id
export const SET_DEFAULT_ADDRESS_URL = (id) => API_URL + "/addresses/" + id + "/default"

// ── Wishlist ──
export const ADD_TO_WISHLIST_URL = API_URL + "/wishlist/items"
export const GET_MY_WISHLIST_URL = API_URL + "/wishlist"
export const REMOVE_FROM_WISHLIST_URL = (productId) => API_URL + "/wishlist/items/" + productId

// The cart has at most one coupon: PUT sets it, DELETE removes it.
export const APPLY_COUPON_URL = API_URL + "/cart/coupon"
export const REMOVE_COUPON_URL = API_URL + "/cart/coupon"

export const CREATE_COUPON_URL = API_URL + "/coupons"
export const GET_MY_COUPONS_URL = (page = 1, limit = 10) =>
    API_URL + "/coupons?page=" + page + "&limit=" + limit
export const UPDATE_COUPON_STATUS_URL = (id) => API_URL + "/coupons/" + id + "/status"
export const DELETE_COUPON_URL = (id) => API_URL + "/coupons/" + id