import { useState, useMemo, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
    MapPin,
    Truck,
    Phone,
    MessageSquare,
    CheckCircle2,
    Search,
    AlertCircle,
    XCircle,
    Star,
    Clock,
    ShieldCheck,
    ArrowRight
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { shipmentService } from '@/services/shipmentService'
import { useShipmentStore } from '@/store/useShipmentStore'
import { getStatusStyles } from '@/utils/shipmentUtils'
import { Loading } from '@/components/ui/Loading'

const numberFormatter = new Intl.NumberFormat('en-US')

export const ShipmentTracking = () => {
    const { id } = useParams()
    const navigate = useNavigate()
    const { shipments = [] } = useShipmentStore()
    const [searchQuery, setSearchQuery] = useState('')
    const [shipment, setShipment] = useState(null)
    const [acceptedOffer, setAcceptedOffer] = useState(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        const fetchTrackingData = async () => {
            if (!id) {
                setShipment(null)
                setAcceptedOffer(null)
                return
            }

            setLoading(true)
            try {
                const matched = shipments.find(
                    (s) => String(s.id) === String(id) || String(s._id) === String(id)
                )
                const lookupKey = matched?.trackingNumber || id
                const data = await shipmentService.getShipmentById(lookupKey)
                setShipment(data)

                if (data.bids && Array.isArray(data.bids)) {
                    const accepted = data.bids.find((b) => b.status === 'accepted')
                    if (accepted) {
                        setAcceptedOffer({
                            driverName: accepted.driver?.full_name || 'كابتن شحن',
                            driverImage: accepted.driver?.driverDetails?.profile_picture,
                            driverPhone: accepted.driver?.phone_number,
                            amount: accepted.amount,
                            estimatedTime: accepted.estimatedTime,
                            driverRating:
                                accepted.driver?.averageRating ||
                                accepted.driver?.score ||
                                accepted.driver?.rating ||
                                '0.0'
                        })
                    } else {
                        setAcceptedOffer(null)
                    }
                }
            } catch (error) {
                console.error('Failed to fetch tracking data:', error)
                setShipment(null)
                setAcceptedOffer(null)
            } finally {
                setLoading(false)
            }
        }

        fetchTrackingData()
    }, [id])

    const handleSearch = (e) => {
        e.preventDefault()
        if (searchQuery.trim()) {
            navigate(`/customer/tracking/${searchQuery.trim()}`)
            setSearchQuery('')
        }
    }

    const steps = useMemo(() => {
        const status = shipment?.status || ''
        const statusOriginal = (shipment?.status_original || '').toLowerCase()

        const isCancelled =
            statusOriginal === 'canceled' ||
            statusOriginal === 'cancelled' ||
            status.includes('ملغي')
        const isDelivered =
            statusOriginal === 'delivered' ||
            status.includes('تم التسليم')
        const isArrived =
            isDelivered ||
            statusOriginal === 'arrived' ||
            status.includes('تم الوصول')
        const isDelivering =
            isArrived ||
            statusOriginal === 'delivery_in_progress' ||
            status.includes('جاري التوصيل') ||
            status.includes('وفي الطريق')
        const isReceived =
            isDelivering ||
            status.includes('تم الاستلام') ||
            status.includes('تم التحميل')
        const isPickupInProgress =
            isReceived ||
            statusOriginal === 'pickup_in_progress' ||
            status.includes('قيد التنفيذ') ||
            status.includes('في الطريق للاستلام')
        const isAccepted = !!acceptedOffer || isPickupInProgress

        const createdTime = shipment?.createdAt
            ? new Date(shipment.createdAt).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
              })
            : '—'

        const baseSteps = [
            {
                label: 'تم إنشاء الشحنة',
                time: createdTime,
                completed: true
            },
            {
                label: 'تم قبول العرض',
                time: isAccepted ? 'مكتمل' : 'بانتظار الاختيار',
                completed: isAccepted
            }
        ]

        if (isCancelled) {
            return [
                ...baseSteps,
                {
                    label: 'تم إلغاء الشحنة',
                    time: 'ملغي',
                    completed: false,
                    isCancelled: true
                }
            ]
        }

        return [
            ...baseSteps,
            {
                label: 'في الطريق للاستلام',
                time: isReceived ? 'مكتمل' : isPickupInProgress ? 'جاري التوجه' : '—',
                completed: isReceived,
                active: isPickupInProgress && !isReceived
            },
            {
                label: 'تم الاستلام',
                time: isReceived ? 'مكتمل' : '—',
                completed: isReceived,
                active: status.includes('تم الاستلام') && !isDelivering
            },
            {
                label: 'جاري التوصيل',
                time: isArrived ? 'مكتمل' : isDelivering ? 'الآن' : '—',
                completed: isArrived,
                active: isDelivering && !isArrived
            },
            {
                label: 'تم الوصول',
                time: isDelivered ? 'مكتمل' : isArrived ? 'بانتظار تأكيد التسليم' : '—',
                completed: isDelivered,
                active: isArrived && !isDelivered
            },
            {
                label: 'تم التسليم',
                time: isDelivered ? 'مكتمل' : '—',
                completed: isDelivered,
                active: isDelivered
            }
        ]
    }, [shipment, acceptedOffer])

    const completedCount = steps.filter((s) => s.completed).length
    const progressPercent = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0

    const renderSearchBar = () => (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-3 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                    <Search
                        className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none"
                        strokeWidth={1.5}
                    />
                    <input
                        type="text"
                        placeholder="أدخل رقم التتبع (مثال: SH-2048)"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-11 ps-10 pe-4 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700/80 rounded-[10px] text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                    />
                </div>
                <button
                    type="submit"
                    className="h-11 px-6 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer shrink-0"
                >
                    تتبع
                </button>
            </form>
        </div>
    )

    if (loading) {
        return <Loading text="جاري تحميل بيانات التتبع" />
    }

    if (!id || !shipment) {
        return (
            <div className="space-y-6 font-cairo" dir="rtl">
                <header className="space-y-1">
                    <h1 className="text-2xl sm:text-[28px] leading-[1.35] !font-semibold text-zinc-900 dark:text-zinc-100">
                        تتبع الشحنات
                    </h1>
                    <p className="text-sm leading-[1.6] text-zinc-600 dark:text-zinc-400 font-normal">
                        أدخل رقم التتبع لمعرفة حالة الشحنة ومراحل التوصيل
                    </p>
                </header>

                {renderSearchBar()}

                <div className="py-14 px-6 text-center flex flex-col items-center justify-center bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-300/80 dark:border-zinc-800 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none">
                    <div
                        className={cn(
                            'h-12 w-12 rounded-xl border flex items-center justify-center mb-4',
                            id
                                ? 'bg-red-50 dark:bg-red-950/40 border-red-200/80 dark:border-red-900/50 text-red-600 dark:text-red-400'
                                : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-200/80 dark:border-zinc-700 text-brand-primary'
                        )}
                    >
                        {id ? (
                            <AlertCircle className="h-5 w-5" strokeWidth={1.5} />
                        ) : (
                            <MapPin className="h-5 w-5" strokeWidth={1.5} />
                        )}
                    </div>

                    <h2 className="text-lg !font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                        {id ? 'الشحنة غير موجودة' : 'ابدأ بتتبع شحنتك'}
                    </h2>
                    <p className="text-sm font-normal text-zinc-500 dark:text-zinc-400 max-w-md leading-[1.6] mb-6">
                        {id
                            ? 'لم يتم العثور على شحنة بهذا الرقم، تأكد من رقم التتبع وحاول مرة أخرى'
                            : 'أدخل رقم التتبع في شريط البحث أعلاه لمتابعة حالة الشحنة ومراحل التوصيل'}
                    </p>

                    {id && (
                        <button
                            type="button"
                            onClick={() => navigate('/customer/shipments')}
                            className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-white text-sm font-medium transition-colors duration-150 cursor-pointer"
                        >
                            العودة إلى شحناتي
                        </button>
                    )}
                </div>
            </div>
        )
    }

    const statusStyle = getStatusStyles(shipment.status)
    const isCancelled = shipment.status === 'ملغي'

    return (
        <div className="space-y-6 font-cairo" dir="rtl">
            {/* Search Bar */}
            {renderSearchBar()}

            {/* Cancelled Alert */}
            {isCancelled && (
                <div className="bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-2xl p-4 flex items-start gap-3 text-red-700 dark:text-red-400">
                    <XCircle className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <div className="space-y-0.5">
                        <h3 className="text-sm !font-semibold">هذه الشحنة ملغاة</h3>
                        <p className="text-[13px] font-normal text-red-600/90 dark:text-red-400/80 leading-[1.6]">
                            تم إلغاء هذه الشحنة وتوقّفت متابعتها
                        </p>
                    </div>
                </div>
            )}

            {/* Header Anchor — Solid Charcoal */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="space-y-2.5">
                        <button
                            type="button"
                            onClick={() => navigate(`/customer/shipments/${shipment.trackingNumber || shipment.id}`)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors duration-150 cursor-pointer"
                        >
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>العودة إلى تفاصيل الشحنة</span>
                        </button>

                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white">
                                تتبع الشحنة
                            </h1>
                            <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-white/[0.08] border border-white/10 text-xs font-medium text-zinc-200 tabular-nums select-all">
                                <bdi dir="ltr">{shipment.displayId || shipment.id}</bdi>
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-white/10 text-zinc-100 border border-white/15">
                                <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', statusStyle.dot)} />
                                <span>{shipment.status}</span>
                            </span>
                        </div>

                        {/* Route Summary */}
                        <div className="flex flex-wrap items-center gap-2.5 text-sm text-zinc-300 pt-0.5">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-brand-primary shrink-0" />
                                <span>
                                    {shipment.pickupGovernorate}، {shipment.pickupCity}
                                </span>
                            </span>
                            <span
                                aria-hidden="true"
                                className="w-8 border-t border-dashed border-zinc-600"
                            />
                            <span className="inline-flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                                <span>
                                    {shipment.destinationGovernorate}، {shipment.destinationCity}
                                </span>
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                            type="button"
                            disabled={!acceptedOffer || isCancelled}
                            onClick={() =>
                                acceptedOffer?.driverPhone &&
                                (window.location.href = `tel:${acceptedOffer.driverPhone}`)
                            }
                            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 disabled:bg-white/10 disabled:text-zinc-500 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors duration-150 cursor-pointer"
                        >
                            <Phone className="h-4 w-4" strokeWidth={1.5} />
                            <span>اتصال بالكابتن</span>
                        </button>

                        <button
                            type="button"
                            disabled={true}
                            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[10px] bg-white/[0.06] border border-white/10 text-zinc-400 text-sm font-medium cursor-not-allowed"
                        >
                            <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
                            <span>محادثة فورية</span>
                            <span className="text-[11px] text-zinc-500">(قريباً)</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* Main 2-Column Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Main Column (2/3): Map Panel + Driver Card */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Live Map / Route Status Card */}
                    <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <span className="h-7 w-7 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                                    <MapPin className="h-4 w-4" strokeWidth={1.5} />
                                </span>
                                <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                    خريطة التتبع المباشر
                                </h2>
                            </div>
                            {!isCancelled && (
                                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 tabular-nums">
                                    نسبة الإنجاز {numberFormatter.format(progressPercent)}%
                                </span>
                            )}
                        </div>

                        <div className="p-5 space-y-5">
                            {/* Route Progress Bar (RTL fills from start/right) */}
                            {!isCancelled && (
                                <div className="space-y-2">
                                    <div className="h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-brand-primary transition-[width] duration-300"
                                            style={{ width: `${progressPercent}%` }}
                                        />
                                    </div>
                                    <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                                        <span>{shipment.pickupGovernorate}</span>
                                        <span>{shipment.destinationGovernorate}</span>
                                    </div>
                                </div>
                            )}

                            {/* Calm Map Surface */}
                            <div className="min-h-[280px] sm:min-h-[320px] rounded-xl bg-zinc-100/80 dark:bg-zinc-800/40 border border-zinc-200/80 dark:border-zinc-700/70 flex flex-col items-center justify-center p-6 text-center space-y-3">
                                <div className="h-12 w-12 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                                    <Truck className="h-5 w-5" strokeWidth={1.5} />
                                </div>
                                <div className="space-y-1 max-w-sm">
                                    <h3 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                        {shipment.status || 'بانتظار تحديث الحالة'}
                                    </h3>
                                    <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400 leading-[1.6]">
                                        {isCancelled
                                            ? 'توقّف التتبع لأن الشحنة ملغاة'
                                            : 'بانتظار بدء الرحلة لتحديث الموقع المباشر على الخريطة'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Assigned Driver Card */}
                    {acceptedOffer && (
                        <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                            <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
                                <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                    الكابتن المكلّف
                                </h2>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900/50 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                                    <span>كابتن موثّق</span>
                                </span>
                            </div>

                            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                                <div className="flex items-center gap-3.5">
                                    <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-700 dark:text-zinc-200 font-semibold overflow-hidden shrink-0">
                                        {acceptedOffer.driverImage ? (
                                            <img
                                                src={acceptedOffer.driverImage}
                                                alt={acceptedOffer.driverName}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            acceptedOffer.driverName.substring(0, 2)
                                        )}
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                            {acceptedOffer.driverName}
                                        </h3>
                                        <div className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400 tabular-nums">
                                            <Star
                                                className="h-3.5 w-3.5 text-amber-500 fill-amber-500"
                                                strokeWidth={1.5}
                                            />
                                            <span className="font-medium text-zinc-800 dark:text-zinc-200">
                                                {acceptedOffer.driverRating}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:min-w-[260px] tabular-nums">
                                    <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 space-y-0.5">
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 inline-flex items-center gap-1">
                                            <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                                            <span>الوصول المتوقع</span>
                                        </p>
                                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                            {acceptedOffer.estimatedTime
                                                ? `${numberFormatter.format(Number(acceptedOffer.estimatedTime))} دقيقة`
                                                : 'غير محدد'}
                                        </p>
                                    </div>

                                    <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 space-y-0.5">
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                            قيمة العرض
                                        </p>
                                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                            {numberFormatter.format(parseFloat(acceptedOffer.amount) || 0)}{' '}
                                            <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </section>
                    )}
                </div>

                {/* Side Column (1/3): Delivery Timeline */}
                <aside className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                    <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800">
                        <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                            مراحل التوصيل
                        </h2>
                    </div>

                    <div className="p-5">
                        <div className="relative">
                            <div
                                aria-hidden="true"
                                className="absolute top-3 start-[15px] bottom-3 w-px bg-zinc-200 dark:bg-zinc-800"
                            />
                            <ol className="space-y-6 relative">
                                {steps.map((step, i) => (
                                    <li key={i} className="flex gap-3.5 items-start">
                                        <div
                                            className={cn(
                                                'h-8 w-8 rounded-full flex items-center justify-center shrink-0 z-10 border-2 transition-colors duration-150',
                                                step.completed
                                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                                    : step.isCancelled
                                                        ? 'bg-red-600 border-red-600 text-white'
                                                        : step.active
                                                            ? 'bg-brand-primary border-brand-primary text-white ring-4 ring-brand-primary/15'
                                                            : 'bg-white dark:bg-zinc-900 border-zinc-300 dark:border-zinc-700 text-zinc-300 dark:text-zinc-600'
                                            )}
                                        >
                                            {step.completed ? (
                                                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                                            ) : step.isCancelled ? (
                                                <XCircle className="h-4 w-4" strokeWidth={1.75} />
                                            ) : (
                                                <span className="h-2 w-2 rounded-full bg-current" />
                                            )}
                                        </div>

                                        <div className="pt-1 space-y-0.5 min-w-0">
                                            <h3
                                                className={cn(
                                                    'text-sm leading-tight',
                                                    step.active
                                                        ? '!font-semibold text-brand-primary'
                                                        : step.isCancelled
                                                            ? '!font-semibold text-red-600 dark:text-red-400'
                                                            : step.completed
                                                                ? '!font-medium text-zinc-900 dark:text-zinc-100'
                                                                : '!font-normal text-zinc-400 dark:text-zinc-500'
                                                )}
                                            >
                                                {step.label}
                                            </h3>
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                {step.time}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    )
}
