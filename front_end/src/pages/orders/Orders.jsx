import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { fetchUserOrders, cancelOrder, requestReturn, downloadInvoice } from '../../redux/reduxActions'
import { useTranslation } from 'react-i18next'
import AccountSidebar from '../../components/common_components/AccountSidebar'
import OrdersLoading from './OrdersLoading.jsx'
import OrdersEmpty from './OrdersEmpty.jsx'
import OrdersError from './OrdersError.jsx'
import OrdersHeader from './OrdersHeader.jsx'
import OrderCard from './OrderCard.jsx'
import Pagination from '../../components/common_components/Pagination.jsx'
import navigationStrings from '../../constants/navigationStrings/navigationStrings.js'

function Orders() {
    const { t } = useTranslation('orders')
    const navigate = useNavigate()
    const getProductDetailRoute = (id) => navigationStrings.PRODUCT_DETAIL.replace(':id', id)
    const { orders, ordersLoading, ordersError, ordersPagination } = useSelector(state => state.order)

    // Invoice downloads: which orders are downloading right now, and the last error per order.
    // Kept here (not in Redux) because a download changes no app data. Each order has its own
    // state, so one slow download never blocks another card.
    const [downloadingIds, setDownloadingIds] = useState([])
    const [invoiceErrors, setInvoiceErrors] = useState({})

    const handleDownloadInvoice = async (id) => {
        setDownloadingIds(current => [...current, id])
        setInvoiceErrors(current => ({ ...current, [id]: null }))
        try {
            await downloadInvoice(id)
        } catch (error) {
            setInvoiceErrors(current => ({ ...current, [id]: error.message }))
        } finally {
            setDownloadingIds(current => current.filter(item => item !== id))
        }
    }

    useEffect(() => {
        fetchUserOrders().catch(() => {
            // Intentionally ignored here — ordersError is already surfaced in OrdersError.
        })
    }, [])

    // Page buttons: load that page (it replaces the list) and jump back to the top
    const handlePageChange = (page) => {
        fetchUserOrders(page).catch(() => {})
        window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    const handleCancelOrder = async (id) => {
        try {
            await cancelOrder(id)
        } catch {
            // Intentionally ignored here — ordersError is already surfaced in OrdersError.
        }
    }

    // ── Decide which content to show — sidebar + wrapper stay constant ──
    // regardless of state, so AccountSidebar never flickers in/out.
    const renderContent = () => {
        // Skeleton only on the FIRST load. When changing page we keep the list (dimmed) so the
        // pager does not vanish and reappear on every click.
        if (ordersLoading && orders.length === 0) return <OrdersLoading />
        if (!ordersLoading && orders.length === 0) return <OrdersEmpty onBrowse={() => navigate(navigationStrings.PRODUCTS)} />
        if (ordersError) return <OrdersError error={ordersError} onRetry={() => fetchUserOrders(ordersPagination.page)} />

        return (
            <>
                <OrdersHeader count={ordersPagination.totalItems} />

                <div className={`flex flex-col gap-4 transition-opacity duration-200 ${ordersLoading ? 'opacity-60' : ''}`}>
                    {orders.map(order => (
                        <OrderCard
                            key={order._id}
                            order={order}
                            onProductClick={(id) => navigate(getProductDetailRoute(id))}
                            onCancel={handleCancelOrder}
                            onRequestReturn={(id, reason) => requestReturn(id, reason).catch(() => {})}
                            onDownloadInvoice={handleDownloadInvoice}
                            isInvoiceLoading={downloadingIds.includes(order._id)}
                            invoiceError={invoiceErrors[order._id]}
                        />
                    ))}
                </div>

                {/* Numbered pager — renders nothing when everything fits on one page */}
                {ordersPagination.totalPages > 1 && (
                    <div className='mt-6 bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden'>
                        <Pagination
                            page={ordersPagination.page}
                            totalPages={ordersPagination.totalPages}
                            totalItems={ordersPagination.totalItems}
                            limit={ordersPagination.limit}
                            onPageChange={handlePageChange}
                            disabled={ordersLoading}
                        />
                    </div>
                )}

                <div className='mt-8 flex justify-center'>
                    <button
                        onClick={() => navigate(navigationStrings.PRODUCTS)}
                        className='flex items-center gap-2 text-zinc-400 hover:text-emerald-400 text-sm transition-colors duration-200 cursor-pointer'
                    >
                        {t('continue_shopping')}
                        <ChevronRight size={15} />
                    </button>
                </div>
            </>
        )
    }

    return (
        <div className='w-full min-h-screen bg-[var(--color-bg)] px-6 py-10'>
            {/* max-w-6xl matches Profile.jsx exactly — keeps AccountSidebar
                aligned at the same horizontal position across both pages */}
            <div className='max-w-6xl mx-auto flex flex-col md:flex-row gap-8'>

                <AccountSidebar />

                <div className='flex-1 min-w-0'>
                    {renderContent()}
                </div>

            </div>
        </div>
    )
}

export default Orders