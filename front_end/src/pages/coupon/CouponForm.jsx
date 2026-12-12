import { Loader } from 'lucide-react'
import { useTranslation } from 'react-i18next'
// Props:
//   form          — current values of every input: { code, discountPercent, ... } (state lives in CouponManagement.jsx)
//   onFieldChange — called with (fieldName, newValue)
//   onSubmit      — form submit handler (defined in CouponManagement.jsx)
//   loading       — true while a coupon request is in flight (disables inputs and the button)
//   error         — error string from Redux (or null)
//   success       — translation key of the success message from Redux (or null)

const FIELDS = [
    { name: 'code', type: 'text', label: 'code_label', placeholder: 'code_placeholder', required: true },
    { name: 'discountPercent', type: 'number', label: 'discount_percent_label', min: 1, max: 100, required: true },
    { name: 'maxDiscountAmount', type: 'number', label: 'max_discount_label', min: 0 },
    { name: 'minCartValue', type: 'number', label: 'min_cart_value_label', min: 0 },
    { name: 'expiryDate', type: 'date', label: 'expiry_date_label' },
    { name: 'usageLimit', type: 'number', label: 'usage_limit_label', min: 1 },
]

function CouponForm({ form, onFieldChange, onSubmit, loading, error, success }) {
    const { t } = useTranslation('coupon')

    return (
        <form onSubmit={onSubmit} className='bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col gap-5'>
            <h2 className='text-white text-lg font-semibold'>{t('form_title')}</h2>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-5'>
                {FIELDS.map(field => (
                    <div key={field.name} className='flex flex-col gap-1.5'>
                        <label htmlFor={`coupon-${field.name}`} className='text-zinc-300 text-sm font-medium'>
                            {t(field.label)}
                        </label>
                        <input
                            id={`coupon-${field.name}`}
                            type={field.type}
                            value={form[field.name]}
                            onChange={event => onFieldChange(field.name, event.target.value)}
                            placeholder={field.placeholder ? t(field.placeholder) : undefined}
                            min={field.min}
                            max={field.max}
                            required={field.required}
                            disabled={loading}
                            className='w-full h-11 bg-zinc-800 text-white placeholder-zinc-500 outline-none border border-zinc-700 focus:border-emerald-500 rounded-xl px-4 text-sm transition-colors duration-200 disabled:opacity-60'
                        />
                    </div>
                ))}
            </div>
            <button
                type='submit'
                disabled={loading}
                className='self-start flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold rounded-xl text-sm transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer'
            >
                {loading ? <><Loader size={15} className='animate-spin' />{t('creating')}</> : t('create_coupon')}
            </button>
            {error && <p role='alert' className='text-red-400 text-sm'>{error}</p>}
            {success && <p role='status' className='text-emerald-400 text-sm'>{t(success)}</p>}
        </form>
    )
}

export default CouponForm
