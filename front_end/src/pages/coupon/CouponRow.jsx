import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
// Props:
//   coupon          — one coupon document
//   loading         — true while a coupon request is in flight (disables the action buttons)
//   onToggleStatus  — activates / deactivates this coupon
//   onDelete        — asks to delete this coupon (confirmation happens in CouponManagement.jsx)

function CouponRow({ coupon, loading, onToggleStatus, onDelete }) {
    const { t, i18n } = useTranslation('coupon')

    return (
        <tr className='border-t border-zinc-800 text-sm'>
            <td className='px-5 py-4 text-white font-medium'>{coupon.code}</td>
            <td className='px-5 py-4 text-emerald-400'>{coupon.discountPercent}%</td>
            <td className='px-5 py-4 text-zinc-300'>
                {coupon.usedCount}/{coupon.usageLimit ?? t('unlimited')}
            </td>
            <td className='px-5 py-4 text-zinc-300'>
                {coupon.expiryDate
                    ? new Date(coupon.expiryDate).toLocaleDateString(i18n.language)
                    : t('no_expiry')}
            </td>
            <td className='px-5 py-4'>
                <span className={coupon.isActive
                    ? 'text-emerald-400'
                    : 'text-zinc-500'
                }>
                    {coupon.isActive ? t('active') : t('inactive')}
                </span>
            </td>
            <td className='px-5 py-4'>
                <div className='flex items-center gap-2'>
                    <button
                        type='button'
                        onClick={onToggleStatus}
                        disabled={loading}
                        className='px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs disabled:opacity-50 cursor-pointer'
                    >
                        {coupon.isActive ? t('deactivate') : t('activate')}
                    </button>
                    <button
                        type='button'
                        onClick={onDelete}
                        disabled={loading}
                        aria-label={`${t('delete_coupon')} ${coupon.code}`}
                        className='w-8 h-8 rounded-lg bg-zinc-800 hover:bg-red-500 flex items-center justify-center text-zinc-300 hover:text-white transition-colors duration-200 disabled:opacity-50 cursor-pointer'
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </td>
        </tr>
    )
}

export default CouponRow
