import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    Package,
    MapPin,
    Truck,
    ShieldCheck,
    Calendar,
    Weight,
    Maximize,
    User,
    Phone,
    Banknote,
    Star,
    MessageCircle,
    TrendingUp,
    ChevronLeft,
    ArrowRight,
    ExternalLink
} from 'lucide-react'
import { Loading } from '@/components/ui/Loading'
import { toast } from 'react-hot-toast'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { cn } from '@/lib/utils'
import { getGoodsTypeLabel, getStatusStyles, getVehicleTypeLabel, mapShipmentData } from '@/utils/shipmentUtils'
import { shipmentService } from '@/services/shipmentService'
import { useAuthStore } from '@/store/useAuthStore'
import { useShipmentStore } from '@/store/useShipmentStore'

const numberFormatter = new Intl.NumberFormat('en-US')

export const ShipmentDetailsPage = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { role } = useAuthStore()
    const { shipments = [] } = useShipmentStore()
    const [shipment, setShipment] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [score, setScore] = useState(5)
    const [comment, setComment] = useState('')
    const [isSubmittingReview, setIsSubmittingReview] = useState(false)
    const [isReviewed, setIsReviewed] = useState(false)

    const fetchShipment = async () => {
        setIsLoading(true)
        try {
            const matched = shipments.find(
                (s) => String(s.id) === String(id) || String(s._id) === String(id)
            )
            const lookupKey = matched?.trackingNumber || id
            const data = await shipmentService.getShipmentById(lookupKey)
            setShipment(mapShipmentData(data))
        } catch (error) {
            console.error('Failed to fetch shipment details:', error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchShipment()
    }, [id])

    const shipmentOffers = shipment?.bids || []
    const acceptedOffer = shipmentOffers.find((o) => o.status === 'accepted')

    const handleReviewSubmit = async () => {
        try {
            setIsSubmittingReview(true)
            await shipmentService.submitReview(shipment?.id || id, { score, comment })
            toast.success('تم إرسال تقييمك')
            setIsReviewed(true)
            fetchShipment()
        } catch (error) {
            console.error('Failed to submit review:', error)
            toast.error(error.message || 'تعذّر إرسال التقييم')
        } finally {
            setIsSubmittingReview(false)
        }
    }

    const formatDimension = (value) => {
        if (!value) return '—'
        const num = parseFloat(value)
        return isNaN(num) ? '—' : numberFormatter.format(Number(num.toFixed(2)))
    }

    if (isLoading) {
        return <Loading text="جاري تحميل تفاصيل الشحنة" />
    }

    if (!shipment) {
        return (
            <div className="py-16 px-6 text-center flex flex-col items-center justify-center bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 max-w-lg mx-auto my-8 font-cairo">
                <div className="h-12 w-12 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-400 mb-4">
                    <Package className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <h2 className="text-lg !font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                    الشحنة غير موجودة
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                    تعذّر العثور على هذه الشحنة أو قد لا تملك صلاحية عرضها
                </p>
                <button
                    type="button"
                    onClick={() => navigate(role === 'driver' ? '/driver/available' : '/customer/shipments')}
                    className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium hover:bg-zinc-800 dark:hover:bg-white transition-colors duration-150 cursor-pointer"
                >
                    العودة إلى {role === 'driver' ? 'الشحنات المتاحة' : 'شحناتي'}
                </button>
            </div>
        )
    }

    const statusStyle = getStatusStyles(shipment.status)
    const canEdit = role === 'customer' && ['في انتظار العروض', 'عروض رهن المراجعة'].includes(shipment.status)
    const isDeliveredForCustomer =
        role === 'customer' && (shipment.status === 'تم التسليم' || shipment.status === 'delivered')
    const hasExistingReview =
        Boolean(shipment.review) || Boolean(shipment.ratings && shipment.ratings.length > 0) || isReviewed
    const existingScore =
        shipment.review?.score || shipment.ratings?.[0]?.score || shipment.review?.rating || score
    const hasDimensions = Boolean(
        shipment.length ||
            shipment.width ||
            shipment.height ||
            shipment.dimensions?.length ||
            shipment.dimensions?.width ||
            shipment.dimensions?.height
    )
    const shipmentImageUrl = shipment.shipment_image || shipment.shipmentImage
    const hasValidImage = Boolean(shipmentImageUrl && !shipmentImageUrl.includes('transparent.png'))
    const vehicle = acceptedOffer?.driver?.vehicleDetails?.[0]

    const renderRatingBlock = () => {
        if (!isDeliveredForCustomer) return null

        if (!hasExistingReview) {
            return (
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 text-zinc-100 space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-[10px] bg-white/[0.06] border border-white/10 flex items-center justify-center text-brand-primary shrink-0">
                            <Star className="h-4 w-4" strokeWidth={1.5} />
                        </div>
                        <div>
                            <h3 className="text-base !font-semibold text-white leading-[1.35]">
                                تقييم الكابتن
                            </h3>
                            <p className="text-xs font-normal text-zinc-400">
                                قيّم تعامل الكابتن وجودة التوصيل
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center justify-center gap-2 py-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <button
                                key={star}
                                type="button"
                                onClick={() => setScore(star)}
                                aria-label={`تقييم ${star} من 5`}
                                className="p-1 rounded-lg hover:bg-white/[0.06] transition-colors duration-150 cursor-pointer"
                            >
                                <Star
                                    className={cn(
                                        'h-7 w-7 transition-colors duration-150',
                                        score >= star
                                            ? 'fill-brand-primary text-brand-primary'
                                            : 'text-zinc-600 fill-transparent'
                                    )}
                                    strokeWidth={1.5}
                                />
                            </button>
                        ))}
                    </div>

                    <textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="أضف ملاحظة اختيارية حول الخدمة"
                        className="w-full h-24 bg-white/[0.04] border border-white/10 rounded-xl p-3.5 text-sm font-normal text-white placeholder:text-zinc-500 outline-none focus:border-brand-primary transition-colors duration-150 resize-none"
                    />

                    <button
                        type="button"
                        onClick={handleReviewSubmit}
                        disabled={isSubmittingReview}
                        className="w-full h-10 bg-brand-primary hover:bg-[#e54900] disabled:opacity-60 text-white rounded-[10px] text-sm font-medium flex items-center justify-center transition-colors duration-150 cursor-pointer"
                    >
                        {isSubmittingReview ? <Loading minimal={true} className="text-white" /> : 'إرسال التقييم'}
                    </button>
                </div>
            )
        }

        return (
            <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-[10px] bg-emerald-100/80 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
                    </div>
                    <div>
                        <h4 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                            تم تسجيل تقييمك
                        </h4>
                        <p className="text-xs font-normal text-zinc-600 dark:text-zinc-400">
                            شكراً لتقييمك
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                            key={star}
                            className={cn(
                                'h-4 w-4',
                                existingScore >= star
                                    ? 'fill-amber-500 text-amber-500'
                                    : 'text-zinc-300 dark:text-zinc-700'
                            )}
                            strokeWidth={1.5}
                        />
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6 font-cairo" dir="rtl">
            {/* Page Header — Crisp Solid Charcoal Anchor */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-2.5">
                        <button
                            type="button"
                            onClick={() => navigate(role === 'driver' ? '/driver/available' : '/customer/shipments')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors duration-150 cursor-pointer"
                        >
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>{role === 'driver' ? 'العودة إلى الشحنات المتاحة' : 'العودة إلى شحناتي'}</span>
                        </button>

                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white">
                                تفاصيل الشحنة
                            </h1>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/10 text-zinc-100 border border-white/15">
                                <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', statusStyle.dot)} />
                                <span>{shipment.status}</span>
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white/[0.07] border border-white/10 text-zinc-200 font-medium select-all">
                                <bdi dir="ltr">{shipment.displayId}</bdi>
                            </span>

                            {shipment.deliveryOtp && shipment.deliveryOtp !== '---' && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-primary/20 border border-brand-primary/40 text-orange-300 font-medium">
                                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                                    <span>كود التسليم:</span>
                                    <bdi dir="ltr" className="font-semibold text-white">
                                        {shipment.deliveryOtp}
                                    </bdi>
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        {role === 'customer' && (
                            <>
                                {canEdit && (
                                    <button
                                        type="button"
                                        onClick={() => navigate(`/customer/edit/${shipment.trackingNumber || shipment.id}`)}
                                        className="inline-flex items-center justify-center h-10 px-4 rounded-[10px] text-sm font-medium text-zinc-100 bg-white/10 border border-white/15 hover:bg-white/15 transition-colors duration-150 cursor-pointer"
                                    >
                                        تعديل الشحنة
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => navigate(`/customer/tracking/${shipment.trackingNumber || shipment.id}`)}
                                    className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] text-sm font-medium text-white bg-brand-primary hover:bg-[#e54900] transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                                >
                                    تتبع المسار
                                </button>
                            </>
                        )}

                        {role === 'driver' && (
                            <button
                                type="button"
                                onClick={() => navigate(`/driver/available/${shipment.id}/submit`)}
                                className="inline-flex items-center justify-center gap-1.5 h-10 px-5 rounded-[10px] text-sm font-medium text-white bg-brand-primary hover:bg-[#e54900] transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                            >
                                <span>تقديم عرض سعر</span>
                                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        )}
                    </div>
                </div>
            </header>

            {/* Incoming Offers Notice */}
            {!acceptedOffer && shipment.bidsCount > 0 && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 bg-orange-50/70 dark:bg-brand-primary/10 border border-brand-primary/25 rounded-2xl">
                    <div className="flex items-center gap-3.5">
                        <div className="h-10 w-10 rounded-[10px] bg-white dark:bg-zinc-900 border border-brand-primary/25 flex items-center justify-center text-brand-primary shrink-0">
                            <TrendingUp className="h-4 w-4" strokeWidth={1.5} />
                        </div>
                        <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                                <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                    عروض مقدّمة على الشحنة
                                </h2>
                                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-brand-primary text-white text-xs font-semibold tabular-nums">
                                    {numberFormatter.format(shipment.bidsCount)}
                                </span>
                            </div>
                            <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-300">
                                يمكنك مقارنة الأسعار واختيار العرض المناسب
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate(role === 'customer' ? `/customer/bids/${shipment.trackingNumber || shipment.id}` : '#')}
                        className="w-full sm:w-auto inline-flex items-center justify-center h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-white text-[13px] font-medium transition-colors duration-150 cursor-pointer shrink-0"
                    >
                        مراجعة العروض
                    </button>
                </div>
            )}

            {/* Mobile Rating Block */}
            {isDeliveredForCustomer && <div className="lg:hidden">{renderRatingBlock()}</div>}

            {/* Main 2-Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Main Column (2/3) */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Route Card */}
                    <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2.5">
                            <span className="h-7 w-7 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                                <MapPin className="h-4 w-4" strokeWidth={1.5} />
                            </span>
                            <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                المسار
                            </h2>
                        </div>

                        <div className="p-5">
                            <div className="bg-zinc-100/70 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/70 rounded-xl p-4 flex flex-col md:flex-row md:items-start gap-5">
                                <div className="flex-1 min-w-0 space-y-1.5">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2.5 w-2.5 rounded-full bg-brand-primary shrink-0" />
                                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                            نقطة الانطلاق
                                        </span>
                                    </div>
                                    <p className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                                        {shipment.pickupGovernorate}، {shipment.pickupCity}
                                    </p>
                                    {shipment.pickupAddress && (
                                        <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 leading-[1.6]">
                                            {shipment.pickupAddress}
                                        </p>
                                    )}
                                </div>

                                <div
                                    aria-hidden="true"
                                    className="hidden md:flex items-center justify-center w-16 pt-6 shrink-0"
                                >
                                    <span className="w-full border-t border-dashed border-zinc-400/70 dark:border-zinc-600" />
                                </div>

                                <div className="flex-1 min-w-0 space-y-1.5 md:text-end">
                                    <div className="flex items-center md:justify-end gap-2">
                                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-500 shrink-0" />
                                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                            نقطة التسليم
                                        </span>
                                    </div>
                                    <p className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                                        {shipment.destinationGovernorate}، {shipment.destinationCity}
                                    </p>
                                    {shipment.destinationAddress && (
                                        <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 leading-[1.6]">
                                            {shipment.destinationAddress}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Goods Details Card */}
                    <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2.5">
                            <span className="h-7 w-7 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                                <Package className="h-4 w-4" strokeWidth={1.5} />
                            </span>
                            <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                مواصفات البضاعة
                            </h2>
                        </div>

                        <div className="p-5 space-y-5">
                            {/* Metadata Grid — Distinct Recessed Tiles */}
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
                                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-3 space-y-1">
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                        نوع الشحنة
                                    </p>
                                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                        {getGoodsTypeLabel(shipment.goodsType)}
                                    </p>
                                </div>

                                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-3 space-y-1">
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                        الوزن
                                    </p>
                                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                                        <Weight className="h-3.5 w-3.5 text-brand-primary shrink-0" strokeWidth={1.5} />
                                        <span>{formatDimension(shipment.weight)} كجم</span>
                                    </p>
                                </div>

                                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-3 space-y-1">
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                        تاريخ النشر
                                    </p>
                                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5 text-zinc-500 shrink-0" strokeWidth={1.5} />
                                        <span>
                                            {shipment.createdAt
                                                ? format(new Date(shipment.createdAt), 'dd MMMM yyyy', { locale: ar })
                                                : '—'}
                                        </span>
                                    </p>
                                </div>

                                {hasDimensions && (
                                    <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-3 space-y-1">
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                            الأبعاد (سم)
                                        </p>
                                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                                            <Maximize className="h-3.5 w-3.5 text-zinc-500 shrink-0" strokeWidth={1.5} />
                                            <bdi dir="ltr">
                                                {formatDimension(shipment.length || shipment.dimensions?.length)} ×{' '}
                                                {formatDimension(shipment.width || shipment.dimensions?.width)} ×{' '}
                                                {formatDimension(shipment.height || shipment.dimensions?.height)}
                                            </bdi>
                                        </p>
                                    </div>
                                )}

                                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-3 space-y-1">
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                        المركبة المطلوبة
                                    </p>
                                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                                        <Truck className="h-3.5 w-3.5 text-zinc-500 shrink-0" strokeWidth={1.5} />
                                        <span>{shipment.truckType || 'أي مركبة مناسبة'}</span>
                                    </p>
                                </div>
                            </div>

                            {/* Description & Notes */}
                            <div className="space-y-2">
                                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                    وصف الشحنة والتعليمات
                                </p>
                                <div className="bg-zinc-100/70 dark:bg-zinc-800/50 p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-700/70 space-y-3">
                                    <p className="text-sm font-normal text-zinc-800 dark:text-zinc-200 leading-[1.7]">
                                        {shipment.description || 'لا يوجد وصف إضافي'}
                                    </p>
                                    {shipment.note && shipment.note !== 'لا يوجد ملاحظات' && (
                                        <div className="pt-3 border-t border-zinc-200 dark:border-zinc-700/70 space-y-1">
                                            <p className="text-xs font-medium text-[#c73b00] dark:text-brand-primary">
                                                ملاحظات إضافية
                                            </p>
                                            <p className="text-[13px] font-normal text-zinc-700 dark:text-zinc-300 leading-[1.6]">
                                                {shipment.note}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Shipment Image */}
                            {hasValidImage && (
                                <div className="pt-5 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                            صورة الشحنة
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => window.open(shipmentImageUrl, '_blank')}
                                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-brand-primary transition-colors duration-150 cursor-pointer"
                                        >
                                            <span>عرض بالحجم الكامل</span>
                                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                                        </button>
                                    </div>
                                    <div className="w-56 h-56 sm:w-64 sm:h-64 aspect-square rounded-xl overflow-hidden border border-zinc-200/90 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-950">
                                        <img
                                            src={shipmentImageUrl}
                                            alt="صورة الشحنة"
                                            onClick={() => window.open(shipmentImageUrl, '_blank')}
                                            className="w-full h-full object-cover cursor-pointer"
                                        />
                                    </div>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Accepted Driver & Vehicle Card */}
                    {acceptedOffer && (
                        <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                            <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5">
                                    <span className="h-7 w-7 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                                        <Truck className="h-4 w-4" strokeWidth={1.5} />
                                    </span>
                                    <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                        بيانات الكابتن والمركبة
                                    </h2>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900/50 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                                    <span>كابتن موثّق</span>
                                </span>
                            </div>

                            {/* Driver Row */}
                            <div className="p-5 border-b border-zinc-100 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-3.5">
                                    <div className="h-14 w-14 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 overflow-hidden shrink-0 flex items-center justify-center text-zinc-500">
                                        {acceptedOffer.driver?.driverDetails?.profile_picture ? (
                                            <img
                                                src={acceptedOffer.driver.driverDetails.profile_picture}
                                                alt={acceptedOffer.driver.full_name}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <User className="h-6 w-6" strokeWidth={1.5} />
                                        )}
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                            {acceptedOffer.driver?.full_name || acceptedOffer.driverName}
                                        </h3>
                                        <div className="flex flex-wrap items-center gap-3 text-[13px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Phone className="h-3.5 w-3.5" strokeWidth={1.5} />
                                                <bdi dir="ltr">{acceptedOffer.driver?.phone_number || '—'}</bdi>
                                            </span>
                                            <span className="text-zinc-300 dark:text-zinc-700">·</span>
                                            <span className="inline-flex items-center gap-1 text-zinc-700 dark:text-zinc-300 font-medium">
                                                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" strokeWidth={1.5} />
                                                <span>
                                                    {acceptedOffer.driver?.averageRating ||
                                                        acceptedOffer.driver?.score ||
                                                        acceptedOffer.driver?.rating ||
                                                        '0.0'}
                                                </span>
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => (window.location.href = `tel:${acceptedOffer.driver?.phone_number || ''}`)}
                                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-white text-[13px] font-medium transition-colors duration-150 cursor-pointer"
                                    >
                                        <Phone className="h-4 w-4" strokeWidth={1.5} />
                                        <span>اتصال</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            window.open(`https://wa.me/${acceptedOffer.driver?.phone_number || ''}`, '_blank')
                                        }
                                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[13px] font-medium transition-colors duration-150 cursor-pointer"
                                    >
                                        <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                                        <span>واتساب</span>
                                    </button>
                                </div>
                            </div>

                            {/* Vehicle Specs & License Plate */}
                            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                            نوع المركبة
                                        </p>
                                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                            {getVehicleTypeLabel(vehicle?.vehicle_type) || 'نقل عام'}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                            الموديل
                                        </p>
                                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                            {vehicle?.vehicle_brand || '—'}
                                        </p>
                                    </div>
                                    <div className="space-y-1">
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                            اللون
                                        </p>
                                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                            {vehicle?.color || '—'}
                                        </p>
                                    </div>
                                </div>

                                {/* Egyptian License Plate */}
                                <div className="flex flex-col items-center justify-center p-4 bg-zinc-50/90 dark:bg-zinc-800/40 rounded-xl border border-zinc-200/70 dark:border-zinc-800">
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 mb-2.5">
                                        اللوحة المعدنية
                                    </p>
                                    <div className="bg-white dark:bg-zinc-950 rounded-lg overflow-hidden border border-zinc-300 dark:border-zinc-700 flex items-stretch h-11 w-full max-w-[230px]">
                                        <div className="w-1.5 bg-blue-600 shrink-0" />
                                        <div className="px-2.5 flex flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-900 border-e border-zinc-200 dark:border-zinc-800">
                                            <span className="text-[9px] font-medium text-zinc-500 leading-none">EGYPT</span>
                                            <span className="text-[10px] font-semibold text-blue-600 leading-none mt-1">مصر</span>
                                        </div>
                                        <div
                                            className="flex-1 flex items-center justify-center bg-white dark:bg-zinc-950 font-semibold text-base text-zinc-900 dark:text-zinc-100 tabular-nums px-3"
                                            dir="ltr"
                                        >
                                            {vehicle?.vehicle_plate_number || '—'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}
                </div>

                {/* Sidebar Column (1/3) */}
                <aside className="space-y-6">
                    {/* Desktop Rating Block */}
                    {isDeliveredForCustomer && <div className="hidden lg:block">{renderRatingBlock()}</div>}

                    {/* Costs Card */}
                    <div className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 text-zinc-100 space-y-5 shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                        <div className="flex items-center gap-2.5 pb-4 border-b border-white/10">
                            <div className="h-8 w-8 rounded-lg bg-brand-primary/15 border border-brand-primary/30 flex items-center justify-center text-brand-primary">
                                <Banknote className="h-4 w-4" strokeWidth={1.5} />
                            </div>
                            <h2 className="text-base !font-semibold text-white">التكلفة</h2>
                        </div>

                        <div className="pb-4 border-b border-white/10 space-y-1">
                            <p className="text-xs font-normal text-zinc-400">
                                {acceptedOffer ? 'السعر النهائي' : 'السعر المتفق عليه'}
                            </p>
                            {acceptedOffer ? (
                                <p className="text-2xl font-semibold text-white tabular-nums">
                                    {numberFormatter.format(Number(acceptedOffer.amount))}{' '}
                                    <span className="text-sm font-normal text-orange-300">ج.م</span>
                                </p>
                            ) : (
                                <p className="text-base font-medium text-zinc-300">لم يُحدد بعد</p>
                            )}
                        </div>

                        <div className="space-y-2.5 text-[13px]">
                            <div className="flex justify-between items-center text-zinc-400">
                                <span>رسوم المنصة</span>
                                <span className="text-zinc-100 font-medium">شاملة</span>
                            </div>
                            <div className="flex justify-between items-center text-zinc-400">
                                <span>التأمين</span>
                                <span className="text-zinc-100 font-medium">
                                    {shipment.insuranceRequested ? 'مفعّل' : 'غير مفعّل'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Sender Card */}
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2.5">
                            <span className="h-2 w-2 rounded-full bg-brand-primary shrink-0" />
                            <h2 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                بيانات المرسل
                            </h2>
                        </div>

                        <div className="p-5 divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
                            <div className="flex items-center justify-between gap-3 pb-3">
                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">الاسم</span>
                                <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                    {shipment.senderName}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3 pt-3">
                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">رقم الهاتف</span>
                                <span className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                                    <bdi dir="ltr">{shipment.senderPhone}</bdi>
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Recipient Card */}
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2.5">
                            <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-500 shrink-0" />
                            <h2 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                بيانات المستلم
                            </h2>
                        </div>

                        <div className="p-5 divide-y divide-zinc-100 dark:divide-zinc-800/80 text-sm">
                            <div className="flex items-center justify-between gap-3 pb-3">
                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">الاسم</span>
                                <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                    {shipment.recipientName}
                                </span>
                            </div>
                            <div className="flex items-center justify-between gap-3 pt-3">
                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">رقم الهاتف</span>
                                <span className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                                    <bdi dir="ltr">{shipment.recipientPhone}</bdi>
                                </span>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    )
}
