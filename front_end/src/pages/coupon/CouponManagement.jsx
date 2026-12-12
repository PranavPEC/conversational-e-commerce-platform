import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useTranslation } from 'react-i18next'
import {
    createCoupon,
    deleteCoupon,
    fetchMyCoupons,
    toggleCouponStatus,
} from '../../redux/reduxActions/couponActions.js'
import CouponForm from './CouponForm.jsx'
import CouponTable from './CouponTable.jsx'

const EMPTY_FORM = {
    code: '',
    discountPercent: '',
    maxDiscountAmount: '',
    minCartValue: '',
    expiryDate: '',
    usageLimit: '',
}

function CouponManagement({ adminView = false }) {
    const { t } = useTranslation('coupon')
    const { coupons, couponLoading, couponError, couponSuccess, pagination } = useSelector(state => state.coupons)
    const [form, setForm] = useState(EMPTY_FORM)

    useEffect(() => {
        fetchMyCoupons(1).catch(() => {
            // The request error is rendered from coupon management state below.
        })
    }, [])

    const handlePageChange = (page) => {
        fetchMyCoupons(page).catch(() => {})
    }

    const handleFieldChange = (name, value) => {
        setForm(current => ({ ...current, [name]: value }))
    }

    const handleSubmit = async (event) => {
        event.preventDefault()
        const payload = {
            code: form.code.trim().toUpperCase(),
            discountPercent: Number(form.discountPercent),
        }
        if (form.maxDiscountAmount !== '') payload.maxDiscountAmount = Number(form.maxDiscountAmount)
        if (form.minCartValue !== '') payload.minCartValue = Number(form.minCartValue)
        if (form.expiryDate) payload.expiryDate = form.expiryDate
        if (form.usageLimit !== '') payload.usageLimit = Number(form.usageLimit)

        try {
            await createCoupon(payload)
            setForm(EMPTY_FORM)
        } catch {
            // The request error is rendered from coupon management state below.
        }
    }

    const handleToggleStatus = async (coupon) => {
        try {
            await toggleCouponStatus({ id: coupon._id, isActive: !coupon.isActive })
        } catch {
            // The request error is rendered from coupon management state below.
        }
    }

    const handleDelete = async (coupon) => {
        if (!window.confirm(t('delete_confirm'))) return
        try {
            await deleteCoupon(coupon._id)
        } catch {
            // The request error is rendered from coupon management state below.
        }
    }

    return (
        <div className='flex flex-col gap-6'>
            <CouponForm
                form={form}
                onFieldChange={handleFieldChange}
                onSubmit={handleSubmit}
                loading={couponLoading}
                error={couponError}
                success={couponSuccess}
            />

            <CouponTable
                coupons={coupons}
                loading={couponLoading}
                adminView={adminView}
                pagination={pagination}
                onPageChange={handlePageChange}
                onToggleStatus={handleToggleStatus}
                onDelete={handleDelete}
            />
        </div>
    )
}

export default CouponManagement
