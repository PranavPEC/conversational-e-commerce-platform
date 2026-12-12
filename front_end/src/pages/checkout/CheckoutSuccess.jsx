import { CheckCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
// Props:
//   onClose — closes the modal and resets the order slice (handleClose in CheckoutModal.jsx)
// Shown instead of the checkout form once paymentSuccess is true.

function CheckoutSuccess({ onClose }) {
    const { t } = useTranslation('checkout')
    return (
        <div className='fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 px-4'>
            <div className='bg-zinc-900 border border-zinc-800 rounded-2xl p-8 w-full max-w-md flex flex-col items-center gap-4 text-center'>
                <div className='w-16 h-16 rounded-full bg-emerald-500 bg-opacity-20 border-2 border-emerald-500 flex items-center justify-center'>
                    <CheckCircle size={32} className='text-emerald-400' />
                </div>
                <h2 className='text-white text-xl font-bold'>{t('payment_successful')}</h2>
                <p className='text-zinc-400 text-sm'>{t('order_placed_processing')}</p>
                <div className='w-full h-px bg-zinc-800 my-2' />
                <p className='text-zinc-500 text-xs'>{t('order_confirmation')}</p>
                <button
                    onClick={onClose}
                    className='w-full h-12 bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-zinc-950 font-semibold rounded-xl text-sm transition-colors duration-200 cursor-pointer mt-2'
                >
                    {t('done')}
                </button>
            </div>
        </div>
    )
}

export default CheckoutSuccess
