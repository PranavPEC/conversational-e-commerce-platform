import { createSlice } from "@reduxjs/toolkit"

const initialState = {
    coupons: [],
    pagination: { page: 1, limit: 10, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    couponLoading: false,
    couponError: null,
    couponSuccess: null,
}

const couponSlice = createSlice({
    name: "coupons",
    initialState,
    reducers: {
        setCoupons: (state, action) => { state.coupons = action.payload },
        setCouponsPagination: (state, action) => { state.pagination = action.payload },
        addCoupon: (state, action) => { state.coupons.unshift(action.payload) },   // no longer used: create re-fetches page 1
        updateCouponInList: (state, action) => {
            const idx = state.coupons.findIndex(c => c._id === action.payload._id)
            if (idx !== -1) state.coupons[idx] = action.payload
        },
        removeCouponFromList: (state, action) => {
            state.coupons = state.coupons.filter(c => c._id !== action.payload)
        },
        setCouponMgmtLoading: (state, action) => { state.couponLoading = action.payload },
        setCouponMgmtError: (state, action) => { state.couponError = action.payload },
        setCouponMgmtSuccess: (state, action) => { state.couponSuccess = action.payload },
        clearCouponMgmtStatus: (state) => {
            state.couponError = null
            state.couponSuccess = null
        },
    },
})

export const {
    setCoupons, setCouponsPagination, addCoupon, updateCouponInList, removeCouponFromList,
    setCouponMgmtLoading, setCouponMgmtError, setCouponMgmtSuccess, clearCouponMgmtStatus,
} = couponSlice.actions
export default couponSlice.reducer