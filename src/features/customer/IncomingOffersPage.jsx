import { useState, useEffect, useCallback } from 'react'
import {
    Clock,
    User,
    RefreshCcw,
    AlertCircle,
    MapPin,
    ChevronLeft,
    Package
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Loading } from '@/components/ui/Loading'
import { shipmentService } from '@/services/shipmentService'
import { formatEstimatedTime, mapShipmentData, getGoodsTypeLabel } from '@/utils/shipmentUtils'

const formatNumber = (value) => new Intl.NumberFormat('en-US').format(Number(value || 0))

export const IncomingOffersPage = () => {
    const [offers, setOffers] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [error, setError] = useState(null)

    const fetchOffers = useCallback(async (silent = false) => {
        if (silent) {
            setIsRefreshing(true)
        } else {
            setIsLoading(true)
        }
        setError(null)
        try {
            const rawData = await shipmentService.getNewBids()
            const offersArray = Array.isArray(rawData)
                ? rawData
                : (rawData?.data?.bids && Array.isArray(rawData.data.bids))
                    ? rawData.data.bids
                    : (rawData?.data && Array.isArray(rawData.data))
                        ? rawData.data
                        : (rawData?.bids && Array.isArray(rawData.bids))
                            ? rawData.bids
                            : []

            const processedOffers = offersArray.map((offer) => ({
                ...offer,
                shipment: offer.shipment ? mapShipmentData(offer.shipment) : null
            }))
            setOffers(processedOffers)
        } catch (err) {
            setError('تعذّر تحميل العروض الواردة، حاول مرة أخرى')
            console.error(err)
        } finally {
            setIsLoading(false)
            setIsRefreshing(false)
        }
    }, [])

    useEffect(() => {
        fetchOffers(false)
    }, [fetchOffers])

    if (isLoading) {
        return <Loading text="جاري تحميل العروض الواردة" />
    }

    return (
        <div className="space-y-6 pb-12" dir="rtl">
            {/* Page Header */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h1 className="text-xl sm:text-2xl !font-semibold text-white">العروض الواردة</h1>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 tabular-nums">
                            {formatNumber(offers.length)} عرض
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                        أحدث عروض الأسعار المقدّمة من الكباتن لشحناتك
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => fetchOffers(true)}
                    disabled={isRefreshing}
                    className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs sm:text-sm font-medium transition-colors disabled:opacity-60 self-start sm:self-auto cursor-pointer"
                >
                    <RefreshCcw
                        className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                        strokeWidth={1.5}
                    />
                    <span>{isRefreshing ? 'جاري التحديث' : 'تحديث'}</span>
                </button>
            </header>

            {/* Error Alert */}
            {error && (
                <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-2xl flex items-center justify-between gap-3 text-red-700 dark:text-red-300 text-xs sm:text-sm font-medium">
                    <div className="flex items-center gap-2.5">
                        <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                        <span>{error}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => fetchOffers(true)}
                        className="text-xs font-semibold underline underline-offset-4 hover:text-red-800 dark:hover:text-red-200 shrink-0 cursor-pointer"
                    >
                        إعادة المحاولة
                    </button>
                </div>
            )}

            {/* Offers List */}
            {offers.length > 0 ? (
                <section className="bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-3 sm:p-4 space-y-3">
                    {offers.map((offer) => {
                        const amount = parseFloat(offer.negotiatedAmount || offer.amount || 0)
                        const shipmentIdentifier =
                            offer.shipment?.trackingNumber ||
                            offer.shipment?.tracking_number ||
                            offer.shipment?.id ||
                            offer.shipmentId
                        const goodsLabel = offer.shipment
                            ? getGoodsTypeLabel(offer.shipment.goodsType, offer.shipment.otherGoodsType)
                            : null
                        const hasRoute = offer.shipment?.pickupCity || offer.shipment?.destinationCity

                        return (
                            <article
                                key={offer.id}
                                className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-zinc-400/80 dark:hover:border-zinc-700 transition-colors"
                            >
                                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                                    {/* Driver & Shipment Info */}
                                    <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                                        <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-500 dark:text-zinc-400 overflow-hidden shrink-0">
                                            {offer.driver?.profile_picture ? (
                                                <img
                                                    src={offer.driver.profile_picture}
                                                    className="h-full w-full object-cover"
                                                    alt={offer.driver?.full_name || 'كابتن'}
                                                />
                                            ) : (
                                                <User className="h-5 w-5" strokeWidth={1.5} />
                                            )}
                                        </div>

                                        <div className="min-w-0 space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                                    {offer.driver?.full_name || 'كابتن'}
                                                </h2>
                                                {offer.shipment?.trackingNumber && (
                                                    <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                                                        <bdi dir="ltr">{offer.shipment.trackingNumber}</bdi>
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                                                {goodsLabel && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <Package className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.5} />
                                                        <span>{goodsLabel}</span>
                                                    </span>
                                                )}
                                                {hasRoute && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <MapPin className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.5} />
                                                        <span>
                                                            {offer.shipment?.pickupCity || '—'} ← {offer.shipment?.destinationCity || '—'}
                                                        </span>
                                                    </span>
                                                )}
                                                {!goodsLabel && !hasRoute && (
                                                    <span>عرض سعر على شحنتك</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Price & ETA */}
                                    <div className="grid grid-cols-2 gap-3 sm:w-auto lg:min-w-[280px]">
                                        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-2.5">
                                            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-0.5">
                                                عرض السعر
                                            </p>
                                            <div className="flex items-baseline gap-1">
                                                <span className="text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                                                    {formatNumber(amount)}
                                                </span>
                                                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                                    ج.م
                                                </span>
                                            </div>
                                        </div>

                                        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-2.5">
                                            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-0.5">
                                                وقت الوصول
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                                {formatEstimatedTime(String(offer.estimatedTime || offer.estimated_time || ''))}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Action */}
                                    <div className="w-full lg:w-auto shrink-0">
                                        <Link
                                            to={`/customer/bids/${shipmentIdentifier}`}
                                            className="w-full lg:w-auto inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-xl bg-brand-primary hover:bg-orange-600 text-white text-xs sm:text-sm font-medium transition-colors"
                                        >
                                            <span>تفاصيل العرض</span>
                                            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        )
                    })}
                </section>
            ) : (
                <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-10 sm:p-14 text-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none">
                    <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center mx-auto mb-4 text-zinc-400">
                        <Clock className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <h2 className="text-base sm:text-lg !font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                        لا توجد عروض حالياً
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
                        ستظهر العروض هنا فور تقديمها من الكباتن على شحناتك المتاحة
                    </p>
                    <Link
                        to="/customer/create"
                        className="mt-5 inline-flex items-center justify-center h-10 px-5 rounded-xl bg-brand-primary hover:bg-orange-600 text-white text-xs sm:text-sm font-medium transition-colors"
                    >
                        إنشاء شحنة جديدة
                    </Link>
                </section>
            )}
        </div>
    )
}

