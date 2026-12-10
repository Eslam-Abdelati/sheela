import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    Package,
    MapPin,
    Clock,
    CheckCircle2,
    Weight,
    Filter,
    RotateCcw,
    TrendingUp,
    ArrowLeft
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Loading } from '@/components/ui/Loading'
import { shipmentService } from '@/services/shipmentService'
import { useAuthStore } from '@/store/useAuthStore'
import { useOfferStore } from '@/store/useOfferStore'
import { getGoodsTypeLabel } from '@/utils/shipmentUtils'
import { formatDistanceToNow } from 'date-fns'
import { ar } from 'date-fns/locale'

const numberFormatter = new Intl.NumberFormat('en-US')

export const AvailableShipments = () => {
    const navigate = useNavigate()
    const { user } = useAuthStore()
    const { offers = [] } = useOfferStore()
    const [shipments, setShipments] = useState([])
    const [loading, setLoading] = useState(true)
    const [fromQuery, setFromQuery] = useState('')
    const [toQuery, setToQuery] = useState('')

    useEffect(() => {
        const fetchAvailable = async () => {
            setLoading(true)
            try {
                const response = await shipmentService.searchAvailableShipments({ skip: 0, take: 50 })
                const data = response.data?.shipments || (Array.isArray(response.data) ? response.data : [])
                setShipments(data)
            } catch (error) {
                console.error('Failed to fetch data:', error)
            } finally {
                setLoading(false)
            }
        }
        fetchAvailable()
    }, [])

    const filteredShipments = shipments.filter((s) => {
        const fromQ = fromQuery.toLowerCase().trim()
        const toQ = toQuery.toLowerCase().trim()

        const matchFrom =
            !fromQ ||
            [s.pickupGovernorate, s.pickupCity, s.pickupAddress].some((field) =>
                field?.toString().toLowerCase().includes(fromQ)
            )

        const matchTo =
            !toQ ||
            [s.destinationGovernorate, s.destinationCity, s.destinationAddress].some((field) =>
                field?.toString().toLowerCase().includes(toQ)
            )

        return matchFrom && matchTo
    })

    const getMyBid = (s) => {
        if (s.bids && s.bids.length > 0) {
            return s.bids[0]
        }
        return (offers || []).find(
            (o) =>
                String(o.shipmentId) === String(s.id) &&
                String(o.driverId) === String(user?.id || 'doc-driver-id')
        )
    }

    const hasBid = (s) => Boolean(getMyBid(s))

    const getOfferPrice = (s) => {
        const bid = getMyBid(s)
        return bid ? bid.amount || bid.price : null
    }

    const getNegotiatedPrice = (s) => {
        const bid = getMyBid(s)
        return bid ? bid.negotiatedAmount || bid.negotiated_amount : null
    }

    if (loading) {
        return <Loading text="جاري تحميل الشحنات المتاحة" />
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-10 font-cairo" dir="rtl">
            {/* Header Anchor — Solid Charcoal */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white">
                                الشحنات المتاحة
                            </h1>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-xs font-medium text-zinc-200 tabular-nums">
                                {numberFormatter.format(filteredShipments.length)} شحنة
                            </span>
                        </div>
                        <p className="text-sm font-normal text-zinc-400">
                            تصفّح طلبات الشحن حسب المسار وقدّم عرضك المناسب
                        </p>
                    </div>
                </div>
            </header>

            {/* Route Filter Card */}
            <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <span className="h-7 w-7 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                            <Filter className="h-4 w-4" strokeWidth={1.5} />
                        </span>
                        <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                            تصفية حسب المسار
                        </h2>
                    </div>

                    {(fromQuery || toQuery) && (
                        <button
                            type="button"
                            onClick={() => {
                                setFromQuery('')
                                setToQuery('')
                            }}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>مسح التصفية</span>
                        </button>
                    )}
                </div>

                <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-end gap-4">
                    <div className="flex-1 space-y-1.5">
                        <label
                            htmlFor="from_route"
                            className="text-xs font-medium text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5"
                        >
                            <span className="h-2 w-2 rounded-full bg-brand-primary shrink-0" />
                            <span>نقطة الانطلاق</span>
                        </label>
                        <div className="relative">
                            <MapPin
                                className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none"
                                strokeWidth={1.5}
                            />
                            <input
                                id="from_route"
                                type="text"
                                placeholder="محافظة أو مدينة الانطلاق"
                                value={fromQuery}
                                onChange={(e) => setFromQuery(e.target.value)}
                                className="w-full h-11 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/90 dark:border-zinc-700/80 rounded-[10px] ps-10 pe-4 text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                            />
                        </div>
                    </div>

                    <div
                        aria-hidden="true"
                        className="hidden md:flex items-center justify-center h-11 text-zinc-400 shrink-0"
                    >
                        <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                    </div>

                    <div className="flex-1 space-y-1.5">
                        <label
                            htmlFor="to_route"
                            className="text-xs font-medium text-zinc-600 dark:text-zinc-400 flex items-center gap-1.5"
                        >
                            <span className="h-2 w-2 rounded-full bg-emerald-600 shrink-0" />
                            <span>نقطة التسليم</span>
                        </label>
                        <div className="relative">
                            <MapPin
                                className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none"
                                strokeWidth={1.5}
                            />
                            <input
                                id="to_route"
                                type="text"
                                placeholder="محافظة أو مدينة التسليم"
                                value={toQuery}
                                onChange={(e) => setToQuery(e.target.value)}
                                className="w-full h-11 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/90 dark:border-zinc-700/80 rounded-[10px] ps-10 pe-4 text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Available Shipments List Tray */}
            <section className="bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5">
                {filteredShipments.length > 0 ? (
                    <div className="flex flex-col gap-4">
                        {filteredShipments.map((s) => {
                            const submitted = hasBid(s)
                            const bidPrice = getOfferPrice(s)
                            const negotiatedPrice = getNegotiatedPrice(s)
                            const hasNegotiation = Number(negotiatedPrice) > 0
                            const targetRoute = `/driver/available/${s.trackingNumber || s.id}`

                            return (
                                <article
                                    key={s.id}
                                    className={cn(
                                        'bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors duration-150 flex flex-col gap-4',
                                        hasNegotiation
                                            ? 'border-amber-400/80 dark:border-amber-600/60'
                                            : submitted
                                                ? 'border-emerald-400/70 dark:border-emerald-700/60'
                                                : 'border-zinc-200/90 dark:border-zinc-800'
                                    )}
                                >
                                    {/* Top Row: Goods Type, Weight, Time & Bid Badge */}
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex items-start gap-3 min-w-0">
                                            <div
                                                className={cn(
                                                    'h-10 w-10 rounded-[10px] border flex items-center justify-center shrink-0',
                                                    hasNegotiation
                                                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-600'
                                                        : submitted
                                                            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-600'
                                                            : 'bg-zinc-50 dark:bg-zinc-800 border-zinc-200/70 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'
                                                )}
                                            >
                                                {hasNegotiation ? (
                                                    <TrendingUp className="h-5 w-5" strokeWidth={1.5} />
                                                ) : (
                                                    <Package className="h-5 w-5" strokeWidth={1.5} />
                                                )}
                                            </div>

                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <h3 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                                        {getGoodsTypeLabel(s.goodsType)}
                                                    </h3>
                                                    {s.displayId && (
                                                        <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                            <bdi dir="ltr">{s.displayId}</bdi>
                                                        </span>
                                                    )}
                                                </div>

                                                <div className="flex flex-wrap items-center gap-3 text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                    <span className="inline-flex items-center gap-1">
                                                        <Weight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                                                        <span>
                                                            {s.weight ? numberFormatter.format(Number(s.weight)) : '0'} كجم
                                                        </span>
                                                    </span>
                                                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                                                        <span>
                                                            {s.createdAt
                                                                ? formatDistanceToNow(new Date(s.createdAt), {
                                                                      locale: ar,
                                                                      addSuffix: true
                                                                  })
                                                                : 'الآن'}
                                                        </span>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {hasNegotiation ? (
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-xs font-medium text-amber-700 dark:text-amber-400 shrink-0">
                                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                                <span>تفاوض من العميل</span>
                                            </span>
                                        ) : submitted ? (
                                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                                                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                                                <span>تم تقديم العرض</span>
                                            </span>
                                        ) : null}
                                    </div>

                                    {/* Middle Row: Signature Route Strip */}
                                    <div className="bg-zinc-50/90 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <span className="h-2 w-2 rounded-full bg-brand-primary shrink-0" />
                                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                    نقطة الانطلاق
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                                {s.pickupGovernorate}، {s.pickupCity || '—'}
                                            </p>
                                        </div>

                                        <div
                                            aria-hidden="true"
                                            className="hidden sm:block w-12 lg:w-16 border-t border-dashed border-zinc-300 dark:border-zinc-700 shrink-0"
                                        />

                                        <div className="flex-1 min-w-0 sm:text-end">
                                            <div className="flex items-center sm:justify-end gap-2 mb-0.5">
                                                <span className="h-2 w-2 rounded-full bg-emerald-600 shrink-0" />
                                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                    نقطة التسليم
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                                {s.destinationGovernorate}، {s.destinationCity || '—'}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Footer Row: Price & Actions */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                                        <div className="space-y-0.5 tabular-nums">
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                {hasNegotiation
                                                    ? 'السعر المقترح من العميل'
                                                    : submitted
                                                        ? 'عرضك المقدّم'
                                                        : 'التسعير'}
                                            </p>
                                            {hasNegotiation ? (
                                                <div className="flex items-baseline gap-2">
                                                    <span className="text-lg font-semibold text-amber-600 dark:text-amber-400">
                                                        {numberFormatter.format(Number(negotiatedPrice))}{' '}
                                                        <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                                    </span>
                                                    {bidPrice && (
                                                        <span className="text-xs font-normal text-zinc-400 line-through">
                                                            {numberFormatter.format(Number(bidPrice))} ج.م
                                                        </span>
                                                    )}
                                                </div>
                                            ) : submitted ? (
                                                <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                                                    {numberFormatter.format(Number(bidPrice) || 0)}{' '}
                                                    <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                                </p>
                                            ) : Number(s.price) > 0 ? (
                                                <p className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                                                    {numberFormatter.format(Number(s.price))}{' '}
                                                    <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                                </p>
                                            ) : (
                                                <p className="text-sm font-medium text-brand-primary">
                                                    مزايدة مفتوحة
                                                </p>
                                            )}
                                        </div>

                                        <div className="flex items-center gap-2.5 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => navigate(targetRoute)}
                                                className="flex-1 sm:flex-initial inline-flex items-center justify-center h-9 px-4 rounded-lg bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200/90 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-[13px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors duration-150 cursor-pointer"
                                            >
                                                التفاصيل
                                            </button>

                                            {hasNegotiation ? (
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(targetRoute)}
                                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[13px] font-medium transition-colors duration-150 cursor-pointer"
                                                >
                                                    <TrendingUp className="h-4 w-4" strokeWidth={1.5} />
                                                    <span>مراجعة التفاوض</span>
                                                </button>
                                            ) : !submitted ? (
                                                <button
                                                    type="button"
                                                    onClick={() => navigate(targetRoute)}
                                                    className="flex-1 sm:flex-initial inline-flex items-center justify-center h-9 px-4 rounded-lg bg-brand-primary hover:bg-[#e54900] text-white text-[13px] font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                                                >
                                                    تقديم عرض
                                                </button>
                                            ) : null}
                                        </div>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                ) : (
                    <div className="py-14 px-6 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300/80 dark:border-zinc-700 space-y-2.5">
                        <div className="h-11 w-11 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-400 mx-auto">
                            <Package className="h-5 w-5" strokeWidth={1.5} />
                        </div>
                        <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                            لا توجد شحنات مطابقة
                        </h3>
                        <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-[1.6]">
                            جرّب تعديل مسار البحث أو انتظر وصول طلبات شحن جديدة
                        </p>
                    </div>
                )}
            </section>
        </div>
    )
}
