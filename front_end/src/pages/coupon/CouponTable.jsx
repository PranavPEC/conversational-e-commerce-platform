import { Loader, Tag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Pagination from '../../components/common_components/Pagination.jsx'
import CouponRow from './CouponRow.jsx'
// Props:
//   coupons         — the coupons on the CURRENT page
//   loading         — true while a coupon request is in flight
//   adminView       — true on the admin screen (changes the table title)
//   pagination      — { page, limit, totalItems, totalPages, ... } from the coupon slice
//   onPageChange    — called with the page number when a page button is clicked
//   onToggleStatus  — called with a coupon to activate / deactivate it
//   onDelete        — called with a coupon to delete it

function CouponTable({ coupons, loading, adminView, pagination, onPageChange, onToggleStatus, onDelete }) {
    const { t } = useTranslation('coupon')

    return (
        <section className='bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden'>
            <div className='px-5 py-4 border-b border-zinc-800'>
                <h2 className='text-white font-semibold'>
                    {t(adminView ? 'table_title_admin' : 'table_title')}
                    <span className='text-zinc-500 text-sm font-normal ml-2'>({pagination.totalItems})</span>
                </h2>
            </div>

            {loading && coupons.length === 0 ? (
                <div className='flex justify-center py-12'><Loader size={20} className='text-emerald-400 animate-spin' /></div>
            ) : coupons.length === 0 ? (
                <div className='flex flex-col items-center justify-center py-16 gap-3'>
                    <Tag size={32} className='text-zinc-700' />
                    <p className='text-zinc-400 text-sm'>{t('no_coupons_yet')}</p>
                </div>
            ) : (
                <div className='overflow-x-auto'>
                    <table className='w-full text-left'>
                        <thead className='text-zinc-500 text-xs uppercase tracking-wide'>
                            <tr>
                                <th className='px-5 py-3 font-medium'>{t('table_code')}</th>
                                <th className='px-5 py-3 font-medium'>{t('table_discount')}</th>
                                <th className='px-5 py-3 font-medium'>{t('table_usage')}</th>
                                <th className='px-5 py-3 font-medium'>{t('table_expiry')}</th>
                                <th className='px-5 py-3 font-medium'>{t('table_status')}</th>
                                <th className='px-5 py-3 font-medium'>{t('table_actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {coupons.map(coupon => (
                                <CouponRow
                                    key={coupon._id}
                                    coupon={coupon}
                                    loading={loading}
                                    onToggleStatus={() => onToggleStatus(coupon)}
                                    onDelete={() => onDelete(coupon)}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Numbered pager — renders nothing when everything fits on one page */}
            <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                limit={pagination.limit}
                onPageChange={onPageChange}
                disabled={loading}
            />
        </section>
    )
}

export default CouponTable
