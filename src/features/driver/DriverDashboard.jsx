import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    TrendingUp,
    MapPin,
    Truck,
    Package,
    ChevronLeft,
    Navigation,
    Phone,
    User as UserIcon,
    MessageSquare,
    CheckCircle2,
    Box,
    ArrowUpRight,
    ShieldCheck,
    Wallet,
    X
} from 'lucide-react'
import { useOfferStore } from '@/store/useOfferStore'
import { useAuthStore } from '@/store/useAuthStore'
import { toast } from 'react-hot-toast'
import { Loading } from '@/components/ui/Loading'
import { cn } from '@/utils/cn'
import { shipmentService } from '@/services/shipmentService'
import { getGoodsTypeLabel, mapShipmentData } from '@/utils/shipmentUtils'

const numberFormatter = new Intl.NumberFormat('en-US')

export const DriverDashboard = () => {
    const navigate = useNavigate()
    const { user } = useAuthStore()
    const { offers = [] } = useOfferStore()

    const [availableShipments, setAvailableShipments] = useState([])
    const [assignedShipments, setAssignedShipments] = useState([])
    const [isOnline, setIsOnline] = useState(true)
    const [loading, setLoading] = useState(true)
    const [stats, setStats] = useState(null)
    const [isOtpModalOpen, setIsOtpModalOpen] = useState(false)
    const [otpValue, setOtpValue] = useState('')
    const [isConfirmingDelivery, setIsConfirmingDelivery] = useState(false)
    const [selectedShipmentId, setSelectedShipmentId] = useState(null)

    const fetchDashboardData = async () => {
        try {
            const [availableRes, assignedRes, bidStatsRes, shipStatsRes] = await Promise.allSettled([
                shipmentService.searchAvailableShipments({ skip: 0, take: 3 }),
                shipmentService.getAssignedShipments({ skip: 0, take: 5 }),
                shipmentService.getBidDashboardStats(),
                shipmentService.getShipmentStats()
            ])

            if (availableRes.status === 'fulfilled') {
                const availableData = availableRes.value
                const availableList = (
                    availableData.data?.shipments ||
                    (Array.isArray(availableData.data) ? availableData.data : [])
                ).map(mapShipmentData)
                setAvailableShipments(availableList)
            }

            if (assignedRes.status === 'fulfilled') {
                const assignedData = assignedRes.value
                const assignedList = (
                    assignedData.data?.shipments ||
                    (Array.isArray(assignedData.data) ? assignedData.data : [])
                ).map(mapShipmentData)
                setAssignedShipments(assignedList)
            }

            if (bidStatsRes.status === 'fulfilled' || shipStatsRes.status === 'fulfilled') {
                const bidStats =
                    bidStatsRes.status === 'fulfilled'
                        ? bidStatsRes.value.data || bidStatsRes.value
                        : {}
                const shipStats =
                    shipStatsRes.status === 'fulfilled'
                        ? shipStatsRes.value.data || shipStatsRes.value
                        : {}
                setStats({
                    ...bidStats,
                    shipmentCounts: shipStats
                })
            }
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchDashboardData()
    }, [])

    const activeTrip = assignedShipments.find((s) => {
        const sStatusOriginal = (s.status_original || '').toLowerCase()
        const sStatusMapped = s.status || ''

        if (sStatusOriginal === 'delivered' || sStatusMapped === 'تم التسليم') return false
        if (
            sStatusOriginal === 'canceled' ||
            sStatusOriginal === 'cancelled' ||
            sStatusMapped === 'ملغي'
        ) {
            return false
        }
        return true
    })

    const totalEarnings = Number(stats?.total?.earnings || stats?.totalEarnings || 0)
    const monthlyGrowth = Number(stats?.monthly?.growth || stats?.monthlyGrowth || 0)
    const target = Number(stats?.target || 20000)
    const earningsProgress = Math.min(100, Math.max(0, Math.round((totalEarnings / target) * 100)))

    const handleStartNavigation = async (shipmentId) => {
        try {
            await shipmentService.updateShipmentStatus(shipmentId)
            toast.success('تم بدء الرحلة')
            fetchDashboardData()
        } catch (error) {
            console.error('Failed to start navigation:', error)
            toast.error(error.message || 'تعذّر بدء الرحلة')
        }
    }

    const handleArrived = async (shipmentId) => {
        try {
            await shipmentService.updateShipmentStatus(shipmentId)
            toast.success('تم تأكيد الوصول لموقع التسليم')
            fetchDashboardData()
        } catch (error) {
            console.error('Failed to confirm arrival:', error)
            toast.error(error.message || 'تعذّر تأكيد الوصول')
        }
    }

    const handleConfirmOtp = async () => {
        if (otpValue.length < 4) {
            toast.error('يرجى إدخال رمز الاستلام كاملاً')
            return
        }
        try {
            setIsConfirmingDelivery(true)
            await shipmentService.confirmDelivery(selectedShipmentId, { otp: otpValue })
            toast.success('تم تأكيد التسليم')
            setIsOtpModalOpen(false)
            setOtpValue('')
            fetchDashboardData()
        } catch (err) {
            toast.error(err.message || 'الرمز غير صحيح')
        } finally {
            setIsConfirmingDelivery(false)
        }
    }

    if (loading) {
        return <Loading text="جاري تحميل البيانات" />
    }

    const filteredAvailable = availableShipments.filter(
        (s) => String(s.id) !== String(activeTrip?.id)
    )

    const tripStats = [
        {
            label: 'إجمالي الرحلات',
            value: stats?.shipmentCounts?.totalShipments || 0,
            meta: 'كل الرحلات المسجّلة',
            icon: Package,
            dotClass: 'bg-zinc-400 dark:bg-zinc-500',
            valueClass: 'text-zinc-900 dark:text-zinc-100'
        },
        {
            label: 'قيد التنفيذ',
            value: stats?.shipmentCounts?.assignedShipments || 0,
            meta: 'رحلات موكلة إليك',
            icon: Truck,
            dotClass: 'bg-blue-600 dark:bg-blue-500',
            valueClass: 'text-blue-600 dark:text-blue-400'
        },
        {
            label: 'تم الوصول',
            value: stats?.shipmentCounts?.inProgressShipments || 0,
            meta: 'بانتظار تأكيد التسليم',
            icon: MapPin,
            dotClass: 'bg-brand-primary',
            valueClass: 'text-brand-primary'
        },
        {
            label: 'رحلات مكتملة',
            value: stats?.shipmentCounts?.completedShipments || 0,
            meta: 'تم تسليمها بنجاح',
            icon: CheckCircle2,
            dotClass: 'bg-emerald-600 dark:bg-emerald-500',
            valueClass: 'text-emerald-600 dark:text-emerald-400'
        }
    ]

    return (
        <div className="space-y-6 font-cairo" dir="rtl">
            {/* Master Header — Solid Charcoal Anchor */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white">
                                لوحة الكابتن
                            </h1>
                            <span
                                className={cn(
                                    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border',
                                    activeTrip || isOnline
                                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                        : 'bg-white/10 text-zinc-400 border-white/10'
                                )}
                            >
                                <span
                                    className={cn(
                                        'h-1.5 w-1.5 rounded-full',
                                        activeTrip || isOnline ? 'bg-emerald-400' : 'bg-zinc-500'
                                    )}
                                />
                                <span>
                                    {activeTrip
                                        ? 'في رحلة نشطة'
                                        : isOnline
                                            ? 'متاح لاستقبال الشحنات'
                                            : 'غير متاح حالياً'}
                                </span>
                            </span>
                        </div>

                        <p className="text-sm font-normal text-zinc-400">
                            {user?.full_name ? (
                                <>
                                    <span className="text-zinc-200 font-medium">{user.full_name}</span>
                                    <span className="mx-2 text-zinc-600">·</span>
                                </>
                            ) : null}
                            متابعة رحلاتك النشطة والشحنات المتاحة في منطقتك
                        </p>
                    </div>

                    {/* Controls: Availability Toggle + Actions */}
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsOnline(!isOnline)}
                            role="switch"
                            aria-checked={isOnline}
                            className="inline-flex items-center gap-2.5 h-10 px-3.5 rounded-[10px] bg-white/[0.06] border border-white/10 hover:bg-white/10 transition-colors duration-150 cursor-pointer"
                        >
                            <span
                                className={cn(
                                    'w-9 h-5 rounded-full p-0.5 transition-colors duration-150 flex items-center',
                                    isOnline ? 'bg-emerald-600 justify-start' : 'bg-zinc-600 justify-end'
                                )}
                            >
                                <span className="h-4 w-4 bg-white rounded-full block" />
                            </span>
                            <span className="text-xs font-medium text-zinc-200">
                                {isOnline ? 'متاح' : 'غير متاح'}
                            </span>
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/driver/active')}
                            className="inline-flex items-center justify-center h-10 px-4 rounded-[10px] bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium text-white transition-colors duration-150 cursor-pointer"
                        >
                            سجل رحلاتي
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate('/driver/available')}
                            className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                        >
                            الشحنات المتاحة
                        </button>
                    </div>
                </div>
            </header>

            {/* Trips Stats Grid (4 Cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {tripStats.map((stat) => (
                    <div
                        key={stat.label}
                        className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none flex flex-col justify-between gap-4"
                    >
                        <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <span className={cn('h-2 w-2 rounded-full shrink-0', stat.dotClass)} />
                                <span className="text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
                                    {stat.label}
                                </span>
                            </div>
                            <stat.icon
                                className="h-4 w-4 text-zinc-400 dark:text-zinc-500 shrink-0"
                                strokeWidth={1.5}
                            />
                        </div>

                        <div className="flex items-baseline justify-between gap-3">
                            <p
                                className={cn(
                                    'text-[28px] sm:text-[32px] leading-none font-semibold tabular-nums',
                                    stat.valueClass
                                )}
                            >
                                {numberFormatter.format(Number(stat.value) || 0)}
                            </p>
                            <span className="text-xs font-normal text-zinc-500 dark:text-zinc-500">
                                {stat.meta}
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* Main 2-Column Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Main Column (2/3): Active Trip + Available Shipments */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Active Trip Section */}
                    {activeTrip ? (
                        <section className="bg-white dark:bg-zinc-900 border border-brand-primary/35 dark:border-brand-primary/40 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                            <div className="px-5 py-3.5 bg-orange-50/70 dark:bg-brand-primary/15 border-b border-brand-primary/20 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <span className="h-2 w-2 rounded-full bg-brand-primary shrink-0" />
                                    <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                        الرحلة النشطة
                                    </h2>
                                </div>
                                <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-700 px-2.5 py-0.5 rounded-md tabular-nums">
                                    <bdi dir="ltr">{activeTrip.displayId}</bdi>
                                </span>
                            </div>

                            <div className="p-5 space-y-5">
                                {/* Goods & Status Row */}
                                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
                                    <div className="flex items-center gap-3">
                                        <div className="h-9 w-9 rounded-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                                            <Box className="h-4 w-4" strokeWidth={1.5} />
                                        </div>
                                        <div>
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                نوع الشحنة
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                                {getGoodsTypeLabel(activeTrip.goodsType)}
                                            </p>
                                        </div>
                                    </div>

                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-orange-50 dark:bg-brand-primary/15 border border-brand-primary/25 text-xs font-medium text-[#c73b00] dark:text-brand-primary">
                                        {activeTrip.status}
                                    </span>
                                </div>

                                {/* Pickup & Delivery Parties */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Pickup & Sender */}
                                    <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-4 space-y-3">
                                        <div className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                            <span className="h-2 w-2 rounded-full bg-brand-primary shrink-0" />
                                            <span>نقطة الانطلاق والمرسل</span>
                                        </div>
                                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-[1.5]">
                                            {activeTrip.pickupAddress || activeTrip.pickupPoint}
                                        </p>
                                        <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-zinc-200/70 dark:border-zinc-700/70">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <UserIcon
                                                    className="h-4 w-4 text-zinc-400 shrink-0"
                                                    strokeWidth={1.5}
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                                        {activeTrip.senderName || '—'}
                                                    </p>
                                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                        <bdi dir="ltr">{activeTrip.senderPhone || '—'}</bdi>
                                                    </p>
                                                </div>
                                            </div>
                                            {activeTrip.senderPhone && activeTrip.senderPhone !== '---' && (
                                                <a
                                                    href={`tel:${activeTrip.senderPhone}`}
                                                    aria-label="الاتصال بالمرسل"
                                                    className="h-9 w-9 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-white flex items-center justify-center shrink-0 transition-colors duration-150"
                                                >
                                                    <Phone className="h-4 w-4" strokeWidth={1.5} />
                                                </a>
                                            )}
                                        </div>
                                    </div>

                                    {/* Delivery & Recipient */}
                                    <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-4 space-y-3">
                                        <div className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                                            <span className="h-2 w-2 rounded-full bg-emerald-600 shrink-0" />
                                            <span>نقطة التسليم والمستلم</span>
                                        </div>
                                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-[1.5]">
                                            {activeTrip.destinationAddress || activeTrip.destinationPoint}
                                        </p>
                                        <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-zinc-200/70 dark:border-zinc-700/70">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <UserIcon
                                                    className="h-4 w-4 text-zinc-400 shrink-0"
                                                    strokeWidth={1.5}
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                                        {activeTrip.recipientName || '—'}
                                                    </p>
                                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                        <bdi dir="ltr">{activeTrip.recipientPhone || '—'}</bdi>
                                                    </p>
                                                </div>
                                            </div>
                                            {activeTrip.recipientPhone && activeTrip.recipientPhone !== '---' && (
                                                <a
                                                    href={`tel:${activeTrip.recipientPhone}`}
                                                    aria-label="الاتصال بالمستلم"
                                                    className="h-9 w-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center shrink-0 transition-colors duration-150"
                                                >
                                                    <Phone className="h-4 w-4" strokeWidth={1.5} />
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Trip Action Buttons */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                    <button
                                        type="button"
                                        className="h-11 rounded-[10px] border border-zinc-200/90 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                                    >
                                        <MessageSquare className="h-4 w-4 text-zinc-500" strokeWidth={1.5} />
                                        <span>محادثة</span>
                                    </button>

                                    {(() => {
                                        if (activeTrip.status === 'delivered' || activeTrip.status === 'تم التسليم') {
                                            return (
                                                <button
                                                    type="button"
                                                    disabled
                                                    className="h-11 rounded-[10px] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-900/50 text-sm font-medium flex items-center justify-center gap-2 cursor-default"
                                                >
                                                    <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                                                    <span>تم التسليم</span>
                                                </button>
                                            )
                                        }

                                        if (activeTrip.status === 'arrived' || activeTrip.status === 'تم الوصول') {
                                            return (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedShipmentId(activeTrip.id)
                                                        setIsOtpModalOpen(true)
                                                    }}
                                                    className="h-11 rounded-[10px] bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                                                >
                                                    <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
                                                    <span>تأكيد التسليم</span>
                                                </button>
                                            )
                                        }

                                        if (
                                            activeTrip.status === 'delivery_in_progress' ||
                                            activeTrip.status === 'جاري التوصيل' ||
                                            activeTrip.status?.includes('جاري')
                                        ) {
                                            return (
                                                <button
                                                    type="button"
                                                    onClick={() => handleArrived(activeTrip.id)}
                                                    className="h-11 rounded-[10px] bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                                                >
                                                    <MapPin className="h-4 w-4" strokeWidth={1.5} />
                                                    <span>تأكيد الوصول</span>
                                                </button>
                                            )
                                        }

                                        return (
                                            <button
                                                type="button"
                                                onClick={() => handleStartNavigation(activeTrip.id)}
                                                className="h-11 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                                            >
                                                <Navigation className="h-4 w-4" strokeWidth={1.5} />
                                                <span>بدء الرحلة</span>
                                            </button>
                                        )
                                    })()}
                                </div>
                            </div>
                        </section>
                    ) : (
                        <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                                <div className="h-10 w-10 rounded-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0">
                                    <Truck className="h-5 w-5" strokeWidth={1.5} />
                                </div>
                                <div className="space-y-0.5">
                                    <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                        لا توجد رحلة نشطة
                                    </h2>
                                    <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400">
                                        تصفّح الشحنات المتاحة وقدّم عرضك لبدء رحلة جديدة
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => navigate('/driver/available')}
                                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-white text-[13px] font-medium transition-colors duration-150 cursor-pointer shrink-0 w-full sm:w-auto"
                            >
                                <span>عرض الشحنات</span>
                                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </section>
                    )}

                    {/* Available Shipments Section (Gray Tray + Standalone White Cards) */}
                    <section className="bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5 space-y-4">
                        <div className="flex items-center justify-between gap-4 px-1">
                            <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-[10px] bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                                    <Package className="h-4 w-4" strokeWidth={1.5} />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h2 className="text-base sm:text-lg leading-[1.35] !font-semibold text-zinc-900 dark:text-zinc-100">
                                            شحنات متاحة
                                        </h2>
                                        {filteredAvailable.length > 0 && (
                                            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700/60 px-2 py-0.5 rounded-md tabular-nums">
                                                {numberFormatter.format(filteredAvailable.length)}
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400">
                                        أحدث طلبات الشحن المتاحة لتقديم عرض سعر
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => navigate('/driver/available')}
                                className="inline-flex items-center gap-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-brand-primary transition-colors duration-150 cursor-pointer shrink-0"
                            >
                                <span>عرض الكل</span>
                                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        <div className="flex flex-col gap-3.5">
                            {filteredAvailable.length > 0 ? (
                                filteredAvailable.map((s) => {
                                    const apiBid = s.bids && s.bids.length > 0 ? s.bids[0] : null
                                    const localOffer = (offers || []).find(
                                        (o) =>
                                            String(o.shipmentId) === String(s.id) &&
                                            String(o.driverId) === String(user?.id || 'doc-driver-id')
                                    )
                                    const hasBid = Boolean(apiBid || localOffer)
                                    const negotiatedPrice = apiBid
                                        ? apiBid.negotiatedAmount || apiBid.negotiated_amount
                                        : null
                                    const hasNegotiation = Number(negotiatedPrice) > 0
                                    const displayPrice = apiBid
                                        ? negotiatedPrice || apiBid.amount
                                        : localOffer?.price

                                    return (
                                        <article
                                            key={s.id}
                                            onClick={() => navigate(`/driver/available/${s.trackingNumber || s.id}`)}
                                            className={cn(
                                                'bg-white dark:bg-zinc-900 rounded-2xl p-4 sm:p-5 border shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors duration-150 cursor-pointer space-y-4',
                                                hasNegotiation
                                                    ? 'border-amber-400/80 dark:border-amber-600/60'
                                                    : hasBid
                                                        ? 'border-emerald-400/70 dark:border-emerald-700/60'
                                                        : 'border-zinc-200/90 dark:border-zinc-800'
                                            )}
                                        >
                                            {/* Top Row */}
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div
                                                        className={cn(
                                                            'h-9 w-9 rounded-[10px] border flex items-center justify-center shrink-0',
                                                            hasNegotiation
                                                                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-600'
                                                                : hasBid
                                                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-600'
                                                                    : 'bg-zinc-50 dark:bg-zinc-800 border-zinc-200/70 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400'
                                                        )}
                                                    >
                                                        {hasNegotiation ? (
                                                            <TrendingUp className="h-4 w-4" strokeWidth={1.5} />
                                                        ) : (
                                                            <Package className="h-4 w-4" strokeWidth={1.5} />
                                                        )}
                                                    </div>
                                                    <div className="min-w-0 space-y-0.5">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                                                {getGoodsTypeLabel(s.goodsType)}
                                                            </h3>
                                                            {hasNegotiation && (
                                                                <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800 text-xs font-medium text-amber-700 dark:text-amber-400">
                                                                    تفاوض
                                                                </span>
                                                            )}
                                                            {!hasNegotiation && hasBid && (
                                                                <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                                                    تم تقديم عرض
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                            {s.weight ? numberFormatter.format(Number(s.weight)) : '0'} كجم
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="text-end shrink-0 tabular-nums">
                                                    {hasNegotiation ? (
                                                        <div className="flex items-baseline justify-end gap-1.5">
                                                            <span className="text-xs text-zinc-400 line-through">
                                                                {numberFormatter.format(Number(apiBid.amount) || 0)}
                                                            </span>
                                                            <span className="text-base font-semibold text-amber-600 dark:text-amber-400">
                                                                {numberFormatter.format(Number(negotiatedPrice) || 0)}
                                                            </span>
                                                            <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                                        </div>
                                                    ) : hasBid ? (
                                                        <p className="text-base font-semibold text-emerald-600 dark:text-emerald-400">
                                                            {numberFormatter.format(Number(displayPrice) || 0)}{' '}
                                                            <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                                        </p>
                                                    ) : Number(s.price) > 0 ? (
                                                        <p className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                                                            {numberFormatter.format(Number(s.price))}{' '}
                                                            <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                                        </p>
                                                    ) : (
                                                        <span className="text-xs font-medium text-brand-primary bg-orange-50 dark:bg-brand-primary/15 px-2.5 py-1 rounded-md">
                                                            مزايدة مفتوحة
                                                        </span>
                                                    )}
                                                    {hasNegotiation && (
                                                        <p className="text-xs font-normal text-zinc-500 mt-0.5">
                                                            عرض العميل
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Route Strip */}
                                            <div className="bg-zinc-50/90 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-0.5">
                                                        <span className="h-2 w-2 rounded-full bg-brand-primary shrink-0" />
                                                        <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                            نقطة الانطلاق
                                                        </span>
                                                    </div>
                                                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                                        {s.pickupGovernorate}، {s.pickupCity}
                                                    </p>
                                                </div>

                                                <div
                                                    aria-hidden="true"
                                                    className="hidden sm:block w-12 border-t border-dashed border-zinc-300 dark:border-zinc-700 shrink-0"
                                                />

                                                <div className="flex-1 min-w-0 sm:text-end">
                                                    <div className="flex items-center sm:justify-end gap-2 mb-0.5">
                                                        <span className="h-2 w-2 rounded-full bg-emerald-600 shrink-0" />
                                                        <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                            نقطة التسليم
                                                        </span>
                                                    </div>
                                                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                                        {s.destinationGovernorate}، {s.destinationCity}
                                                    </p>
                                                </div>
                                            </div>
                                        </article>
                                    )
                                })
                            ) : (
                                <div className="py-12 px-6 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300/80 dark:border-zinc-700 space-y-3">
                                    <div className="h-11 w-11 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-400 mx-auto">
                                        <Box className="h-5 w-5" strokeWidth={1.5} />
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                            لا توجد شحنات متاحة حالياً
                                        </h3>
                                        <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400">
                                            تحقق من صفحة الشحنات المتاحة لمتابعة الطلبات الجديدة
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/driver/available')}
                                        className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[13px] font-medium hover:bg-zinc-800 dark:hover:bg-white transition-colors duration-150 cursor-pointer"
                                    >
                                        عرض الشحنات المتاحة
                                    </button>
                                </div>
                            )}
                        </div>
                    </section>
                </div>

                {/* Side Column (1/3): Earnings Card */}
                <aside className="space-y-6">
                    <div className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-zinc-100 space-y-5 shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                            <div className="flex items-center gap-2.5">
                                <div className="h-8 w-8 rounded-lg bg-brand-primary/15 border border-brand-primary/30 flex items-center justify-center text-brand-primary">
                                    <Wallet className="h-4 w-4" strokeWidth={1.5} />
                                </div>
                                <h2 className="text-base !font-semibold text-white">الأرباح</h2>
                            </div>

                            {monthlyGrowth !== 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-300 tabular-nums">
                                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                                    <bdi dir="ltr">+{monthlyGrowth}%</bdi>
                                </span>
                            )}
                        </div>

                        <div className="space-y-1">
                            <p className="text-xs font-normal text-zinc-400">إجمالي الأرباح</p>
                            <p className="text-3xl font-semibold text-white tabular-nums">
                                {numberFormatter.format(totalEarnings)}{' '}
                                <span className="text-sm font-normal text-orange-300">ج.م</span>
                            </p>
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-white/10">
                            <div className="flex items-center justify-between text-xs tabular-nums">
                                <span className="text-zinc-400">هدف الشهر ({numberFormatter.format(target)} ج.م)</span>
                                <span className="text-zinc-100 font-medium">{earningsProgress}%</span>
                            </div>
                            <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-brand-primary rounded-full transition-[width] duration-300"
                                    style={{ width: `${earningsProgress}%` }}
                                />
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => navigate('/driver/reports')}
                            className="w-full h-9 rounded-lg bg-white/[0.06] hover:bg-white/10 border border-white/10 text-[13px] font-medium text-zinc-200 flex items-center justify-center gap-1 transition-colors duration-150 cursor-pointer"
                        >
                            <span>عرض التقارير المالية</span>
                            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                    </div>
                </aside>
            </div>

            {/* OTP Delivery Confirmation Modal */}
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
                                    onClick={handleConfirmOtp}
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
