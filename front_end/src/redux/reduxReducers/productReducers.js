// src/redux/reduxReducers/productReducers.js
//
// OLD: productSlice.js had extraReducers listening for
//      fetchProducts.pending / fulfilled / rejected
//      fetchProductById.pending / fulfilled / rejected
//
// NEW: No extraReducers at all.
//      productActions.js dispatches these reducer actions directly
//      after each API call succeeds or fails.
//      The reducer is a pure, dumb state container — nothing async here.

import { createSlice } from "@reduxjs/toolkit"

const initialState = {
    products: [],
    selectedProduct: null,
    productsLoading: false,   // FIRST page of the listing (replaces the whole grid with a spinner)
    productLoading: false,    // for single product detail page
    error: null,

    // ── Pagination / infinite scroll (ProductListing) ──
    // `pagination` mirrors what the backend returns. `page` is the LAST page we loaded,
    // so the next request is page + 1.
    pagination: { page: 0, limit: 12, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    // ── Remembering the list for the Back button ──
    // listKey = which category/search the stored list belongs to ("audio|" or "|phone").
    // listScrollY = how far down the page the shopper had scrolled when they left.
    listKey: null,
    listScrollY: 0,
    productsLoadingMore: false,   // a LATER page is loading (grid stays, skeletons appear below)
    loadMoreError: false,         // a later page failed -> stop auto-loading, show Retry

    // ── Home page rails ──
    // Home only needs 8 products per rail, so it asks the server for exactly those
    // (sorted on the server) instead of downloading the whole catalogue.
    homeProducts: { featured: [], newest: [], deals: [] },
    homeLoading: false,
}

const productSlice = createSlice({
    name: "products",
    initialState,

    reducers: {
        // Called after fetchProducts API succeeds
        // (all products or category/search-filtered results)
        setProducts: (state, action) => {
            state.products = action.payload
        },

        // Called after fetchProductById API succeeds
        setSelectedProduct: (state, action) => {
            state.selectedProduct = action.payload
        },

        // Infinite scroll: ADD the next page to the end of the list.
        // Skips any _id we already have. With skip/limit pagination, a product added
        // (or removed) while the shopper scrolls shifts the pages by one and the same
        // product can show up twice. A duplicate key would also warn in React.
        appendProducts: (state, action) => {
            const existingIds = new Set(state.products.map(p => p._id))
            for (const product of action.payload) {
                if (!existingIds.has(product._id)) state.products.push(product)
            }
        },

        setProductsPagination: (state, action) => {
            state.pagination = action.payload
        },

        setListKey: (state, action) => {
            state.listKey = action.payload
        },

        setListScrollY: (state, action) => {
            state.listScrollY = action.payload
        },

        setProductsLoadingMore: (state, action) => {
            state.productsLoadingMore = action.payload
        },

        setLoadMoreError: (state, action) => {
            state.loadMoreError = action.payload
        },

        setHomeProducts: (state, action) => {
            state.homeProducts = action.payload
        },

        setHomeLoading: (state, action) => {
            state.homeLoading = action.payload
        },

        // Called when user leaves ProductDetail page
        clearSelectedProduct: (state) => {
            state.selectedProduct = null
        },

        // Separate loading flags for list vs detail
        // So ProductListing spinner doesn't affect ProductDetail and vice versa
        setProductsLoading: (state, action) => {
            state.productsLoading = action.payload
        },

        setProductLoading: (state, action) => {
            state.productLoading = action.payload
        },

        setProductsError: (state, action) => {
            state.error = action.payload
        },
        updateProductStock: (state, action) => {
            const { productId, stock } = action.payload
            const product = state.products.find(p => p._id === productId)
            if (product) product.stock = stock
            if (state.selectedProduct?._id === productId) state.selectedProduct.stock = stock

            // The same product can also sit in the Home rails — keep those live too
            for (const list of Object.values(state.homeProducts)) {
                const homeProduct = list.find(p => p._id === productId)
                if (homeProduct) homeProduct.stock = stock
            }
        },
    },
    // ← No extraReducers. That's the entire point of this architecture.
})

export const {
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
    clearSelectedProduct,
    setProductsLoading,
    setProductLoading,
    setProductsError,
    updateProductStock,
} = productSlice.actions

export default productSlice.reducer