import { Link } from 'react-router-dom'
import { Plus, Package, TrendingUp, Box, AlertCircle, ChevronLeft, Truck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useShipmentStore } from '@/store/useShipmentStore'
import { useAuthStore } from '@/store/useAuthStore'
import { useState, useEffect, useRef } from 'react'
import { shipmentService } from '@/services/shipmentService'
import { getGoodsTypeLabel, getStatusStyles } from '@/utils/shipmentUtils'
import DashboardStats from './components/DashboardStats'
import { Loading } from '@/components/ui/Loading'

const numberFormatter = new Intl.NumberFormat('en-US')

export const CustomerDashboard = () => {
    const { shipments = [], setShipments } = useShipmentStore()
    const { user } = useAuthStore()
    const [isLoading, setIsLoading] = useState(true)
    const [apiStats, setApiStats] = useState({
        total: 0,
        in_progress: 0,
        completed: 0,
        canceled: 0
    })
    const [apiNewBids, setApiNewBids] = useState([])
    const [apiError, setApiError] = useState(null)
    const isInitialMount = useRef(true)

    const fetchInitialData = async () => {
        setIsLoading(true)
        setApiError(null)
        try {
            // Fetch shipments and stats in parallel to be faster
            const [shipmentsRes, statsRes, bidsRes] = await Promise.all([
                shipmentService.searchShipments({ skip: 0, take: 5 }).catch(err => {
                    console.error('Shipments fetch error:', err);
                    if (err.message.includes('429') || err.message.includes('الحد المسموح به')) {
                        setApiError(err.message);
                    }
                    return { data: { shipments: [] } };
                }),
                shipmentService.getShipmentStats().catch(err => {
                    console.error('Stats fetch error:', err);
                    if (err.message.includes('429') || err.message.includes('الحد المسموح به')) {
                        setApiError(err.message);
                    }
                    return { status: false };
                }),
                shipmentService.getNewBids().catch(err => {
                    console.error('New bids fetch error:', err);
                    return { data: [] };
                })
            ]);

            // Handle shipments
            const shipmentsData = shipmentsRes.data?.shipments || (Array.isArray(shipmentsRes.data) ? shipmentsRes.data : [])
            setShipments(shipmentsData)
            // Handle stats
            if (statsRes && statsRes.status && statsRes.data) {
                const statsData = statsRes.data;
                setApiStats({
                    total: statsData.totalShipments || 0,
                    in_progress: statsData.inProgressShipments || 0,
                    completed: statsData.completedShipments || 0,
                    canceled: statsData.canceledShipments ?? statsData.cancelledShipments ?? statsData.canceled ?? 0
                })
            }

            // Handle new bids
            const newBidsData = Array.isArray(bidsRes?.data) ? bidsRes.data : (bidsRes?.data?.bids || bidsRes?.bids || [])
            setApiNewBids(newBidsData.slice(0, 3))
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        if (!isInitialMount.current) return;
        isInitialMount.current = false;
        fetchInitialData()
    }, [])

    return (
        <div className="space-y-6 md:space-y-8 font-cairo">
            {/* Page Header */}
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                    <h1 className="text-2xl sm:text-[28px] leading-[1.35] !font-semibold text-zinc-900 dark:text-zinc-100">
                        لوحة الشحنات
                    </h1>
                    <p className="text-sm leading-[1.6] text-zinc-600 dark:text-zinc-400 font-normal">
                        {user?.full_name ? (
                            <>
                                <span className="font-medium text-zinc-800 dark:text-zinc-200">{user.full_name}</span>
                                <span className="mx-2 text-zinc-300 dark:text-zinc-700">·</span>
                            </>
                        ) : null}
                        متابعة شحناتك النشطة والعروض الواردة من الكباتن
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

            {/* API Error Banner */}
            {apiError && (
                <div className="bg-red-50/80 dark:bg-red-950/30 border border-red-200/80 dark:border-red-900/50 rounded-2xl p-4 flex items-start gap-3 text-red-700 dark:text-red-400">
                    <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold">تعذّر تحديث البيانات</p>
                        <p className="text-[13px] font-normal text-red-600/90 dark:text-red-400/80 leading-[1.6]">
                            {apiError}
                        </p>
                    </div>
                </div>
            )}

            {/* Global Stats Grid */}
            <DashboardStats statsData={apiStats} isLoading={isLoading} />

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* 1. Recent Shipments (Main 2/3 Column on Desktop) */}
                <section className="order-2 lg:order-1 lg:col-span-2 bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5 space-y-4">
                    {/* Section Header */}
                    <div className="flex items-center justify-between gap-4 px-1">
                        <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-[10px] bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none">
                                <Truck className="h-4 w-4" strokeWidth={1.5} />
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h2 className="text-base sm:text-lg leading-[1.35] !font-semibold text-zinc-900 dark:text-zinc-100">
                                        أحدث الشحنات
                                    </h2>
                                    {shipments.length > 0 && (
                                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400 bg-white dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700/60 px-2 py-0.5 rounded-md tabular-nums">
                                            {numberFormatter.format(Math.min(shipments.length, 4))}
                                        </span>
                                    )}
                                </div>
                                <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400">
                                    آخر الطلبات المسجّلة وحالتها الحالية
                                </p>
                            </div>
                        </div>

                        <Link
                            to="/customer/shipments"
                            className="inline-flex items-center gap-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-brand-primary dark:hover:text-brand-primary transition-colors duration-150 shrink-0"
                        >
                            <span>عرض الكل</span>
                            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                        </Link>
                    </div>

                    {/* Standalone Shipment Cards */}
                    <div className="flex flex-col gap-4">
                        {isLoading && shipments.length === 0 ? (
                            <Loading section={true} text="جاري تحميل الشحنات" />
                        ) : shipments.length > 0 ? (
                            shipments.slice(0, 4).map((shipment) => {
                                const statusStyle = getStatusStyles(shipment.status)
                                return (
                                    <article
                                        key={shipment.id}
                                        className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors duration-150 flex flex-col gap-4"
                                    >
                                        {/* Card Header: ID, Goods Type, and Status */}
                                        <div className="flex flex-wrap justify-between items-center gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="h-9 w-9 rounded-[10px] bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700/60 text-zinc-500 dark:text-zinc-400 flex items-center justify-center shrink-0">
                                                    <Package className="h-4 w-4" strokeWidth={1.5} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                                                            <bdi dir="ltr">{shipment.displayId}</bdi>
                                                        </span>
                                                        <span className="text-zinc-300 dark:text-zinc-700">·</span>
                                                        <span className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 truncate">
                                                            {getGoodsTypeLabel(shipment.goodsType)}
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

                                        {/* Recessed Route Strip */}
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
                                            </div>
                                        </div>

                                        {/* Card Footer: Weight, Bids Count & Details Action */}
                                        <div className="flex items-center justify-between gap-4 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                                            <div className="flex items-center gap-4 text-[13px] tabular-nums">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-zinc-500 dark:text-zinc-400">الوزن:</span>
                                                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                                        {shipment.weight ? numberFormatter.format(Number(shipment.weight)) : '0'}{' '}
                                                        <span className="text-xs font-normal text-zinc-500">كجم</span>
                                                    </span>
                                                </div>

                                                {shipment.bidsCount > 0 && (
                                                    <>
                                                        <span className="h-3.5 w-px bg-zinc-200 dark:bg-zinc-700" />
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-zinc-500 dark:text-zinc-400">العروض:</span>
                                                            <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                                                {numberFormatter.format(Number(shipment.bidsCount))}
                                                            </span>
                                                        </div>
                                                    </>
                                                )}
                                            </div>

                                            <Link
                                                to={`/customer/shipments/${shipment.trackingNumber || shipment.id}`}
                                                className="inline-flex items-center justify-center h-9 px-4 rounded-lg text-[13px] font-medium text-zinc-700 dark:text-zinc-200 bg-zinc-50 dark:bg-zinc-800/80 border border-zinc-200/80 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white transition-colors duration-150 shrink-0"
                                            >
                                                التفاصيل
                                            </Link>
                                        </div>
                                    </article>
                                )
                            })
                        ) : (
                            <div className="py-12 px-6 text-center flex flex-col items-center justify-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300/80 dark:border-zinc-700">
                                <div className="h-11 w-11 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-400 mb-3">
                                    <Box className="h-5 w-5" strokeWidth={1.5} />
                                </div>
                                <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                                    لا توجد شحنات بعد
                                </h3>
                                <p className="text-[13px] text-zinc-500 dark:text-zinc-400 mb-4 max-w-xs leading-[1.6]">
                                    أنشئ أول شحنة لتستقبل عروض الأسعار من الكباتن المتاحين
                                </p>
                                <Link
                                    to="/customer/create"
                                    className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-[13px] font-medium hover:bg-zinc-800 dark:hover:bg-white transition-colors duration-150"
                                >
                                    <Plus className="h-4 w-4" strokeWidth={1.75} />
                                    <span>إنشاء أول شحنة</span>
                                </Link>
                            </div>
                        )}

                        {shipments.length > 0 && (
                            <div className="flex justify-center pt-1">
                                <Link
                                    to="/customer/shipments"
                                    className="inline-flex items-center gap-1.5 py-2 px-4 rounded-lg text-[13px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-brand-primary dark:hover:text-brand-primary hover:bg-white/80 dark:hover:bg-zinc-900/60 transition-colors duration-150"
                                >
                                    <span>عرض كل الشحنات</span>
                                    <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                                </Link>
                            </div>
                        )}
                    </div>
                </section>

                {/* 2. New Offers Panel (Top on Mobile / Side Column on Desktop) */}
                <aside className="order-1 lg:order-2 lg:col-start-3 lg:row-start-1">
                    <div className="bg-zinc-900 dark:bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 text-zinc-100">
                        <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-white/10">
                            <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-[10px] bg-white/[0.06] border border-white/10 flex items-center justify-center text-zinc-200 shrink-0">
                                    <TrendingUp className="h-4 w-4" strokeWidth={1.5} />
                                </div>
                                <div>
                                    <h2 className="text-base leading-[1.35] !font-semibold text-white">
                                        عروض جديدة
                                    </h2>
                                    <p className="text-xs font-normal text-zinc-400">
                                        أحدث عروض الكباتن الواردة
                                    </p>
                                </div>
                            </div>
                            {apiNewBids.length > 0 && (
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/[0.08] text-xs font-medium text-zinc-200 tabular-nums">
                                    <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
                                    {numberFormatter.format(apiNewBids.length)}
                                </span>
                            )}
                        </div>

                        <div className="space-y-3">
                            {isLoading && apiNewBids.length === 0 ? (
                                <div className="space-y-3">
                                    {[0, 1].map((i) => (
                                        <div
                                            key={i}
                                            className="bg-white/[0.04] border border-white/10 rounded-xl p-4 space-y-3 animate-pulse"
                                        >
                                            <div className="flex justify-between items-start gap-3">
                                                <div className="space-y-2 flex-1">
                                                    <div className="h-4 w-28 rounded bg-white/10" />
                                                    <div className="h-3 w-20 rounded bg-white/[0.06]" />
                                                </div>
                                                <div className="h-5 w-16 rounded bg-white/10" />
                                            </div>
                                            <div className="h-9 w-full rounded-lg bg-white/[0.08]" />
                                        </div>
                                    ))}
                                </div>
                            ) : apiNewBids.length > 0 ? (
                                apiNewBids.map((offer) => {
                                    const amount = parseFloat(
                                        offer.negotiatedAmount ||
                                        offer.negotiated_amount ||
                                        offer.new_amount ||
                                        offer.amount ||
                                        offer.price ||
                                        0
                                    )
                                    const shipmentId =
                                        offer.shipment?.trackingNumber ||
                                        offer.shipment?.tracking_number ||
                                        offer.shipmentDetails?.trackingNumber ||
                                        offer.shipment?.id ||
                                        offer.shipmentId ||
                                        offer.shipment_id ||
                                        offer.shipmentDetails?.id ||
                                        offer.shipmentDetails?._id

                                    return (
                                        <div
                                            key={offer.id}
                                            className="bg-white/[0.04] hover:bg-white/[0.07] border border-white/10 rounded-xl p-4 transition-colors duration-150 space-y-3"
                                        >
                                            <div className="flex justify-between items-start gap-3">
                                                <div className="min-w-0 space-y-0.5">
                                                    <p className="text-sm font-medium text-white truncate">
                                                        {offer.driver?.full_name || offer.driverName || 'كابتن'}
                                                    </p>
                                                    <p className="text-xs font-normal text-zinc-400 truncate">
                                                        {getGoodsTypeLabel(
                                                            offer.shipment?.goods_type || offer.shipment?.goodsType || offer.shipmentDetails?.goodsType,
                                                            offer.shipment?.other_goods_type || offer.shipment?.otherGoodsType || offer.shipmentDetails?.otherGoodsType
                                                        ) || 'شحنة عامة'}
                                                    </p>
                                                </div>

                                                <div className="text-end shrink-0 tabular-nums">
                                                    <span className="text-base font-semibold text-white">
                                                        {numberFormatter.format(amount)}
                                                    </span>{' '}
                                                    <span className="text-xs font-normal text-zinc-400">ج.م</span>
                                                </div>
                                            </div>

                                            <Link
                                                to={`/customer/bids/${shipmentId}`}
                                                className="w-full h-9 rounded-lg bg-white text-zinc-900 hover:bg-zinc-100 text-[13px] font-medium flex items-center justify-center transition-colors duration-150 active:scale-[0.98]"
                                            >
                                                مراجعة العرض
                                            </Link>
                                        </div>
                                    )
                                })
                            ) : (
                                <div className="bg-white/[0.03] border border-white/10 rounded-xl py-8 px-4 text-center space-y-2">
                                    <div className="h-9 w-9 rounded-lg bg-white/[0.06] flex items-center justify-center mx-auto text-zinc-400">
                                        <AlertCircle className="h-4 w-4" strokeWidth={1.5} />
                                    </div>
                                    <p className="text-sm font-medium text-zinc-200">لا توجد عروض جديدة</p>
                                    <p className="text-xs text-zinc-400 leading-[1.6]">
                                        ستظهر هنا عروض الكباتن فور تقديمها على شحناتك
                                    </p>
                                </div>
                            )}
                        </div>

                        {apiNewBids.length > 0 && (
                            <Link
                                to="/customer/bids"
                                className="mt-4 w-full h-9 rounded-lg text-[13px] font-medium text-zinc-300 hover:text-white hover:bg-white/[0.06] flex items-center justify-center gap-1 transition-colors duration-150"
                            >
                                <span>مشاهدة جميع العروض</span>
                                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                            </Link>
                        )}
                    </div>
                </aside>
            </div>
        </div>
    )
}



