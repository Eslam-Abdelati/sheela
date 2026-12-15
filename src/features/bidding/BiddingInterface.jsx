import { useState, useEffect, useCallback } from 'react'
import {
    Star,
    Truck,
    MapPin,
    Clock,
    CheckCircle2,
    ArrowLeft,
    Users,
    Package,
    Weight,
    FileText,
    Search,
    Calendar
} from 'lucide-react'
import { useParams, Link } from 'react-router-dom'
import { shipmentService } from '@/services/shipmentService'
import { getGoodsTypeLabel, getVehicleTypeLabel, formatEstimatedTime } from '@/utils/shipmentUtils'
import { toast } from 'react-hot-toast'
import { cn } from '@/utils/cn'
import { Loading } from '@/components/ui/Loading'

const formatNumber = (value) => new Intl.NumberFormat('en-US').format(Number(value || 0))

export const BiddingInterface = () => {
    const { id: shipmentId } = useParams()

    const [shipment, setShipment] = useState(null)
    const [allShipments, setAllShipments] = useState([])
    const [loading, setLoading] = useState(true)
    const [submittingNegotiation, setSubmittingNegotiation] = useState(false)
    const [actionOfferId, setActionOfferId] = useState(null)

    // Negotiation & Search state
    const [negotiatingOfferId, setNegotiatingOfferId] = useState(null)
    const [negotiationPrice, setNegotiationPrice] = useState('')
    const [searchQuery, setSearchQuery] = useState('')

    const fetchShipmentData = useCallback(async (showLoading = true) => {
        if (showLoading) setLoading(true)
        try {
            if (shipmentId) {
                let targetIdentifier = shipmentId
                if (/^\d+$/.test(String(shipmentId))) {
                    const res = await shipmentService.searchShipments({ skip: 0, take: 100 })
                    const list = res.data?.shipments || (Array.isArray(res.data) ? res.data : [])
                    setAllShipments(list)
                    const matched = list.find(
                        (s) => String(s.id) === String(shipmentId) || String(s._id) === String(shipmentId)
                    )
                    if (matched?.trackingNumber) {
                        targetIdentifier = matched.trackingNumber
                    }
                }
                const data = await shipmentService.getShipmentById(targetIdentifier)
                setShipment(data)
            } else {
                const res = await shipmentService.searchShipments({ skip: 0, take: 50 })
                const list = res.data?.shipments || (Array.isArray(res.data) ? res.data : [])
                setAllShipments(list)

                const firstActive = list.find((s) => s.bids && s.bids.length > 0) || list[0]
                if (firstActive) {
                    const fullIdentifier = firstActive.trackingNumber || firstActive.id || firstActive._id
                    const fullData = await shipmentService.getShipmentById(fullIdentifier)
                    setShipment(fullData)
                } else {
                    setShipment(null)
                }
            }
        } catch (error) {
            console.error('Failed to fetch shipment for bids:', error)
            const errorMsg = error.message || 'تعذّر تحميل العروض'
            if (errorMsg.includes('QueryFailedError')) {
                toast.error('حدثت مشكلة فنية في الخادم، يرجى إبلاغ الدعم الفني')
            } else {
                toast.error(errorMsg)
            }
        } finally {
            if (showLoading) setLoading(false)
        }
    }, [shipmentId])

    useEffect(() => {
        fetchShipmentData(true)
    }, [fetchShipmentData])

    if (loading) {
        return <Loading text="جاري تحميل العروض" />
    }

    if (!shipment) {
        return (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-10 sm:p-14 text-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none" dir="rtl">
                <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center mx-auto mb-4 text-zinc-400">
                    <Users className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <h2 className="text-base sm:text-lg !font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                    لا توجد شحنات تحتوي على عروض حالياً
                </h2>
                <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
                    أنشئ شحنة جديدة ليتمكن الكباتن من تقديم عروض الأسعار عليها
                </p>
                <Link
                    to="/customer/create"
                    className="mt-5 inline-flex items-center justify-center h-10 px-5 rounded-xl bg-brand-primary hover:bg-orange-600 text-white text-xs sm:text-sm font-medium transition-colors"
                >
                    إنشاء شحنة جديدة
                </Link>
            </div>
        )
    }

    const filteredOffers = shipment.bids || []
    const isAnyOfferAccepted = filteredOffers.some((o) => o.status === 'accepted')

    const handleNegotiateClick = (offerId) => {
        if (negotiatingOfferId === offerId) {
            setNegotiatingOfferId(null)
            setNegotiationPrice('')
        } else {
            setNegotiatingOfferId(offerId)
            setNegotiationPrice('')
        }
    }

    const submitNegotiation = async (offerId) => {
        if (!negotiationPrice || isNaN(negotiationPrice) || Number(negotiationPrice) <= 0) {
            toast.error('يرجى إدخال سعر صحيح للتفاوض')
            return
        }

        setSubmittingNegotiation(true)
        try {
            await shipmentService.negotiateBid(offerId, negotiationPrice)
            toast.success('تم إرسال السعر المقترح')
            setNegotiatingOfferId(null)
            setNegotiationPrice('')
            await fetchShipmentData(false)
        } catch (error) {
            toast.error(error.message || 'تعذّر إرسال السعر المقترح')
        } finally {
            setSubmittingNegotiation(false)
        }
    }

    const handleRejectOffer = async (offerId) => {
        setActionOfferId(offerId)
        try {
            await shipmentService.updateBidStatus(offerId, 'rejected')
            toast.success('تم رفض العرض')
            await fetchShipmentData(false)
        } catch (error) {
            toast.error(error.message || 'تعذّر رفض العرض')
        } finally {
            setActionOfferId(null)
        }
    }

    const handleAcceptOffer = async (offerId) => {
        setActionOfferId(offerId)
        try {
            await shipmentService.updateBidStatus(offerId, 'accepted')
            toast.success('تم قبول العرض بنجاح')
            await fetchShipmentData(false)
        } catch (error) {
            toast.error(error.message || 'تعذّر قبول العرض')
        } finally {
            setActionOfferId(null)
        }
    }

    const handleSearch = async (e) => {
        if (e.key === 'Enter' && searchQuery.trim()) {
            const query = searchQuery.trim().toLowerCase()
            let sourceList = allShipments
            if (sourceList.length === 0) {
                try {
                    const res = await shipmentService.searchShipments({ skip: 0, take: 100 })
                    sourceList = res.data?.shipments || (Array.isArray(res.data) ? res.data : [])
                    setAllShipments(sourceList)
                } catch {
                    // fallback to direct lookup below
                }
            }

            const found = sourceList.find((s) =>
                (s.trackingNumber || s.displayId || '').toLowerCase().includes(query)
            )
            if (found) {
                try {
                    const fullIdentifier = found.trackingNumber || found.id || found._id
                    const fullData = await shipmentService.getShipmentById(fullIdentifier)
                    setShipment(fullData)
                    toast.success(`عرض عروض الشحنة ${fullData.trackingNumber || fullData.displayId || ''}`)
                    setSearchQuery('')
                } catch {
                    toast.error('تعذّر تحميل تفاصيل الشحنة')
                }
            } else {
                toast.error('لم نجد شحنة بهذا الرقم')
            }
        }
    }

    return (
        <div className="space-y-6 pb-12" dir="rtl">
            {/* Page Header */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                    <div className="flex items-center gap-3 flex-wrap">
                        <h1 className="text-xl sm:text-2xl !font-semibold text-white">إدارة العروض</h1>
                        <Link
                            to={`/customer/shipments/${shipment.trackingNumber || shipment.id || shipment._id}`}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-medium text-zinc-100 transition-colors"
                        >
                            <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>تفاصيل الشحنة</span>
                        </Link>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-400">
                        قارن عروض الكباتن واختر العرض المناسب لشحنتك
                    </p>
                </div>

                <div className="flex items-center gap-2 w-full lg:w-80">
                    <div className="relative flex-1">
                        <Search
                            className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none"
                            strokeWidth={1.5}
                        />
                        <input
                            type="text"
                            placeholder="بحث برقم الشحنة"
                            className="w-full h-10 bg-zinc-900 text-white border border-zinc-700 rounded-xl ps-9 pe-3 text-xs sm:text-sm placeholder:text-zinc-500 focus:border-zinc-500 outline-none transition-colors"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
                        />
                    </div>
                    <button
                        type="button"
                        onClick={() => handleSearch({ key: 'Enter' })}
                        className="h-10 px-4 rounded-xl bg-brand-primary hover:bg-orange-600 text-white text-xs sm:text-sm font-medium transition-colors shrink-0 cursor-pointer"
                    >
                        بحث
                    </button>
                </div>
            </header>

            {/* Shipment Summary Card */}
            <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                {/* Summary Header Bar */}
                <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                            ملخص الشحنة
                        </span>
                        {(shipment.trackingNumber || shipment.displayId) && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                <bdi dir="ltr">{shipment.trackingNumber || shipment.displayId}</bdi>
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-zinc-700 dark:text-zinc-200">
                        <MapPin className="h-4 w-4 text-brand-primary shrink-0" strokeWidth={1.5} />
                        <span>{String(shipment.pickupCity || '—')}</span>
                        <ArrowLeft className="h-3.5 w-3.5 text-zinc-400 shrink-0" strokeWidth={1.5} />
                        <span>{String(shipment.destinationCity || '—')}</span>
                    </div>
                </div>

                {/* Specs Grid */}
                <div className="p-5 space-y-4">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                                <Package className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
                                <span>نوع البضاعة</span>
                            </div>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                {String(getGoodsTypeLabel(shipment.goodsType, shipment.otherGoodsType) || '—')}
                            </p>
                        </div>

                        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                                <Weight className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
                                <span>الوزن</span>
                            </div>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                                {typeof shipment.weight === 'object' || !shipment.weight ? '—' : `${formatNumber(shipment.weight)} كجم`}
                            </p>
                        </div>

                        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                                <Calendar className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
                                <span>تاريخ الإنشاء</span>
                            </div>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {shipment.createdAt
                                    ? new Date(shipment.createdAt).toLocaleDateString('ar-EG', {
                                        day: 'numeric',
                                        month: 'long',
                                        year: 'numeric'
                                    })
                                    : '—'}
                            </p>
                        </div>

                        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 p-3.5">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                                <Users className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
                                <span>العروض المقدّمة</span>
                            </div>
                            <p className="text-sm font-semibold text-brand-primary tabular-nums">
                                {formatNumber(filteredOffers.length)} عرض
                            </p>
                        </div>
                    </div>

                    {shipment.description && (
                        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-4 py-3">
                            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                                وصف الشحنة
                            </p>
                            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                                {shipment.description}
                            </p>
                        </div>
                    )}
                </div>
            </section>

            {/* Offers List */}
            <section className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <h2 className="text-base sm:text-lg !font-semibold text-zinc-900 dark:text-zinc-100">
                            العروض المقدّمة
                        </h2>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-zinc-200/80 dark:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-300 tabular-nums">
                            {formatNumber(filteredOffers.length)}
                        </span>
                    </div>
                </div>

                {filteredOffers.length > 0 ? (
                    <div className="bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-3 sm:p-4 space-y-3.5">
                        {filteredOffers.map((offer) => {
                            const offerId = offer.id || offer._id
                            const isAccepted = offer.status === 'accepted'
                            const isNegotiating = negotiatingOfferId === offerId
                            const isBusy = actionOfferId === offerId
                            const originalAmount = parseFloat(offer.amount || 0)
                            const activeAmount = parseFloat(offer.negotiatedAmount || offer.amount || 0)
                            const hasCounterOffer =
                                Boolean(offer.negotiatedAmount) &&
                                parseFloat(offer.negotiatedAmount) !== originalAmount
                            const captainAgreedToNegotiation =
                                !isAnyOfferAccepted &&
                                Boolean(offer.negotiatedAmount) &&
                                (offer.negotiatorRole === 'driver' ||
                                    originalAmount === parseFloat(offer.negotiatedAmount))
                            const ratingValue =
                                offer.driver?.averageRating ??
                                offer.driver?.score ??
                                offer.driver?.rating
                            const plateNumber = offer.driver?.vehicleDetails?.[0]?.vehicle_plate_number
                            const vehicleLabel = getVehicleTypeLabel(
                                offer.driver?.vehicleDetails?.[0]?.vehicle_type ||
                                offer.driver?.vehicleType ||
                                offer.vehicleType
                            )
                            const offerNotes =
                                typeof offer.notes === 'string' && offer.notes.trim()
                                    ? offer.notes.trim()
                                    : null

                            return (
                                <article
                                    key={offerId}
                                    className={cn(
                                        'bg-white dark:bg-zinc-900 border rounded-xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none space-y-4 transition-colors',
                                        isAccepted
                                            ? 'border-emerald-500/80 dark:border-emerald-500/60 ring-1 ring-emerald-500/20'
                                            : 'border-zinc-300/80 dark:border-zinc-800'
                                    )}
                                >
                                    {/* Top Row: Driver & Offer Metrics */}
                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-zinc-200/80 dark:border-zinc-800">
                                        {/* Driver Info */}
                                        <div className="flex items-center gap-3.5 min-w-0">
                                            <div className="h-14 w-14 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center overflow-hidden shrink-0">
                                                {offer.driver?.driverDetails?.profile_picture ? (
                                                    <img
                                                        src={offer.driver.driverDetails.profile_picture}
                                                        className="h-full w-full object-cover"
                                                        alt={offer.driver?.full_name || 'كابتن'}
                                                    />
                                                ) : (
                                                    <Truck className="h-6 w-6 text-zinc-400" strokeWidth={1.5} />
                                                )}
                                            </div>

                                            <div className="min-w-0 space-y-1.5">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h3 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                                        {offer.driver?.full_name || 'كابتن شحن'}
                                                    </h3>
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/60 text-xs font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
                                                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                                                        <span>
                                                            {ratingValue != null ? Number(ratingValue).toFixed(1) : '0.0'}
                                                        </span>
                                                    </span>
                                                </div>

                                                <div className="flex items-center flex-wrap gap-2 text-xs">
                                                    {vehicleLabel && (
                                                        <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 font-medium">
                                                            {vehicleLabel}
                                                        </span>
                                                    )}
                                                    {plateNumber && (
                                                        <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-medium">
                                                            <bdi dir="ltr">{plateNumber}</bdi>
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* ETA & Price */}
                                        <div className="grid grid-cols-2 gap-3 lg:min-w-[300px]">
                                            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-2.5">
                                                <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-0.5">
                                                    <Clock className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
                                                    <span>يصل خلال</span>
                                                </div>
                                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                                    {formatEstimatedTime(offer.estimatedTime || offer.estimated_time)}
                                                </p>
                                            </div>

                                            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-2.5">
                                                <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-0.5">
                                                    {hasCounterOffer ? 'عرض مضاد' : 'قيمة العرض'}
                                                </p>
                                                <div className="flex items-baseline gap-1.5 flex-wrap">
                                                    {hasCounterOffer && (
                                                        <span className="text-xs font-medium text-zinc-400 line-through tabular-nums">
                                                            {formatNumber(originalAmount)}
                                                        </span>
                                                    )}
                                                    <span className="text-lg font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                                                        {formatNumber(activeAmount)}
                                                    </span>
                                                    <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                                        ج.م
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Captain agreed to customer's counter-offer */}
                                    {captainAgreedToNegotiation && (
                                        <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 rounded-xl flex items-center gap-3">
                                            <CheckCircle2
                                                className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0"
                                                strokeWidth={1.5}
                                            />
                                            <div>
                                                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                                                    وافق الكابتن على السعر المقترح
                                                </p>
                                                <p className="text-xs text-emerald-700/80 dark:text-emerald-400/80 mt-0.5">
                                                    اضغط على «قبول العرض» لتأكيد الشحنة مع هذا الكابتن
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Driver Notes */}
                                    {offerNotes && (
                                        <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-4 py-3">
                                            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                                                ملاحظات الكابتن
                                            </p>
                                            <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                                                {offerNotes}
                                            </p>
                                        </div>
                                    )}

                                    {/* Actions */}
                                    {isAccepted ? (
                                        <div className="w-full h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center gap-2 text-sm font-semibold">
                                            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                                            <span>تم قبول هذا العرض</span>
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                                                <div className="flex items-center gap-2">
                                                    {!isAnyOfferAccepted && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRejectOffer(offerId)}
                                                            disabled={isBusy}
                                                            className="flex-1 sm:flex-none h-10 px-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-white dark:bg-zinc-900 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                                                        >
                                                            رفض
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => handleNegotiateClick(offerId)}
                                                        disabled={isAnyOfferAccepted || isBusy}
                                                        className={cn(
                                                            'flex-1 sm:flex-none h-10 px-4 rounded-xl border text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer',
                                                            isNegotiating
                                                                ? 'border-brand-primary bg-brand-primary/10 text-brand-primary'
                                                                : 'border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                                                        )}
                                                    >
                                                        {isNegotiating ? 'إلغاء التفاوض' : 'تفاوض على السعر'}
                                                    </button>
                                                </div>

                                                {!isAnyOfferAccepted && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleAcceptOffer(offerId)}
                                                        disabled={isBusy}
                                                        className="w-full sm:w-auto h-10 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                                                    >
                                                        {isBusy ? (
                                                            <Loading minimal />
                                                        ) : (
                                                            <span>قبول العرض</span>
                                                        )}
                                                    </button>
                                                )}
                                            </div>

                                            {/* Negotiation Panel */}
                                            {isNegotiating && (
                                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800">
                                                    <div className="relative flex-1">
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            placeholder="أدخل السعر المقترح"
                                                            autoFocus
                                                            className="w-full h-10 bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-xl ps-3.5 pe-12 text-sm font-medium text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:border-brand-primary transition-colors tabular-nums"
                                                            value={negotiationPrice}
                                                            onChange={(e) => setNegotiationPrice(e.target.value)}
                                                            onKeyDown={(e) => e.key === 'Enter' && submitNegotiation(offerId)}
                                                        />
                                                        <span className="absolute end-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-400 pointer-events-none">
                                                            ج.م
                                                        </span>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() => submitNegotiation(offerId)}
                                                        disabled={submittingNegotiation}
                                                        className="h-10 px-5 rounded-xl bg-brand-primary hover:bg-orange-600 text-white text-xs sm:text-sm font-medium transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                                                    >
                                                        {submittingNegotiation ? (
                                                            <Loading minimal />
                                                        ) : (
                                                            <span>إرسال المقترح</span>
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </article>
                            )
                        })}
                    </div>
                ) : (
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-10 sm:p-14 text-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none">
                        <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center mx-auto mb-4 text-zinc-400">
                            <Users className="h-5 w-5" strokeWidth={1.5} />
                        </div>
                        <h3 className="text-base sm:text-lg !font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                            لا توجد عروض حتى الآن
                        </h3>
                        <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                            ستظهر العروض هنا فور تقديمها من الكباتن
                        </p>
                    </div>
                )}
            </section>
        </div>
    )
}
