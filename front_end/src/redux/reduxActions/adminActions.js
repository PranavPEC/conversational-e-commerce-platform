// src/redux/reduxActions/adminActions.js

import axios from "axios"
import { GET_ADMIN_DASHBOARD_URL, GET_SELLER_APPLICATIONS_URL, UPDATE_SELLER_STATUS_URL } from "../../config/urls"
import store from "../reduxStore"
import {
    setDashboardStats,
    setDashboardLoading,
    setDashboardError,
    setSellerApplications,
    setSellerApplicationsPagination,
    setSellerApplicationsLoading,
    setSellerApplicationsError,
    updateSellerApplicationInList,
} from "../reduxReducers/adminReducers"

const { dispatch } = store

// ── Fetch platform-wide dashboard stats for admins ──
export const fetchDashboardStats = async () => {
    dispatch(setDashboardLoading(true))
    dispatch(setDashboardError(null))

    try {
        const { data } = await axios.get(
            GET_ADMIN_DASHBOARD_URL,
            { withCredentials: true }
        )
        dispatch(setDashboardStats(data.data))
        return data.data
    } catch (error) {
        dispatch(setDashboardError(
            error.response?.data?.message || "Failed to fetch dashboard stats."
        ))
        throw error
    } finally {
        dispatch(setDashboardLoading(false))
    }
}

const APPLICATIONS_PAGE_SIZE = 10

// ── Fetch ONE page of seller applications for admins ──
// fetchSellerApplications({ page: 2 }) loads page 2. With no page it RELOADS THE CURRENT PAGE, which is
// what the Socket.io live refresh (silent: true) wants: the admin keeps their place.
export const fetchSellerApplications = async ({ silent = false, page } = {}) => {
    const targetPage = page ?? store.getState().admin.sellerApplicationsPagination.page
    if (!silent) dispatch(setSellerApplicationsLoading(true))
    dispatch(setSellerApplicationsError(null))

    try {
        const { data } = await axios.get(
            GET_SELLER_APPLICATIONS_URL(targetPage, APPLICATIONS_PAGE_SIZE),
            { withCredentials: true }
        )
        dispatch(setSellerApplications(data.data.sellers))
        dispatch(setSellerApplicationsPagination(data.data.pagination))
        return data.data.sellers
    } catch (error) {
        // A failed background refresh shouldn't put an error banner on screen
        if (!silent) {
            dispatch(setSellerApplicationsError(
                error.response?.data?.message || "Failed to fetch seller applications."
            ))
        }
        throw error
    } finally {
        if (!silent) dispatch(setSellerApplicationsLoading(false))
    }
}

// ── Update seller application status ──
export const updateSellerApplicationStatus = async (sellerId, status) => {
    dispatch(setSellerApplicationsError(null))

    try {
        const { data } = await axios.patch(
            UPDATE_SELLER_STATUS_URL(sellerId),
            { status },
            { withCredentials: true }
        )
        dispatch(updateSellerApplicationInList(data.data.seller))
        return data.data.seller
    } catch (error) {
        dispatch(setSellerApplicationsError(
            error.response?.data?.message || "Failed to update seller status."
        ))
        throw error
    }
}
