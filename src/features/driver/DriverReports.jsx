import { useState, useEffect, useCallback } from 'react'
import {
    Wallet,
    TrendingUp,
    Calendar,
    BarChart3,
    RefreshCcw,
    AlertCircle,
    Truck
} from 'lucide-react'
import { shipmentService } from '@/services/shipmentService'
import { Loading } from '@/components/ui/Loading'

const formatNumber = (value) => new Intl.NumberFormat('en-US').format(Number(value || 0))

export const DriverReports = () => {
    const [loading, setLoading] = useState(true)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [stats, setStats] = useState(null)
    const [error, setError] = useState(null)

    const fetchStats = useCallback(async (silent = false) => {
        if (silent) {
            setIsRefreshing(true)
        } else {
            setLoading(true)
        }
        setError(null)
        try {
            const result = await shipmentService.getBidDashboardStats()
            setStats(result?.data || result)
        } catch (err) {
            console.error('Reports Fetch Error:', err)
            setError('تعذّر تحميل التقارير المالية، حاول مرة أخرى')
        } finally {
            setLoading(false)
            setIsRefreshing(false)
        }
    }, [])

    useEffect(() => {
        fetchStats(false)
    }, [fetchStats])

    if (loading) {
        return <Loading text="جاري تحميل التقارير المالية" />
    }

    const totalEarnings = Number(stats?.total?.earnings || 0)
    const totalTrips = Number(stats?.total?.trips || 0)
    const avgPerTrip = totalTrips > 0 ? Math.round(totalEarnings / totalTrips) : 0

    const reportItems = [
        {
            title: 'أداء اليوم',
            subtitle: 'الأرباح والرحلات المسجّلة اليوم',
            data: stats?.daily,
            dotClass: 'bg-brand-primary',
            valueClass: 'text-brand-primary',
            icon: TrendingUp
        },
        {
            title: 'أداء الشهر',
            subtitle: 'إجمالي الشهر الحالي',
            data: stats?.monthly,
            dotClass: 'bg-emerald-600 dark:bg-emerald-400',
            valueClass: 'text-emerald-600 dark:text-emerald-400',
            icon: Calendar
        },
        {
            title: 'أداء السنة',
            subtitle: 'إجمالي العام الحالي',
            data: stats?.yearly,
            dotClass: 'bg-blue-600 dark:bg-blue-400',
            valueClass: 'text-blue-600 dark:text-blue-400',
            icon: BarChart3
        },
        {
            title: 'الإجمالي الكلي',
            subtitle: 'منذ بدء العمل على المنصة',
            data: stats?.total,
            dotClass: 'bg-zinc-900 dark:bg-zinc-100',
            valueClass: 'text-zinc-900 dark:text-zinc-100',
            icon: Wallet
        }
    ]

    return (
        <div className="space-y-6 pb-12" dir="rtl">
            {/* Page Header */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl !font-semibold text-white">التقارير المالية</h1>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                        ملخص الأرباح وعدد الرحلات حسب الفترة
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => fetchStats(true)}
                    disabled={isRefreshing}
                    className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 text-xs sm:text-sm font-medium transition-colors disabled:opacity-60 self-start sm:self-auto"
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
                        onClick={() => fetchStats(true)}
                        className="text-xs font-semibold underline underline-offset-4 hover:text-red-800 dark:hover:text-red-200 shrink-0"
                    >
                        إعادة المحاولة
                    </button>
                </div>
            )}

            {/* Period Report Cards */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                {reportItems.map((item) => {
                    const Icon = item.icon
                    const earnings = Number(item.data?.earnings || 0)
                    const trips = Number(item.data?.trips || 0)

                    return (
                        <article
                            key={item.title}
                            className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden"
                        >
                            {/* Card Header */}
                            <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${item.dotClass}`} />
                                    <div className="min-w-0">
                                        <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                            {item.title}
                                        </h2>
                                        <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                                            {item.subtitle}
                                        </p>
                                    </div>
                                </div>
                                <div className="h-9 w-9 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-700/80 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                                    <Icon className="h-4 w-4" strokeWidth={1.5} />
                                </div>
                            </div>

                            {/* Card Metrics */}
                            <div className="p-5 grid grid-cols-2 gap-3">
                                <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 p-3.5">
                                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                                        الأرباح
                                    </p>
                                    <div className="flex items-baseline gap-1.5 flex-wrap">
                                        <span className={`text-xl sm:text-2xl font-semibold tabular-nums ${item.valueClass}`}>
                                            {formatNumber(earnings)}
                                        </span>
                                        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                            ج.م
                                        </span>
                                    </div>
                                </div>

                                <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800/80 p-3.5">
                                    <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 mb-1.5">
                                        عدد الرحلات
                                    </p>
                                    <div className="flex items-baseline gap-1.5 flex-wrap">
                                        <span className="text-xl sm:text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                                            {formatNumber(trips)}
                                        </span>
                                        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                            رحلة
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </article>
                    )
                })}
            </section>

            {/* Average Return Summary */}
            <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="h-11 w-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                        <TrendingUp className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <div>
                        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            متوسط العائد لكل رحلة
                        </p>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className="text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                                {formatNumber(avgPerTrip)}
                            </span>
                            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                                ج.م
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 pt-3 sm:pt-0 border-t sm:border-t-0 sm:border-s border-zinc-200 dark:border-zinc-800 sm:ps-5">
                    <Truck className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.5} />
                    <span className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
                        محسوب بناءً على{' '}
                        <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                            {formatNumber(totalTrips)}
                        </span>{' '}
                        رحلة مسجّلة
                    </span>
                </div>
            </section>
        </div>
    )
}

export default DriverReports

