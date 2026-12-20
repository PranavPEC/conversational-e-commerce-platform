// src/redux/reduxActions/sellerActions.js

import axios from "axios"
import { CREATE_PRODUCT_URL, UPDATE_PRODUCT_URL, DELETE_PRODUCT_URL, GET_MY_PRODUCTS_URL, GET_SELLER_DASHBOARD_URL, SUBMIT_SELLER_KYC_URL } from "../../config/urls"
import store from "../reduxStore"
import { fetchUserData } from "./authActions"
import {
    setSellerProducts as _setSellerProducts,
    setSellerPagination,
    updateSellerProduct,
    setSellerLoading,
    setSellerError,
    setSellerSuccess,
    clearSellerStatus as _clearSellerStatus,
    setSellerDashboardStats,
    setSellerDashboardLoading,
    setSellerDashboardError,
} from "../reduxReducers/sellerReducers"

const { dispatch } = store

const SELLER_PAGE_SIZE = 10

// ── Fetch ONE page of my products (seller's own products only) ──
// fetchMyProducts(3) loads page 3. The table shows exactly that page (it REPLACES the list,
// unlike the shop's infinite scroll which appends).
export const fetchMyProducts = async (page = 1) => {
    dispatch(setSellerLoading(true))
    dispatch(setSellerError(null))

    try {
        const { data } = await axios.get(GET_MY_PRODUCTS_URL(page, SELLER_PAGE_SIZE), { withCredentials: true })
        dispatch(_setSellerProducts(data.data.products))
        dispatch(setSellerPagination(data.data.pagination))
    } catch (error) {
        dispatch(setSellerError(
            error.response?.data?.message || "Failed to load your products."
        ))
        throw error
    } finally {
        dispatch(setSellerLoading(false))
    }
}

// ── Create product ──
export const createProduct = async (formData) => {
    dispatch(setSellerLoading(true))
    dispatch(setSellerError(null))
    dispatch(setSellerSuccess(null))

    try {
        const { data } = await axios.post(
            CREATE_PRODUCT_URL,
            formData,
            { withCredentials: true }
        )
        // New products sort first (newest first), so show page 1. The create itself already
        // succeeded, so a failed refresh must not turn into a "Failed to create" message.
        await fetchMyProducts(1).catch(() => {})
        dispatch(setSellerSuccess("Product created successfully."))
        return data.data.product
    } catch (error) {
        dispatch(setSellerError(
            error.response?.data?.message || "Failed to create product."
        ))
        throw error
    } finally {
        dispatch(setSellerLoading(false))
    }
}

// ── Update product ──
export const updateProduct = async ({ id, formData }) => {
    dispatch(setSellerLoading(true))
    dispatch(setSellerError(null))
    dispatch(setSellerSuccess(null))

    try {
        const { data } = await axios.patch(
            UPDATE_PRODUCT_URL(id),
            formData,
            { withCredentials: true }
        )
        dispatch(updateSellerProduct(data.data.product))
        dispatch(setSellerSuccess("Product updated successfully."))
        return data.data.product
    } catch (error) {
        dispatch(setSellerError(
            error.response?.data?.message || "Failed to update product."
        ))
        throw error
    } finally {
        dispatch(setSellerLoading(false))
    }
}

// ── Delete product ──
export const deleteProduct = async (id) => {
    dispatch(setSellerLoading(true))
    dispatch(setSellerError(null))
    dispatch(setSellerSuccess(null))

    try {
        await axios.delete(
            DELETE_PRODUCT_URL(id),
            { withCredentials: true }
        )
        // Re-fetch the current page so the next product slides up from the following page.
        // If we just deleted the ONLY row on page N (N > 1), page N no longer exists: go back one.
        const { products, pagination } = store.getState().seller
        const targetPage = products.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page
        await fetchMyProducts(targetPage).catch(() => {})
        dispatch(setSellerSuccess("Product deleted successfully."))
        return id
    } catch (error) {
        dispatch(setSellerError(
            error.response?.data?.message || "Failed to delete product."
        ))
        throw error
    } finally {
        dispatch(setSellerLoading(false))
    }
}

export const setSellerProducts = (products) => {
    dispatch(_setSellerProducts(products))
}

export const clearSellerStatus = () => {
    dispatch(_clearSellerStatus())
}

// ── Fetch seller analytics dashboard stats ──
export const fetchSellerDashboardStats = async () => {
    dispatch(setSellerDashboardLoading(true))
    dispatch(setSellerDashboardError(null))

    try {
        const { data } = await axios.get(
            GET_SELLER_DASHBOARD_URL,
            { withCredentials: true }
        )
        dispatch(setSellerDashboardStats(data.data))
        return data.data
    } catch (error) {
        dispatch(setSellerDashboardError(
            error.response?.data?.message || "Failed to fetch seller dashboard stats."
        ))
        throw error
    } finally {
        dispatch(setSellerDashboardLoading(false))
    }
}

export const submitSellerKycDocuments = async (formData) => {
  dispatch(setSellerLoading(true))
  dispatch(setSellerError(null))
  dispatch(setSellerSuccess(null))

  try {
    const { data } = await axios.post(
      SUBMIT_SELLER_KYC_URL,
      formData,
      { withCredentials: true, headers: { 'Content-Type': 'multipart/form-data' } }
    )
    dispatch(setSellerSuccess("KYC documents submitted successfully."))
    await fetchUserData() // refreshes userData.sellerDocuments in the auth slice
    return data.data
  } catch (error) {
    dispatch(setSellerError(
      error.response?.data?.message || "Failed to submit documents."
    ))
    throw error
  } finally {
    dispatch(setSellerLoading(false))
  }
}