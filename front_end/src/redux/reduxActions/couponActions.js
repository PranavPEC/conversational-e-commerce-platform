import axios from "axios"
import { CREATE_COUPON_URL, GET_MY_COUPONS_URL, UPDATE_COUPON_STATUS_URL, DELETE_COUPON_URL } from "../../config/urls"
import store from "../reduxStore"
import {
    setCoupons, setCouponsPagination, updateCouponInList,
    setCouponMgmtLoading, setCouponMgmtError, setCouponMgmtSuccess,
} from "../reduxReducers/couponReducers"

const { dispatch } = store

const COUPONS_PAGE_SIZE = 10

// Loads ONE page of coupons (replaces the table). fetchMyCoupons(2) = page 2.
export const fetchMyCoupons = async (page = 1) => {
    dispatch(setCouponMgmtLoading(true))
    dispatch(setCouponMgmtError(null))
    dispatch(setCouponMgmtSuccess(null))
    try {
        const { data } = await axios.get(GET_MY_COUPONS_URL(page, COUPONS_PAGE_SIZE), { withCredentials: true })
        dispatch(setCoupons(data.data.coupons))
        dispatch(setCouponsPagination(data.data.pagination))
    } catch (error) {
        dispatch(setCouponMgmtError(error.response?.data?.message || "Failed to load coupons."))
        throw error
    } finally {
        dispatch(setCouponMgmtLoading(false))
    }
}

export const createCoupon = async (payload) => {
    dispatch(setCouponMgmtLoading(true))
    dispatch(setCouponMgmtError(null))
    dispatch(setCouponMgmtSuccess(null))
    try {
        const { data } = await axios.post(CREATE_COUPON_URL, payload, { withCredentials: true })
        // Newest coupons sort first, so show page 1. The create already succeeded, so a failed
        // refresh must not turn into a "Failed to create coupon" message.
        await fetchMyCoupons(1).catch(() => {})
        dispatch(setCouponMgmtSuccess("created_success"))
        return data.data.coupon
    } catch (error) {
        dispatch(setCouponMgmtError(error.response?.data?.message || "Failed to create coupon."))
        throw error
    } finally {
        dispatch(setCouponMgmtLoading(false))
    }
}

export const toggleCouponStatus = async ({ id, isActive }) => {
    dispatch(setCouponMgmtLoading(true))
    dispatch(setCouponMgmtError(null))
    dispatch(setCouponMgmtSuccess(null))
    try {
        const { data } = await axios.patch(UPDATE_COUPON_STATUS_URL(id), { isActive }, { withCredentials: true })
        dispatch(updateCouponInList(data.data.coupon))
        dispatch(setCouponMgmtSuccess("updated_success"))
    } catch (error) {
        dispatch(setCouponMgmtError(error.response?.data?.message || "Failed to update coupon."))
        throw error
    } finally {
        dispatch(setCouponMgmtLoading(false))
    }
}

export const deleteCoupon = async (id) => {
    dispatch(setCouponMgmtLoading(true))
    dispatch(setCouponMgmtError(null))
    dispatch(setCouponMgmtSuccess(null))
    try {
        await axios.delete(DELETE_COUPON_URL(id), { withCredentials: true })
        // Re-fetch the current page so the next coupon slides up. If we deleted the ONLY row on
        // page N (N > 1), page N no longer exists: go back one.
        const { coupons, pagination } = store.getState().coupons
        const targetPage = coupons.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page
        await fetchMyCoupons(targetPage).catch(() => {})
        dispatch(setCouponMgmtSuccess("deleted_success"))
    } catch (error) {
        dispatch(setCouponMgmtError(error.response?.data?.message || "Failed to delete coupon."))
        throw error
    } finally {
        dispatch(setCouponMgmtLoading(false))
    }
}