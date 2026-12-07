// src/redux/reduxReducers/sellerReducers.js

import { createSlice } from "@reduxjs/toolkit"

const initialState = {
    products: [],
    // Numbered pagination for the seller's product table (current page + totals from the server)
    pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    sellerLoading: false,
    sellerError: null,
    sellerSuccess: null,
    dashboardStats: null,
    dashboardLoading: false,
    dashboardError: null,
}

const sellerSlice = createSlice({
    name: "seller",
    initialState,

    reducers: {
        setSellerProducts: (state, action) => {
            state.products = action.payload
        },

        setSellerPagination: (state, action) => {
            state.pagination = action.payload
        },

        // (Create / delete now re-fetch the current page instead — see sellerActions.js —
        // because with pages, adding or removing one item shifts every later page.)
        // Called after create — new product added to top of list
        addSellerProduct: (state, action) => {
            state.products.unshift(action.payload)
        },

        // Called after update — find by _id and replace in place
        updateSellerProduct: (state, action) => {
            const idx = state.products.findIndex(p => p._id === action.payload._id)
            if (idx !== -1) state.products[idx] = action.payload
        },

        // Called after delete — filter out by id
        removeSellerProduct: (state, action) => {
            state.products = state.products.filter(p => p._id !== action.payload)
        },

        setSellerLoading: (state, action) => {
            state.sellerLoading = action.payload
        },

        setSellerError: (state, action) => {
            state.sellerError = action.payload
        },

        setSellerSuccess: (state, action) => {
            state.sellerSuccess = action.payload
        },

        clearSellerStatus: (state) => {
            state.sellerError = null
            state.sellerSuccess = null
        },

        setSellerDashboardStats: (state, action) => {
            state.dashboardStats = action.payload
        },

        setSellerDashboardLoading: (state, action) => {
            state.dashboardLoading = action.payload
        },

        setSellerDashboardError: (state, action) => {
            state.dashboardError = action.payload
        },
        patchSellerProductStock: (state, action) => {
    const { productId, stock } = action.payload
    const product = state.products.find(p => p._id === productId)
    if (product) product.stock = stock
},
    },
})

export const {
    setSellerProducts,
    setSellerPagination,
    addSellerProduct,
    updateSellerProduct,
    removeSellerProduct,
    setSellerLoading,
    setSellerError,
    setSellerSuccess,
    clearSellerStatus,
    setSellerDashboardStats,
    setSellerDashboardLoading,
    setSellerDashboardError,
    patchSellerProductStock,
} = sellerSlice.actions

export default sellerSlice.reducer