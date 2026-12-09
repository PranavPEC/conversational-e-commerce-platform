// src/redux/reduxActions/productActions.js
//
// OLD: createAsyncThunk handled pending/fulfilled/rejected automatically
//
// NEW: Plain async functions.
//      We call dispatch() ourselves at exactly the right moment.
//      This gives us full control over loading states, error handling,
//      and what happens between API call and state update.

import axios from "axios"
import { GET_ALL_PRODUCTS_URL, GET_PRODUCT_BY_ID_URL } from "../../config/urls"
import store from "../reduxStore"
import {
    setProducts,
    appendProducts,
    setProductsPagination,
    setProductsLoadingMore,
    setListKey,
    setListScrollY,
    setLoadMoreError,
    setHomeProducts,
    setHomeLoading,
    setSelectedProduct,
    setProductsLoading,
    setProductLoading,
    setProductsError,
} from "../reduxReducers/productReducers"

const { dispatch } = store

// How many products one "page" of the listing holds.
const PRODUCTS_PAGE_SIZE = 12

// ── Stale-response guard ──
// Every time the listing starts over (new category / new search) we bump this number.
// A response that comes back carrying an OLD number belongs to a list the shopper has
// already left, so we throw it away. Without this, a slow "page 2 of Audio" response
// could land after the shopper switched to Fashion and put Audio products in the
// Fashion list.
let latestListRequest = 0

// Called by ProductListing when the shopper leaves the page, so Back can scroll to the same spot.
export const saveListScroll = (y) => dispatch(setListScrollY(y))

// A short text id for "which list is this?" — category + search. ProductListing compares it
// with the one stored in Redux to know whether the cached list can be reused on Back.
export const productListKey = (category, search) => `${category || ""}|${search || ""}`

// ── Fetch products (FIRST page — starts the list over) ──
// Used by: ProductListing.jsx -> fetchProducts(category, search)
// Replaces whatever is in the list with page 1, then fetchMoreProducts() appends the rest.
export const fetchProducts = async (category = null, search = null) => {
    const requestId = ++latestListRequest   // anything still in flight is now stale

    dispatch(setProductsLoading(true))
    dispatch(setProductsLoadingMore(false))
    dispatch(setLoadMoreError(false))
    dispatch(setProductsError(null))

    try {
        const { data } = await axios.get(
            GET_ALL_PRODUCTS_URL(category, search, { page: 1, limit: PRODUCTS_PAGE_SIZE })
        )
        if (requestId !== latestListRequest) return   // a newer request owns the state now

        dispatch(setProducts(data.data.products))
        dispatch(setProductsPagination(data.data.pagination))
        dispatch(setListKey(productListKey(category, search)))   // remember what this list is
        return data.data.products
    } catch (error) {
        if (requestId !== latestListRequest) return
        dispatch(setProductsError(
            error.response?.data?.message || "Failed to fetch products"
        ))
        throw error
    } finally {
        // finally always runs — but only the newest request may switch loading off
        if (requestId === latestListRequest) dispatch(setProductsLoading(false))
    }
}

// ── Fetch the NEXT page and append it (infinite scroll) ──
// Used by: ProductListing.jsx via the useInfiniteScroll hook.
// Safe to call as often as the scroll observer likes: it does nothing while a page is
// already loading or when the server has said there are no more pages.
export const fetchMoreProducts = async (category = null, search = null) => {
    const { pagination, productsLoading, productsLoadingMore } = store.getState().products
    if (productsLoading || productsLoadingMore || !pagination.hasNextPage) return

    const requestId = latestListRequest   // NOT incremented: appending is not "starting over"

    dispatch(setProductsLoadingMore(true))   // synchronous, so a second call sees it and returns
    dispatch(setLoadMoreError(false))

    try {
        const { data } = await axios.get(
            GET_ALL_PRODUCTS_URL(category, search, { page: pagination.page + 1, limit: pagination.limit })
        )
        if (requestId !== latestListRequest) return

        dispatch(appendProducts(data.data.products))
        dispatch(setProductsPagination(data.data.pagination))
    } catch {
        if (requestId !== latestListRequest) return
        // Don't retry by ourselves: the sentinel is still on screen and would fire again
        // in a loop. We stop and let the shopper press "Try again".
        dispatch(setLoadMoreError(true))
    } finally {
        if (requestId === latestListRequest) dispatch(setProductsLoadingMore(false))
    }
}

// ── Fetch the three Home rails ──
// Used by: Home.jsx
// Three small requests (8 products each) run in parallel. The SERVER does the sorting,
// so Home no longer downloads the whole catalogue just to show 24 cards.
//   featured -> oldest 8  (same products the old `products.slice(0, 8)` showed)
//   newest   -> newest 8  (New Arrivals + hero showcase)
//   deals    -> cheapest 8
export const fetchHomeProducts = async () => {
    dispatch(setHomeLoading(true))
    dispatch(setProductsError(null))

    try {
        const [featured, newest, deals] = await Promise.all([
            axios.get(GET_ALL_PRODUCTS_URL(null, null, { limit: 8, sort: "oldest" })),
            axios.get(GET_ALL_PRODUCTS_URL(null, null, { limit: 8, sort: "newest" })),
            axios.get(GET_ALL_PRODUCTS_URL(null, null, { limit: 8, sort: "price_asc" })),
        ])
        dispatch(setHomeProducts({
            featured: featured.data.data.products,
            newest: newest.data.data.products,
            deals: deals.data.data.products,
        }))
    } catch (error) {
        dispatch(setProductsError(
            error.response?.data?.message || "Failed to fetch products"
        ))
        throw error
    } finally {
        dispatch(setHomeLoading(false))
    }
}

// ── Fetch single product by ID ──
// Used by: ProductDetail.jsx
export const fetchProductById = async (id) => {
    dispatch(setProductLoading(true))
    dispatch(setProductsError(null))

    try {
        const { data } = await axios.get(GET_PRODUCT_BY_ID_URL(id))
        dispatch(setSelectedProduct(data.data.product))
        return data.data.product
    } catch (error) {
        dispatch(setProductsError(
            error.response?.data?.message || "Failed to fetch product"
        ))
        throw error
    } finally {
        dispatch(setProductLoading(false))
    }
}
