import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    ChevronLeft,
    Truck,
    Weight,
    Search,
    RefreshCcw,
    Calendar,
    X
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { Loading } from '@/components/ui/Loading'
import { shipmentService } from '@/services/shipmentService'
import { toast } from 'react-hot-toast'
import { getGoodsTypeLabel, getStatusStyles, mapShipmentData } from '@/utils/shipmentUtils'
import { Pagination } from '@/components/ui/Pagination'

const formatNumber = (value) => new Intl.NumberFormat('en-US').format(Number(value || 0))

const formatLocation = (governorate, city) => {
    const parts = [governorate, city].filter(Boolean)
    return parts.length > 0 ? parts.join('، ') : '—'
}

export const ActiveShipments = () => {
    const navigate = useNavigate()
    const [shipments, setShipments] = useState([])
    const [loading, setLoading] = useState(true)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const [filterStatus, setFilterStatus] = useState('الكل')
    const [page, setPage] = useState(1)

    const statusMap = {
        'الكل': null,
        'في الطريق للاستلام': 'pickup_in_progress',
        'جاري التوصيل': 'delivery_in_progress',
        'تم الوصول': 'arrived',
        'تم التسليم': 'delivered',
        'ملغي': 'canceled'
    }

    const statuses = ['الكل', 'في الطريق للاستلام', 'جاري التوصيل', 'تم الوصول', 'تم التسليم', 'ملغي']

    const fetchActiveShipments = useCallback(async (silent = false) => {
        if (silent) {
            setIsRefreshing(true)
        } else {
            setLoading(true)
        }
        try {
            const response = await shipmentService.getAssignedShipments({
                skip: 0,
                take: 200
            })

            const data = response.data?.shipments || (Array.isArray(response.data) ? response.data : [])
            const mappedData = data.map((s) => mapShipmentData(s))
            setShipments(mappedData)
        } catch (error) {
            console.error('Failed to fetch assigned shipments:', error)
            toast.error('تعذّر تحميل سجل الرحلات')
        } finally {
            setLoading(false)
            setIsRefreshing(false)
        }
    }, [])

    useEffect(() => {
        fetchActiveShipments(false)
    }, [fetchActiveShipments])

    useEffect(() => {
        setPage(1)
    }, [filterStatus, searchQuery])

    const filteredShipments = shipments.filter((s) => {
        const targetStatusOriginal = statusMap[filterStatus]
        const isPickupProgress = filterStatus === 'في الطريق للاستلام' && s.status === 'قيد التنفيذ'

        const matchesStatus =
            filterStatus === 'الكل' ||
            s.status_original === targetStatusOriginal ||
            s.status === filterStatus ||
            (filterStatus === 'تم الوصول' && (s.status_original === 'arrived' || s.status === 'تم الوصول')) ||
            isPickupProgress

        const searchInput = searchQuery.trim().toLowerCase()
        const matchesSearch =
            !searchInput ||
            (s.trackingNumber || '').toLowerCase().includes(searchInput) ||
            (s.displayId || '').toLowerCase().includes(searchInput) ||
            (s.pickupGovernorate || '').toLowerCase().includes(searchInput) ||
            (s.destinationGovernorate || '').toLowerCase().includes(searchInput) ||
            (s.pickupCity || '').toLowerCase().includes(searchInput) ||
            (s.destinationCity || '').toLowerCase().includes(searchInput)

        return matchesStatus && matchesSearch
    })

    const pageSize = 10
    const paginatedShipments = filteredShipments.slice((page - 1) * pageSize, page * pageSize)
    const hasMoreItems = filteredShipments.length > page * pageSize

    if (loading) {
        return <Loading text="جاري تحميل سجل الرحلات" />
    }

    return (
        <div className="space-y-6 pb-12" dir="rtl">
            {/* Page Header */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <h1 className="text-xl sm:text-2xl !font-semibold text-white">سجل رحلاتي</h1>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-zinc-800 border border-zinc-700 text-xs font-medium text-zinc-200 tabular-nums">
                            {formatNumber(shipments.length)} رحلة
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                        متابعة رحلاتك النشطة والمكتملة وحالة كل شحنة
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => fetchActiveShipments(true)}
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

            {/* Search & Status Filters */}
            <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none space-y-4">
                <div className="relative">
                    <Search
                        className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none"
                        strokeWidth={1.5}
                    />
                    <input
                        type="text"
                        placeholder="ابحث برقم الشحنة أو المحافظة أو المدينة"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-11 bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-300/80 dark:border-zinc-700 rounded-xl ps-10 pe-10 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:border-brand-primary transition-colors"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="مسح البحث"
                            className="absolute end-3 top-1/2 -translate-y-1/2 h-6 w-6 rounded-md flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {statuses.map((status) => {
                        const isActive = filterStatus === status
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setFilterStatus(status)}
                                className={cn(
                                    'px-3.5 h-9 rounded-xl text-xs font-medium transition-colors border cursor-pointer',
                                    isActive
                                        ? 'bg-brand-primary text-white border-brand-primary'
                                        : 'bg-zinc-50 dark:bg-zinc-800/70 text-zinc-600 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                )}
                            >
                                {status}
                            </button>
                        )
                    })}
                </div>
            </section>

            {/* Trips List */}
            {paginatedShipments.length > 0 ? (
                <section className="bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-3 sm:p-4 space-y-3">
                    {paginatedShipments.map((s) => {
                        const statusStyle = getStatusStyles(s.status)
                        const rawPrice = s.bids?.[0]?.amount || s.price
                        const hasPrice = rawPrice !== null && rawPrice !== undefined && rawPrice !== '' && !isNaN(Number(rawPrice))

                        return (
                            <article
                                key={s.id}
                                onClick={() => navigate(`/driver/available/${s.trackingNumber || s.id}`)}
                                className="group bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 hover:border-zinc-400/80 dark:hover:border-zinc-700 rounded-xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none transition-colors cursor-pointer space-y-4"
                            >
                                {/* Top Row */}
                                <div className="flex items-start justify-between gap-4">
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div
                                            className={cn(
                                                'h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border',
                                                s.status_original === 'delivered'
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-900/60'
                                                    : s.status_original === 'arrived'
                                                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-200/80 dark:border-blue-900/60'
                                                        : 'bg-orange-50 dark:bg-orange-950/40 text-brand-primary border-orange-200/80 dark:border-orange-900/60'
                                            )}
                                        >
                                            <Truck className="h-5 w-5" strokeWidth={1.5} />
                                        </div>

                                        <div className="min-w-0 space-y-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                                    {getGoodsTypeLabel(s.goodsType, s.otherGoodsType)}
                                                </h2>
                                                <span
                                                    className={cn(
                                                        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
                                                        statusStyle.bg,
                                                        statusStyle.text,
                                                        statusStyle.border
                                                    )}
                                                >
                                                    {s.status}
                                                </span>
                                            </div>
                                            {(s.trackingNumber || s.displayId) && (
                                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                                    <bdi dir="ltr">{s.trackingNumber || s.displayId}</bdi>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="text-end shrink-0">
                                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-0.5">
                                            قيمة الرحلة
                                        </p>
                                        {hasPrice ? (
                                            <div className="flex items-baseline justify-end gap-1">
                                                <span className="text-base sm:text-lg font-semibold tabular-nums text-brand-primary">
                                                    {formatNumber(rawPrice)}
                                                </span>
                                                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                                    ج.م
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="text-xs font-medium text-zinc-400">غير محدد</span>
                                        )}
                                    </div>
                                </div>

                                {/* Route Block */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-2.5 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                                            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                                نقطة التحميل
                                            </span>
                                        </div>
                                        <p className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                            {formatLocation(s.pickupGovernorate, s.pickupCity)}
                                        </p>
                                    </div>

                                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 px-3.5 py-2.5 space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="h-2 w-2 rounded-full bg-red-500 shrink-0" />
                                            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                                نقطة التوصيل
                                            </span>
                                        </div>
                                        <p className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                            {formatLocation(s.destinationGovernorate, s.destinationCity)}
                                        </p>
                                    </div>
                                </div>

                                {/* Footer Row */}
                                <div className="flex items-center justify-between gap-3 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
                                    <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                                        {s.weight && (
                                            <span className="inline-flex items-center gap-1.5 tabular-nums">
                                                <Weight className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
                                                <span>{formatNumber(s.weight)} كجم</span>
                                            </span>
                                        )}
                                        {s.createdAt && (
                                            <span className="inline-flex items-center gap-1.5">
                                                <Calendar className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
                                                <span>
                                                    {new Date(s.createdAt).toLocaleDateString('ar-EG', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        year: 'numeric'
                                                    })}
                                                </span>
                                            </span>
                                        )}
                                    </div>

                                    <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-300 group-hover:text-brand-primary transition-colors">
                                        <span>عرض التفاصيل</span>
                                        <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                                    </span>
                                </div>
                            </article>
                        )
                    })}
                </section>
            ) : shipments.length > 0 ? (
                <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-10 sm:p-14 text-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none">
                    <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center mx-auto mb-4 text-zinc-400">
                        <Search className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <h2 className="text-base sm:text-lg !font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                        لا توجد رحلات مطابقة
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                        جرّب البحث بكلمة أخرى أو اختر حالة مختلفة
                    </p>
                    <button
                        type="button"
                        onClick={() => {
                            setSearchQuery('')
                            setFilterStatus('الكل')
                        }}
                        className="mt-5 inline-flex items-center justify-center h-10 px-5 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                    >
                        إعادة ضبط الفلاتر
                    </button>
                </section>
            ) : (
                <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-10 sm:p-14 text-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none">
                    <div className="h-12 w-12 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center mx-auto mb-4 text-zinc-400">
                        <Truck className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <h2 className="text-base sm:text-lg !font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                        لا توجد رحلات مسجّلة حتى الآن
                    </h2>
                    <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
                        ستظهر رحلاتك هنا فور قبول أحد عروضك على الشحنات المتاحة
                    </p>
                    <button
                        type="button"
                        onClick={() => navigate('/driver/available')}
                        className="mt-5 inline-flex items-center justify-center h-10 px-5 rounded-xl bg-brand-primary hover:bg-orange-600 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                    >
                        تصفح الشحنات المتاحة
                    </button>
                </section>
            )}

            {/* Pagination */}
            {filteredShipments.length > pageSize && (
                <Pagination
                    currentPage={page}
                    onPageChange={(p) => {
                        window.scrollTo({ top: 0, behavior: 'smooth' })
                        setPage(p)
                    }}
                    loading={isRefreshing}
                    hasMore={hasMoreItems}
                />
            )}
        </div>
    )
}
