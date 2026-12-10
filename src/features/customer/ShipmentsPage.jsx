import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import {
    Package,
    Search,
    Calendar,
    Box,
    Weight,
    Plus,
    TrendingUp,
    Edit,
    Trash2,
    AlertTriangle,
    X,
} from 'lucide-react'
import { Loading } from '@/components/ui/Loading'
import { toast } from 'react-hot-toast'
import { cn } from '@/lib/utils'
import { useShipmentStore } from '@/store/useShipmentStore'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'
import { useState, useEffect, useRef } from 'react'
import { getGoodsTypeLabel, getStatusStyles, mapShipmentData } from '@/utils/shipmentUtils'
import { shipmentService } from '@/services/shipmentService'
import { Pagination } from '@/components/ui/Pagination'
import DashboardStats from './components/DashboardStats'

const numberFormatter = new Intl.NumberFormat('en-US')

export const ShipmentsPage = () => {
    const { shipments, deleteShipment, setShipments } = useShipmentStore()
    const [searchQuery, setSearchQuery] = useState('')
    const [filterStatus, setFilterStatus] = useState('الكل')
    const [isLoading, setIsLoading] = useState(true)
    const [page, setPage] = useState(1)
    const [hasMore, setHasMore] = useState(true)

    const [apiStats, setApiStats] = useState({
        total: 0,
        in_progress: 0,
        completed: 0,
        canceled: 0
    })
    const [isStatsLoading, setIsStatsLoading] = useState(true)
    const [cancelTarget, setCancelTarget] = useState(null)
    const [isCanceling, setIsCanceling] = useState(false)
    const isFirstSearchRender = useRef(true)

    // Map frontend statuses to API statuses
    const statusMap = {
        'الكل': null,
        'في انتظار العروض': 'pending',
        'عروض رهن المراجعة': 'has_offers',
        'في الطريق للاستلام': 'pickup_in_progress',
        'جاري التوصيل': 'delivery_in_progress',
        'تم الوصول': 'arrived',
        'تم التسليم': 'delivered',
        'ملغي': 'canceled'
    }

    const fetchShipments = async (pageNum = 1) => {
        const take = 5
        const skip = (pageNum - 1) * take

        setIsLoading(true)

        try {
            window.scrollTo({ top: 0, behavior: 'smooth' })

            const result = await shipmentService.searchShipments(
                { skip, take: take + 1 },
                {
                    search: searchQuery,
                    status: statusMap[filterStatus] || null
                }
            )

            const fetchedData = result.data?.shipments || (Array.isArray(result.data) ? result.data : [])

            setHasMore(fetchedData.length > take)
            setShipments(fetchedData.slice(0, take).map(s => mapShipmentData(s)))
        } catch (error) {
            console.error('Failed to fetch shipments:', error)
        } finally {
            setIsLoading(false)
        }
    }

    const fetchStats = async () => {
        setIsStatsLoading(true)
        try {
            const statsRes = await shipmentService.getShipmentStats()
            if (statsRes && statsRes.status && statsRes.data) {
                const statsData = statsRes.data
                setApiStats({
                    total: statsData.totalShipments || 0,
                    in_progress: statsData.inProgressShipments || 0,
                    completed: statsData.completedShipments || 0,
                    canceled: statsData.canceledShipments ?? statsData.cancelledShipments ?? statsData.canceled ?? 0
                })
            }
        } catch (error) {
            console.error('Failed to fetch stats:', error)
        } finally {
            setIsStatsLoading(false)
        }
    }

    useEffect(() => {
        fetchStats()
    }, [])

    useEffect(() => {
        setPage(1)
        fetchShipments(1)
    }, [filterStatus])

    useEffect(() => {
        if (isFirstSearchRender.current) {
            isFirstSearchRender.current = false
            return
        }
        const timer = setTimeout(() => {
            setPage(1)
            fetchShipments(1)
        }, 600)
        return () => clearTimeout(timer)
    }, [searchQuery])

    const handleConfirmCancel = async () => {
        if (!cancelTarget) return
        setIsCanceling(true)
        try {
            await shipmentService.cancelShipment(cancelTarget.id)
            deleteShipment(cancelTarget.id)
            toast.success('تم إلغاء الشحنة')
            setCancelTarget(null)
            fetchStats()
        } catch (error) {
            console.error('Cancellation failed:', error)
            toast.error(error.message || 'تعذّر إلغاء الشحنة')
        } finally {
            setIsCanceling(false)
        }
    }

    const statuses = [
        'الكل',
        'في انتظار العروض',
        'عروض رهن المراجعة',
        'في الطريق للاستلام',
        'جاري التوصيل',
        'تم الوصول',
        'تم التسليم',
        'ملغي'
    ]

    return (
        <div className="space-y-6 md:space-y-8 font-cairo" dir="rtl">
            {/* Page Header */}
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl sm:text-[28px] leading-[1.35] !font-semibold text-zinc-900 dark:text-zinc-100">
                        شحناتي
                    </h1>
                    <p className="text-sm leading-[1.6] text-zinc-600 dark:text-zinc-400 font-normal">
                        استعرض شحناتك، صفِّ حسب الحالة، وتابع العروض الواردة من الكباتن
                    </p>
                </div>

                <Link
                    to="/customer/create"
                    className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium transition-colors duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary shrink-0 w-full sm:w-auto"
                >
                    <Plus className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>إنشاء شحنة جديدة</span>
                </Link>
            </header>

            {/* Stats Grid */}
            <DashboardStats statsData={apiStats} isLoading={isStatsLoading} />

            {/* Search & Status Filters */}
            <section className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none space-y-4">
                <div className="relative">
                    <Search
                        className="h-4 w-4 text-zinc-400 dark:text-zinc-500 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        strokeWidth={1.5}
                    />
                    <input
                        type="text"
                        placeholder="ابحث برقم الشحنة أو المدينة"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-11 bg-zinc-50/70 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/80 rounded-[10px] ps-10 pe-4 text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {statuses.map((status) => {
                        const isSelected = filterStatus === status
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setFilterStatus(status)}
                                className={cn(
                                    'px-3.5 h-9 rounded-lg text-[13px] font-medium transition-colors duration-150 border cursor-pointer',
                                    isSelected
                                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                                        : 'bg-zinc-50 dark:bg-zinc-800/60 text-zinc-600 dark:text-zinc-300 border-zinc-200/70 dark:border-zinc-700/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-white'
                                )}
                            >
                                {status}
                            </button>
                        )
                    })}
                </div>
            </section>

            {/* Shipments List Tray */}
            <section className="bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5 space-y-4">
                {isLoading ? (
                    <Loading
                        section={true}
                        text="جاري تحميل الشحنات"
                        className="py-16 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800"
                    />
                ) : shipments.length > 0 ? (
                    <div className="flex flex-col gap-4">
                        {shipments.map((shipment) => {
                            const statusStyle = getStatusStyles(shipment.status)
                            const shipmentBids = shipment?.bids || []
                            const acceptedBid = shipmentBids.find((o) => o.status === 'accepted')
                            const displayPrice = acceptedBid ? acceptedBid.amount : null
                            const offersCount = shipmentBids.length
                            const canModify = ['في انتظار العروض', 'عروض رهن المراجعة'].includes(shipment.status)

                            return (
                                <article
                                    key={shipment.id}
                                    className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors duration-150 flex flex-col gap-4"
                                >
                                    {/* Top Row: ID, Goods Type, Meta & Status */}
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex items-start gap-3 min-w-0">
                                            <div className="h-9 w-9 rounded-[10px] bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700/60 text-zinc-500 dark:text-zinc-400 flex items-center justify-center shrink-0 mt-0.5">
                                                <Package className="h-4 w-4" strokeWidth={1.5} />
                                            </div>
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums select-all">
                                                        <bdi dir="ltr">{shipment.displayId}</bdi>
                                                    </span>
                                                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                                                    <span className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
                                                        {getGoodsTypeLabel(shipment.goodsType)}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-3 text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                                                        <span>
                                                            {shipment.createdAt
                                                                ? format(new Date(shipment.createdAt), 'dd MMMM yyyy · hh:mm a', {
                                                                      locale: ar
                                                                  })
                                                                : '—'}
                                                        </span>
                                                    </span>
                                                    <span className="text-zinc-300 dark:text-zinc-700">·</span>
                                                    <span className="inline-flex items-center gap-1.5">
                                                        <Weight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                                                        <span>
                                                            {shipment.weight
                                                                ? numberFormatter.format(Number(shipment.weight))
                                                                : '0'}{' '}
                                                            كجم
                                                        </span>
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <span
                                            className={cn(
                                                'inline-flex items-center gap-1.5 shrink-0 px-2.5 py-1 rounded-md text-xs font-medium border',
                                                statusStyle.bg,
                                                statusStyle.text,
                                                statusStyle.border,
                                                'dark:bg-zinc-800/80 dark:border-zinc-700'
                                            )}
                                        >
                                            <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', statusStyle.dot)} />
                                            <span>{shipment.status}</span>
                                        </span>
                                    </div>

                                    {/* Middle Row: Signature Route Strip */}
                                    <div className="bg-zinc-50/90 dark:bg-zinc-800/50 border border-zinc-200/60 dark:border-zinc-800 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className="h-2 w-2 rounded-full bg-brand-primary shrink-0" />
                                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                    نقطة الانطلاق
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                                {shipment.pickupGovernorate}، {shipment.pickupCity}
                                            </p>
                                            {shipment.pickupAddress && (
                                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                                                    {shipment.pickupAddress}
                                                </p>
                                            )}
                                        </div>

                                        <div
                                            aria-hidden="true"
                                            className="hidden sm:block w-12 lg:w-16 border-t border-dashed border-zinc-300 dark:border-zinc-700 shrink-0"
                                        />

                                        <div className="flex-1 min-w-0 sm:text-end">
                                            <div className="flex items-center sm:justify-end gap-2 mb-1">
                                                <span className="h-2 w-2 rounded-full border border-zinc-500 dark:border-zinc-400 bg-white dark:bg-zinc-900 shrink-0" />
                                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                    نقطة التسليم
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                                                {shipment.destinationGovernorate}، {shipment.destinationCity}
                                            </p>
                                            {shipment.destinationAddress && (
                                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                                                    {shipment.destinationAddress}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Bottom Row: Price, Offers & Actions */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                                        <div className="flex flex-wrap items-center gap-4 tabular-nums">
                                            <div className="space-y-0.5">
                                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                    السعر المتفق عليه
                                                </p>
                                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                                    {displayPrice ? (
                                                        <>
                                                            {numberFormatter.format(Number(displayPrice))}{' '}
                                                            <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                                        </>
                                                    ) : (
                                                        <span className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400">
                                                            لم يُحدد بعد
                                                        </span>
                                                    )}
                                                </p>
                                            </div>

                                            {offersCount > 0 && (
                                                <>
                                                    <span className="h-7 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block" />
                                                    <Link
                                                        to={`/customer/bids/${shipment.trackingNumber || shipment.id}`}
                                                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200/70 dark:border-zinc-700/60 hover:border-brand-primary/40 text-[13px] font-medium text-zinc-800 dark:text-zinc-200 hover:text-brand-primary transition-colors duration-150"
                                                    >
                                                        <TrendingUp className="h-3.5 w-3.5 text-brand-primary shrink-0" strokeWidth={1.5} />
                                                        <span>
                                                            {numberFormatter.format(offersCount)} عروض متاحة
                                                        </span>
                                                    </Link>
                                                </>
                                            )}
                                        </div>

                                        <div className="flex items-center flex-wrap gap-2">
                                            {canModify && (
                                                <>
                                                    <Link
                                                        to={`/customer/edit/${shipment.trackingNumber || shipment.id}`}
                                                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150"
                                                    >
                                                        <Edit className="h-3.5 w-3.5" strokeWidth={1.5} />
                                                        <span>تعديل</span>
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => setCancelTarget(shipment)}
                                                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors duration-150 cursor-pointer"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                                                        <span>إلغاء</span>
                                                    </button>
                                                </>
                                            )}

                                            <Link
                                                to={`/customer/shipments/${shipment.trackingNumber || shipment.id}`}
                                                className="inline-flex items-center justify-center h-9 px-4 rounded-lg text-[13px] font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white transition-colors duration-150 shrink-0"
                                            >
                                                التفاصيل
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                ) : (
                    <div className="py-12 px-6 text-center flex flex-col items-center justify-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300/80 dark:border-zinc-700">
                        <div className="h-11 w-11 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-400 mb-3">
                            <Box className="h-5 w-5" strokeWidth={1.5} />
                        </div>
                        <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                            لا توجد شحنات مطابقة
                        </h3>
                        <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mb-4 max-w-sm leading-[1.6]">
                            جرّب تغيير البحث أو حالة التصفية، أو أنشئ شحنة جديدة
                        </p>
                        <Link
                            to="/customer/create"
                            className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[13px] font-medium hover:bg-zinc-800 dark:hover:bg-white transition-colors duration-150"
                        >
                            <Plus className="h-4 w-4" strokeWidth={1.75} />
                            <span>إنشاء شحنة جديدة</span>
                        </Link>
                    </div>
                )}

                {shipments.length > 0 && (
                    <div className="pt-2">
                        <Pagination
                            currentPage={page}
                            onPageChange={(p) => {
                                setPage(p)
                                fetchShipments(p)
                            }}
                            loading={isLoading}
                            hasMore={hasMore}
                        />
                    </div>
                )}
            </section>

            {/* Cancel Shipment Confirmation Modal */}
            {cancelTarget &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center p-4 font-cairo"
                        dir="rtl"
                    >
                        <div
                            onClick={() => !isCanceling && setCancelTarget(null)}
                            className="absolute inset-0 bg-zinc-950/55 backdrop-blur-[2px]"
                        />

                        <div
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="cancel-shipment-title"
                            className="relative w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl shadow-[0_16px_40px_rgba(0,0,0,0.16)] dark:shadow-none overflow-hidden"
                        >
                            <div className="p-5 sm:p-6 space-y-5">
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3">
                                        <div className="h-10 w-10 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200/80 dark:border-red-900/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                                            <AlertTriangle className="h-5 w-5" strokeWidth={1.5} />
                                        </div>
                                        <div className="space-y-1">
                                            <h3
                                                id="cancel-shipment-title"
                                                className="text-base !font-semibold text-zinc-900 dark:text-zinc-100"
                                            >
                                                تأكيد إلغاء الشحنة
                                            </h3>
                                            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                                                هل أنت متأكد من إلغاء الشحنة{' '}
                                                {(cancelTarget.trackingNumber || cancelTarget.displayId) && (
                                                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                                        <bdi dir="ltr">
                                                            {cancelTarget.trackingNumber || cancelTarget.displayId}
                                                        </bdi>
                                                    </span>
                                                )}
                                                ؟ لا يمكن التراجع عن هذا الإجراء بعد التأكيد.
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={isCanceling}
                                        onClick={() => setCancelTarget(null)}
                                        aria-label="إغلاق"
                                        className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                                    >
                                        <X className="h-4 w-4" strokeWidth={1.5} />
                                    </button>
                                </div>

                                <div className="flex items-center gap-2.5 pt-1">
                                    <button
                                        type="button"
                                        disabled={isCanceling}
                                        onClick={handleConfirmCancel}
                                        className="flex-1 h-10 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                                    >
                                        {isCanceling ? (
                                            <Loading minimal />
                                        ) : (
                                            <span>نعم، إلغاء الشحنة</span>
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={isCanceling}
                                        onClick={() => setCancelTarget(null)}
                                        className="flex-1 h-10 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
                                    >
                                        تراجع
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    )
}


