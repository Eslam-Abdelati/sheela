import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    MapPin,
    Truck,
    Box,
    Calendar,
    Weight,
    Maximize,
    Navigation,
    CheckCircle2,
    ShieldCheck,
    ArrowRight,
    AlertCircle,
    Phone,
    Clock,
    Map,
    Lock,
    TrendingUp,
    ExternalLink,
    X
} from 'lucide-react'
import { Loading } from '@/components/ui/Loading'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle
} from '@/components/ui/Dialog'
import { useAuthStore } from '@/store/useAuthStore'
import { toast } from 'react-hot-toast'
import {
    getStatusStyles,
    getGoodsTypeLabel,
    mapShipmentData,
    formatEstimatedTime
} from '@/utils/shipmentUtils'
import { shipmentService } from '@/services/shipmentService'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { cn } from '@/lib/utils'

const numberFormatter = new Intl.NumberFormat('en-US')

export const DriverShipmentDetails = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { user } = useAuthStore()

    const [shipment, setShipment] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [updating, setUpdating] = useState(false)
    const [isOtpModalOpen, setIsOtpModalOpen] = useState(false)
    const [otpValue, setOtpValue] = useState('')
    const [isConfirmingDelivery, setIsConfirmingDelivery] = useState(false)
    const [showBidModal, setShowBidModal] = useState(false)
    const [bidForm, setBidForm] = useState({
        amount: '',
        days: '',
        hours: '',
        minutes: '',
        note: ''
    })
    const [bidErrors, setBidErrors] = useState({})
    const [submittingBid, setSubmittingBid] = useState(false)
    const [showNegotiateInput, setShowNegotiateInput] = useState(false)
    const [negotiateAmount, setNegotiateAmount] = useState('')

    useEffect(() => {
        fetchShipmentDetails()
    }, [id])

    const formatDimension = (value) => {
        if (!value) return '—'
        const num = parseFloat(value)
        return isNaN(num) ? '—' : numberFormatter.format(Number(num.toFixed(2)))
    }

    const fetchShipmentDetails = async () => {
        try {
            setLoading(true)
            const data = await shipmentService.getShipmentById(id)
            setShipment(data.status_original ? data : mapShipmentData(data))
            setError(null)
        } catch (err) {
            console.error('Fetch error:', err)
            setError('تعذّر تحميل تفاصيل الشحنة')
        } finally {
            setLoading(false)
        }
    }

    const handleSubmitBid = async (e) => {
        if (e) e.preventDefault()
        const errors = {}

        const amount = parseFloat(bidForm.amount)
        const totalMinutes =
            parseInt(bidForm.days || 0) * 24 * 60 +
            parseInt(bidForm.hours || 0) * 60 +
            parseInt(bidForm.minutes || 0)

        if (!bidForm.amount || amount <= 0) {
            errors.amount = 'يرجى إدخال سعر صحيح'
        }

        if (totalMinutes <= 0) {
            errors.time = 'يرجى تحديد المدة المتوقعة للتوصيل'
        }

        if (Object.keys(errors).length > 0) {
            setBidErrors(errors)
            toast.error('يرجى إكمال البيانات المطلوبة')
            return
        }

        try {
            setSubmittingBid(true)
            setBidErrors({})
            const bidData = {
                amount,
                estimatedTime: totalMinutes,
                note: bidForm.note?.trim() || null,
                shipmentId: Number(shipment?.id || id)
            }

            await shipmentService.submitBid(bidData)
            toast.success('تم تقديم العرض')
            setShowBidModal(false)
            setBidForm({ amount: '', days: '', hours: '', minutes: '', note: '' })
            fetchShipmentDetails()
        } catch (err) {
            toast.error(err.message || 'تعذّر تقديم العرض')
        } finally {
            setSubmittingBid(false)
        }
    }

    const handleAcceptNegotiatedPrice = async () => {
        try {
            setUpdating(true)
            await shipmentService.negotiateBid(myBid.id, myBid.negotiatedAmount)
            toast.success('تم قبول العرض')
            fetchShipmentDetails()
        } catch (err) {
            toast.error(err.message || 'تعذّر قبول العرض')
        } finally {
            setUpdating(false)
        }
    }

    const handleNegotiateSubmit = async () => {
        if (!negotiateAmount || isNaN(negotiateAmount) || parseFloat(negotiateAmount) <= 0) {
            toast.error('يرجى إدخال سعر صحيح')
            return
        }

        try {
            setUpdating(true)
            await shipmentService.negotiateBid(myBid.id, negotiateAmount)
            toast.success('تم إرسال عرض التفاوض')
            setShowNegotiateInput(false)
            setNegotiateAmount('')
            fetchShipmentDetails()
        } catch (err) {
            toast.error(err.message || 'تعذّر إرسال عرض التفاوض')
        } finally {
            setUpdating(false)
        }
    }

    const handleStartNavigation = async () => {
        try {
            setUpdating(true)
            await shipmentService.updateShipmentStatus(shipment?.id || id)
            toast.success('تم بدء الرحلة')
            fetchShipmentDetails()
        } catch {
            toast.error('تعذّر تحديث الحالة')
        } finally {
            setUpdating(false)
        }
    }

    const handleArrived = async () => {
        try {
            setUpdating(true)
            await shipmentService.updateShipmentStatus(shipment?.id || id)
            toast.success('تم تأكيد الوصول')
            fetchShipmentDetails()
        } catch {
            toast.error('تعذّر تأكيد الوصول')
        } finally {
            setUpdating(false)
        }
    }

    const handleConfirmDelivery = async () => {
        if (otpValue.length < 4) {
            toast.error('يرجى إدخال الرمز كاملاً')
            return
        }

        try {
            setIsConfirmingDelivery(true)
            await shipmentService.confirmDelivery(shipment?.id || id, { otp: otpValue })
            toast.success('تم تأكيد التسليم')
            setIsOtpModalOpen(false)
            setOtpValue('')
            fetchShipmentDetails()
        } catch (err) {
            toast.error(err.message || 'الرمز غير صحيح')
        } finally {
            setIsConfirmingDelivery(false)
        }
    }

    const openInGoogleMaps = (gov, city, address) => {
        const query = encodeURIComponent(`${address || ''} ${city || ''} ${gov || ''}`)
        window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank')
    }

    if (loading) return <Loading text="جاري تحميل تفاصيل الشحنة" />

    if (error || !shipment) {
        return (
            <div
                className="py-16 px-6 text-center flex flex-col items-center justify-center bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-300/80 dark:border-zinc-800 max-w-lg mx-auto my-8 font-cairo"
                dir="rtl"
            >
                <div className="h-12 w-12 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-900/50 flex items-center justify-center text-red-600 dark:text-red-400 mb-4">
                    <AlertCircle className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <h2 className="text-lg !font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                    تعذّر عرض الشحنة
                </h2>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                    {error || 'لم يتم العثور على هذه الشحنة'}
                </p>
                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium hover:bg-zinc-800 dark:hover:bg-white transition-colors duration-150 cursor-pointer"
                >
                    العودة للخلف
                </button>
            </div>
        )
    }

    const rawStatus = shipment.status_original || shipment.status
    const statusStyle = getStatusStyles(rawStatus)

    const hasMyBid = shipment.bids && shipment.bids.length > 0
    const myBid = hasMyBid ? shipment.bids[0] : null
    const isOfferAccepted = myBid?.status === 'accepted' || myBid?.status === 'تم قبول العرض'
    const isPickupInProgress = rawStatus === 'pickup_in_progress' || rawStatus === 'قيد التنفيذ'
    const isDeliveryInProgress = rawStatus === 'delivery_in_progress' || rawStatus === 'جاري التوصيل'
    const isArrived = rawStatus === 'arrived' || rawStatus === 'تم الوصول'
    const isDelivered = rawStatus === 'delivered' || rawStatus === 'تم التسليم'
    const canSeeContacts =
        isOfferAccepted ||
        shipment.driver_id === user?.id ||
        shipment.driverId === user?.id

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

    const offerHeading =
        isOfferAccepted && isPickupInProgress
            ? 'تم قبول عرضك'
            : isOfferAccepted
                ? 'السعر المتفق عليه'
                : myBid?.negotiatedAmount
                    ? 'عرض مقابل من العميل'
                    : 'عرضك الحالي'

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-24 lg:pb-10 font-cairo" dir="rtl">
            {/* Header Anchor — Solid Charcoal */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-2.5">
                        <button
                            type="button"
                            onClick={() => navigate('/driver/available')}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors duration-150 cursor-pointer"
                        >
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>العودة إلى الشحنات المتاحة</span>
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
                            <span className="text-zinc-400">{getGoodsTypeLabel(shipment.goodsType)}</span>
                        </div>
                    </div>

                    {!hasMyBid && (
                        <button
                            type="button"
                            onClick={() => setShowBidModal(true)}
                            className="hidden lg:inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer shrink-0"
                        >
                            تقديم عرض سعر
                        </button>
                    )}
                </div>
            </header>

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
                                مسار الشحنة
                            </h2>
                        </div>

                        <div className="p-5">
                            <div className="bg-zinc-100/70 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/70 rounded-xl p-4 flex flex-col md:flex-row md:items-start gap-5">
                                {/* Pickup */}
                                <div className="flex-1 min-w-0 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-brand-primary shrink-0" />
                                            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                                نقطة الانطلاق
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                openInGoogleMaps(
                                                    shipment.pickupGovernorate,
                                                    shipment.pickupCity,
                                                    shipment.pickupAddress
                                                )
                                            }
                                            className="inline-flex items-center gap-1 text-xs font-medium text-brand-primary hover:underline cursor-pointer"
                                        >
                                            <Map className="h-3.5 w-3.5" strokeWidth={1.5} />
                                            <span>الخريطة</span>
                                        </button>
                                    </div>
                                    <p className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                                        {shipment.pickupPoint}
                                    </p>
                                    {shipment.pickupAddress && (
                                        <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 leading-[1.6]">
                                            {shipment.pickupAddress}
                                        </p>
                                    )}
                                </div>

                                <div
                                    aria-hidden="true"
                                    className="hidden md:flex items-center justify-center w-14 pt-6 shrink-0"
                                >
                                    <span className="w-full border-t border-dashed border-zinc-400/70 dark:border-zinc-600" />
                                </div>

                                {/* Destination */}
                                <div className="flex-1 min-w-0 space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 shrink-0" />
                                            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                                نقطة التسليم
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                openInGoogleMaps(
                                                    shipment.destinationGovernorate,
                                                    shipment.destinationCity,
                                                    shipment.destinationAddress
                                                )
                                            }
                                            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                                        >
                                            <Map className="h-3.5 w-3.5" strokeWidth={1.5} />
                                            <span>الخريطة</span>
                                        </button>
                                    </div>
                                    <p className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100">
                                        {shipment.destinationPoint}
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

                    {/* Specifications Card */}
                    <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2.5">
                            <span className="h-7 w-7 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                                <Box className="h-4 w-4" strokeWidth={1.5} />
                            </span>
                            <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                مواصفات البضاعة
                            </h2>
                        </div>

                        <div className="p-5 space-y-5">
                            {/* Metadata Grid */}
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
                            {(shipment.description || (shipment.note && shipment.note !== 'لا يوجد ملاحظات')) && (
                                <div className="space-y-2">
                                    <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                        وصف الشحنة والملاحظات
                                    </p>
                                    <div className="bg-zinc-100/70 dark:bg-zinc-800/50 p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-700/70 space-y-3">
                                        {shipment.description && (
                                            <p className="text-sm font-normal text-zinc-800 dark:text-zinc-200 leading-[1.7]">
                                                {shipment.description}
                                            </p>
                                        )}
                                        {shipment.note && shipment.note !== 'لا يوجد ملاحظات' && (
                                            <div className={cn(shipment.description && 'pt-3 border-t border-zinc-200 dark:border-zinc-700/70', 'space-y-1')}>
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
                            )}

                            {/* Square Shipment Image */}
                            {hasValidImage && (
                                <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2.5">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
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
                </div>

                {/* Sidebar Column (1/3) */}
                <aside className="space-y-6">
                    {/* Offer Summary & Actions */}
                    <div
                        className={cn(
                            'fixed bottom-0 inset-x-0 lg:static bg-white dark:bg-zinc-900 lg:bg-transparent lg:dark:bg-transparent border-t lg:border-none border-zinc-200 dark:border-zinc-800 p-4 lg:p-0 z-40 lg:z-auto',
                            showBidModal && 'opacity-0 pointer-events-none lg:opacity-100 lg:pointer-events-auto'
                        )}
                    >
                        {updating ? (
                            <Loading section={true} text="جاري تنفيذ الطلب" />
                        ) : (
                            <div className="space-y-4">
                                {hasMyBid && (
                                    <div className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 text-zinc-100 space-y-4 shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                                        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                                            <div className="flex items-center gap-2">
                                                {myBid?.negotiatedAmount ? (
                                                    <TrendingUp className="h-4 w-4 text-amber-400" strokeWidth={1.5} />
                                                ) : (
                                                    <CheckCircle2 className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
                                                )}
                                                <h3 className="text-xs !font-medium text-zinc-300">
                                                    {offerHeading}
                                                </h3>
                                            </div>
                                            <span className="inline-flex items-center gap-1 text-xs text-zinc-400 tabular-nums">
                                                <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                                                <span>{formatEstimatedTime(myBid?.estimated_time || myBid?.estimatedTime)}</span>
                                            </span>
                                        </div>

                                        <div className="flex items-baseline gap-2 tabular-nums">
                                            <span className="text-2xl font-semibold text-white">
                                                {numberFormatter.format(
                                                    Number(myBid?.negotiatedAmount || myBid?.amount) || 0
                                                )}
                                            </span>
                                            <span className="text-sm font-normal text-orange-300">ج.م</span>
                                            {myBid?.negotiatedAmount && (
                                                <span className="text-xs text-zinc-500 line-through ms-1">
                                                    {numberFormatter.format(Number(myBid.amount) || 0)} ج.م
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Dynamic Action Controls */}
                                {hasMyBid ? (
                                    <div className="space-y-3">
                                        {myBid?.negotiatedAmount && !isOfferAccepted ? (
                                            !showNegotiateInput ? (
                                                <div className="flex items-center gap-2.5">
                                                    <button
                                                        type="button"
                                                        onClick={handleAcceptNegotiatedPrice}
                                                        className="flex-1 h-11 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer"
                                                    >
                                                        <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                                                        <span>قبول العرض</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setNegotiateAmount(myBid.negotiatedAmount.toString())
                                                            setShowNegotiateInput(true)
                                                        }}
                                                        className="flex-1 h-11 rounded-[10px] bg-white dark:bg-zinc-900 border border-amber-500/70 text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-sm font-medium transition-colors duration-150 cursor-pointer"
                                                    >
                                                        تفاوض مجدداً
                                                    </button>
                                                </div>
                                            ) : (
                                                <div className="p-4 bg-white dark:bg-zinc-900 border border-amber-300 dark:border-amber-800 rounded-2xl space-y-3">
                                                    <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300 block">
                                                        السعر المقترح الجديد (ج.م)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        value={negotiateAmount}
                                                        autoFocus
                                                        onChange={(e) => setNegotiateAmount(e.target.value)}
                                                        placeholder="0"
                                                        className="w-full h-11 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 focus:border-amber-500 rounded-[10px] px-3.5 text-sm font-medium text-zinc-900 dark:text-zinc-100 tabular-nums outline-none"
                                                    />
                                                    <div className="flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={handleNegotiateSubmit}
                                                            disabled={updating}
                                                            className="flex-1 h-10 rounded-[10px] bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium flex items-center justify-center transition-colors duration-150 cursor-pointer"
                                                        >
                                                            {updating ? (
                                                                <Loading minimal={true} className="text-white" />
                                                            ) : (
                                                                'إرسال السعر'
                                                            )}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setShowNegotiateInput(false)
                                                                setNegotiateAmount('')
                                                            }}
                                                            className="h-10 px-4 rounded-[10px] text-sm font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
                                                        >
                                                            إلغاء
                                                        </button>
                                                    </div>
                                                </div>
                                            )
                                        ) : isOfferAccepted && isPickupInProgress ? (
                                            <button
                                                type="button"
                                                onClick={handleStartNavigation}
                                                disabled={updating}
                                                className="w-full h-11 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                                            >
                                                <Navigation className="h-4 w-4" strokeWidth={1.5} />
                                                <span>بدء الرحلة</span>
                                            </button>
                                        ) : isOfferAccepted && isDeliveryInProgress ? (
                                            <button
                                                type="button"
                                                onClick={handleArrived}
                                                disabled={updating}
                                                className="w-full h-11 rounded-[10px] bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                                            >
                                                <MapPin className="h-4 w-4" strokeWidth={1.5} />
                                                <span>تأكيد الوصول</span>
                                            </button>
                                        ) : isOfferAccepted && isArrived ? (
                                            <button
                                                type="button"
                                                onClick={() => setIsOtpModalOpen(true)}
                                                disabled={updating}
                                                className="w-full h-11 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                                            >
                                                <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
                                                <span>تأكيد التسليم</span>
                                            </button>
                                        ) : isDelivered ? (
                                            <div className="w-full h-11 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-900/50 flex items-center justify-center gap-2 text-sm font-medium">
                                                <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
                                                <span>تم تسليم الشحنة</span>
                                            </div>
                                        ) : (
                                            <div className="w-full h-11 rounded-[10px] bg-emerald-50/80 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-900/50 flex items-center justify-center gap-2 text-sm font-medium">
                                                <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                                                <span>{isOfferAccepted ? 'تم قبول عرضك' : 'تم تقديم عرضك'}</span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setShowBidModal(true)}
                                        className="w-full h-11 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium flex items-center justify-center transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                                    >
                                        تقديم عرض سعر
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Contacts Card */}
                    <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800">
                            <h2 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                بيانات التواصل
                            </h2>
                        </div>

                        <div className="p-5">
                            {canSeeContacts ? (
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between gap-3 p-3.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl">
                                        <div className="min-w-0 space-y-0.5">
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                المرسل
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                                {shipment.senderName}
                                            </p>
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                <bdi dir="ltr">{shipment.senderPhone}</bdi>
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label="الاتصال بالمرسل"
                                            onClick={() => window.open(`tel:${shipment.senderPhone}`)}
                                            className="h-9 w-9 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-white rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
                                        >
                                            <Phone className="h-4 w-4" strokeWidth={1.5} />
                                        </button>
                                    </div>

                                    <div className="flex items-center justify-between gap-3 p-3.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl">
                                        <div className="min-w-0 space-y-0.5">
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                المستلم
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                                {shipment.recipientName}
                                            </p>
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                <bdi dir="ltr">{shipment.recipientPhone}</bdi>
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            aria-label="الاتصال بالمستلم"
                                            onClick={() => window.open(`tel:${shipment.recipientPhone}`)}
                                            className="h-9 w-9 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer"
                                        >
                                            <Phone className="h-4 w-4" strokeWidth={1.5} />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="p-5 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 rounded-xl text-center space-y-2.5">
                                    <div className="h-10 w-10 bg-white dark:bg-zinc-900 border border-amber-200/80 dark:border-amber-800 text-amber-600 dark:text-amber-400 rounded-[10px] flex items-center justify-center mx-auto">
                                        <Lock className="h-4 w-4" strokeWidth={1.5} />
                                    </div>
                                    <p className="text-[13px] font-normal text-amber-900 dark:text-amber-300 leading-[1.6]">
                                        تظهر بيانات المرسل والمستلم بعد قبول عرضك على الشحنة
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                </aside>
            </div>

            {/* Submit Bid Dialog */}
            <Dialog open={showBidModal} onOpenChange={setShowBidModal}>
                <DialogContent
                    className="w-[92%] sm:max-w-[440px] rounded-2xl p-0 overflow-hidden font-cairo shadow-[0_12px_32px_rgba(0,0,0,0.14)] border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 [&>button]:right-auto [&>button]:left-4"
                    dir="rtl"
                >
                    <div className="px-5 py-4 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 space-y-1">
                        <DialogTitle className="text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                            تقديم عرض سعر
                        </DialogTitle>
                        <DialogDescription className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                            أدخل السعر والمدة المتوقعة للتوصيل
                        </DialogDescription>
                    </div>

                    <form onSubmit={handleSubmitBid} className="p-5 space-y-4">
                        {/* Price Input */}
                        <div className="space-y-1.5">
                            <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                السعر المقترح (ج.م)
                            </label>
                            <input
                                type="number"
                                value={bidForm.amount}
                                autoFocus
                                onChange={(e) => {
                                    setBidForm({ ...bidForm, amount: e.target.value })
                                    if (bidErrors.amount) setBidErrors({ ...bidErrors, amount: null })
                                }}
                                placeholder="0"
                                className={cn(
                                    'w-full h-11 bg-zinc-50 dark:bg-zinc-800/60 border rounded-[10px] px-3.5 text-base font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums outline-none focus:bg-white dark:focus:bg-zinc-900 transition-colors duration-150',
                                    bidErrors.amount
                                        ? 'border-red-500'
                                        : 'border-zinc-200/90 dark:border-zinc-700 focus:border-zinc-400'
                                )}
                            />
                            {bidErrors.amount && (
                                <p className="text-xs font-normal text-red-600 dark:text-red-400">
                                    {bidErrors.amount}
                                </p>
                            )}
                        </div>

                        {/* Estimated Time Grid */}
                        <div className="space-y-1.5">
                            <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                المدة المتوقعة للتوصيل
                            </label>
                            <div className="grid grid-cols-3 gap-2.5">
                                {[
                                    { key: 'days', label: 'أيام' },
                                    { key: 'hours', label: 'ساعات' },
                                    { key: 'minutes', label: 'دقائق' }
                                ].map((t) => (
                                    <div key={t.key} className="space-y-1 text-center">
                                        <input
                                            type="number"
                                            min="0"
                                            value={bidForm[t.key]}
                                            onChange={(e) => {
                                                setBidForm({ ...bidForm, [t.key]: e.target.value })
                                                if (bidErrors.time) setBidErrors({ ...bidErrors, time: null })
                                            }}
                                            placeholder="0"
                                            className={cn(
                                                'w-full h-10 bg-zinc-50 dark:bg-zinc-800/60 border rounded-[10px] px-2 text-center text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums outline-none focus:bg-white dark:focus:bg-zinc-900 transition-colors duration-150',
                                                bidErrors.time
                                                    ? 'border-red-500'
                                                    : 'border-zinc-200/90 dark:border-zinc-700 focus:border-zinc-400'
                                            )}
                                        />
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                            {t.label}
                                        </p>
                                    </div>
                                ))}
                            </div>
                            {bidErrors.time && (
                                <p className="text-xs font-normal text-red-600 dark:text-red-400">
                                    {bidErrors.time}
                                </p>
                            )}
                        </div>

                        {/* Notes */}
                        <div className="space-y-1.5">
                            <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                ملاحظات إضافية (اختياري)
                            </label>
                            <textarea
                                value={bidForm.note || ''}
                                onChange={(e) => setBidForm({ ...bidForm, note: e.target.value })}
                                placeholder="ملاحظة اختيارية للعميل"
                                className="w-full h-24 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/90 dark:border-zinc-700 focus:border-zinc-400 focus:bg-white dark:focus:bg-zinc-900 rounded-xl p-3 text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none transition-colors duration-150 resize-none"
                            />
                        </div>

                        <div className="flex gap-2.5 pt-1">
                            <button
                                type="submit"
                                disabled={submittingBid}
                                className="flex-1 h-11 bg-brand-primary hover:bg-[#e54900] disabled:opacity-60 text-white rounded-[10px] text-sm font-medium flex items-center justify-center transition-colors duration-150 cursor-pointer"
                            >
                                {submittingBid ? <Loading minimal={true} className="text-white" /> : 'إرسال العرض'}
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowBidModal(false)}
                                className="h-11 px-4 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-[10px] text-sm font-medium transition-colors duration-150 cursor-pointer"
                            >
                                إلغاء
                            </button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* OTP Confirmation Modal */}
            {isOtpModalOpen && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-zinc-950/50 font-cairo"
                    onClick={() => {
                        if (!isConfirmingDelivery) {
                            setIsOtpModalOpen(false)
                            setOtpValue('')
                        }
                    }}
                >
                    <div
                        className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] w-full max-w-sm overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <ShieldCheck className="h-4 w-4 text-emerald-600" strokeWidth={1.5} />
                                <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                    تأكيد رمز الاستلام
                                </h3>
                            </div>
                            <button
                                type="button"
                                disabled={isConfirmingDelivery}
                                onClick={() => {
                                    setIsOtpModalOpen(false)
                                    setOtpValue('')
                                }}
                                aria-label="إغلاق"
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60 transition-colors duration-150 cursor-pointer"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        <div className="p-5 sm:p-6 space-y-5">
                            <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 leading-[1.6]">
                                اطلب رمز التسليم المكوّن من 4 أرقام من المستلم لإتمام الرحلة.
                            </p>

                            <input
                                type="text"
                                inputMode="numeric"
                                dir="ltr"
                                maxLength={4}
                                value={otpValue}
                                autoFocus
                                onChange={(e) => setOtpValue(e.target.value.replace(/\D/g, ''))}
                                placeholder="----"
                                className="w-full h-14 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/90 dark:border-zinc-700 rounded-xl text-center text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums tracking-[0.4em] focus:border-emerald-600 focus:bg-white dark:focus:bg-zinc-900 transition-colors duration-150 outline-none"
                            />

                            <div className="flex flex-col gap-2">
                                <button
                                    type="button"
                                    onClick={handleConfirmDelivery}
                                    disabled={isConfirmingDelivery || otpValue.length < 4}
                                    className="w-full h-11 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-[10px] text-sm font-medium flex items-center justify-center transition-colors duration-150 cursor-pointer"
                                >
                                    {isConfirmingDelivery ? (
                                        <Loading minimal={true} className="text-white" />
                                    ) : (
                                        'تأكيد التسليم'
                                    )}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsOtpModalOpen(false)
                                        setOtpValue('')
                                    }}
                                    disabled={isConfirmingDelivery}
                                    className="w-full h-10 text-sm font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 rounded-[10px] hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
                                >
                                    إلغاء
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
