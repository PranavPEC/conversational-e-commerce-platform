import { MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
// Props:
//   addresses          — saved addresses from the address slice
//   selectedAddressId  — id of the currently chosen address (or null)
//   onChange           — called with the newly chosen address id
//   loading            — true while addresses are being fetched
//   error              — address error string from Redux (or null)

function CheckoutAddressSelect({ addresses, selectedAddressId, onChange, loading, error }) {
    const { t } = useTranslation('checkout')

    return (
        <div className='flex flex-col gap-1.5'>
            <label className='text-zinc-300 text-sm font-medium'>{t('delivery_address')}</label>
            <div className='relative'>
                <MapPin size={16} className='absolute left-3.5 top-3.5 text-zinc-500' />
                <select
                    value={selectedAddressId || ''}
                    onChange={(e) => onChange(e.target.value)}
                    disabled={loading || addresses.length === 0}
                    className='w-full h-12 bg-zinc-800 text-white outline-none border border-zinc-700 focus:border-emerald-500 rounded-xl pl-10 pr-4 text-sm transition-colors duration-200 disabled:opacity-60 disabled:cursor-not-allowed'
                >
                    {addresses.length === 0 ? (
                        <option value=''>
                            {loading ? t('loading_addresses') : t('no_saved_address')}
                        </option>
                    ) : (
                        addresses.map((address) => (
                            <option key={address._id} value={address._id}>
                                {address.fullName}, {address.line1}, {address.city}
                            </option>
                        ))
                    )}
                </select>
            </div>
            {error && (
                <p className='text-red-400 text-xs'>{error}</p>
            )}
        </div>
    )
}

export default CheckoutAddressSelect
