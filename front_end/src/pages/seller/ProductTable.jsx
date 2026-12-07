import { Pencil, Trash2, Package } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Pagination from '../../components/common_components/Pagination.jsx'
// Props:
//   products      — array of product objects from sellerSlice
//   pagination    — { page, limit, totalItems, totalPages, ... } from sellerSlice
//   loading       — true while any seller request is running (dims the rows, locks the pager)
//   onPageChange  — called with the new page number when a page button is clicked
//   onEdit        — called with product object when Edit is clicked (Seller.jsx pre-fills form)
//   onDeleteClick — called with product object when Delete is clicked (Seller.jsx sets deleteTarget)

function ProductTable({ products, pagination, loading = false, onPageChange, onEdit, onDeleteClick }) {
    const { t } = useTranslation('seller')
    return (
        <div className='bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden'>

            {/* Table header */}
            <div className='px-5 py-4 border-b border-zinc-800'>
                <h2 className='text-white font-semibold'>
                    {t('all_products')}
                    <span className='text-zinc-500 text-sm font-normal ml-2'>
                        ({pagination.totalItems})
                    </span>
                </h2>
            </div>

            {/* Empty state */}
            {products.length === 0 && (
                <div className='flex flex-col items-center justify-center py-16 gap-3'>
                    <Package size={32} className='text-zinc-700' />
                    <p className='text-zinc-400 text-sm'>{t('no_products_yet')}</p>
                </div>
            )}

            {/* Product rows (dimmed while another page is loading) */}
            <div className={loading ? 'opacity-60 transition-opacity duration-200' : 'transition-opacity duration-200'}>
            {products.map(product => {
                // Normalize: category may still be a plain string on pre-migration documents
                const categories = Array.isArray(product.category)
                    ? product.category
                    : product.category
                        ? [product.category]
                        : []

                return (
                    <div
                        key={product._id}
                        className='flex items-center gap-4 px-5 py-4 border-b border-zinc-800 last:border-b-0 hover:bg-zinc-800 transition-colors duration-150'
                    >
                        {/* Image */}
                        <div className='w-12 h-12 rounded-xl overflow-hidden bg-zinc-800 flex-shrink-0 border border-zinc-700'>
                            {product.image ? (
                                <img
                                    src={product.image}
                                    alt={product.title}
                                    loading='lazy'
                                    decoding='async'
                                    className='w-full h-full object-cover'
                                />
                            ) : (
                                <div className='w-full h-full flex items-center justify-center'>
                                    <Package size={16} className='text-zinc-600' />
                                </div>
                            )}
                        </div>

                        {/* Info */}
                        <div className='flex-1 min-w-0'>
                            <p className='text-white text-sm font-medium truncate'>{product.title}</p>
                            <p className='text-zinc-500 text-xs mt-0.5 truncate'>{product.description}</p>
                            {/* Render one pill per category */}
                            {categories.length > 0 && (
                                <div className='flex flex-wrap gap-1 mt-2'>
                                    {categories.map(cat => (
                                        <span
                                            key={cat}
                                            className='inline-flex px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] uppercase tracking-wide'
                                        >
                                            {t(cat)}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Price + stock */}
                        <div className='text-right flex-shrink-0 hidden sm:block'>
                            <p className='text-emerald-400 text-sm font-semibold'>&#8377;{product.price}</p>
                            <p className='text-zinc-500 text-xs'>{product.stock} {t('in_stock')}</p>
                        </div>

                        {/* Action buttons */}
                        <div className='flex items-center gap-2 flex-shrink-0'>
                            <button
                                onClick={() => onEdit(product)}
                                className='w-8 h-8 rounded-lg bg-zinc-700 hover:bg-zinc-600 flex items-center justify-center text-zinc-300 hover:text-white transition-colors duration-200 cursor-pointer'
                            >
                                <Pencil size={14} />
                            </button>
                            <button
                                onClick={() => onDeleteClick(product)}
                                className='w-8 h-8 rounded-lg bg-zinc-700 hover:bg-red-500 flex items-center justify-center text-zinc-300 hover:text-white transition-colors duration-200 cursor-pointer'
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    </div>
                )
            })}
            </div>

            {/* Numbered pager — renders nothing when everything fits on one page */}
            <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                limit={pagination.limit}
                onPageChange={onPageChange}
                disabled={loading}
            />

        </div>
    )
}

export default ProductTable
