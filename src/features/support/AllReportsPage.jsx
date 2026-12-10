import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
    Search,
    ChevronLeft,
    MessageSquare,
    CheckCircle2,
    Clock,
    ArrowRight,
    X,
    Plus
} from 'lucide-react'
import { cn } from '@/utils/cn'

const REPORTS_DATA = [
    {
        id: '123',
        type: 'مشكلة في شحنة',
        status: 'قيد المراجعة',
        date: '2024-03-10',
        shipment: 'SH-8291',
        description: 'تأخر الكابتن في الوصول لنقطة الاستلام لأكثر من ساعتين بدون أي تواصل مسبق.',
        reply: null
    },
    {
        id: '122',
        type: 'مشكلة في الدفع',
        status: 'تم الحل',
        date: '2024-03-05',
        shipment: 'SH-7750',
        description: 'لم يتم تحديث حالة الدفع بعد التحويل عبر فودافون كاش رغم مرور أكثر من 24 ساعة.',
        reply: 'تم التحقق من عملية التحويل وتحديث حالة الشحنة إلى مدفوعة. نعتذر عن التأخير.'
    },
    {
        id: '115',
        type: 'مشكلة مع سائق',
        status: 'مرفوض',
        date: '2024-02-28',
        shipment: 'SH-9012',
        description: 'سلوك غير لائق من السائق عند التسليم ومحاولة تحصيل مبلغ إضافي غير المتفق عليه.',
        reply: 'بعد مراجعة تفاصيل الرحلة، تبيّن أن المبلغ الإضافي كان مقابل رسوم انتظار معتمدة.'
    }
]

const STATUS_FILTERS = ['all', 'قيد المراجعة', 'تم الحل', 'مرفوض']

export const AllReportsPage = () => {
    const [filter, setFilter] = useState('all')
    const [searchQuery, setSearchQuery] = useState('')
    const [selectedReport, setSelectedReport] = useState(null)

    const getStatusBadge = (status) => {
        switch (status) {
            case 'تم الحل':
                return {
                    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50',
                    dot: 'bg-emerald-600'
                }
            case 'قيد المراجعة':
                return {
                    badge: 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50',
                    dot: 'bg-amber-500'
                }
            case 'مرفوض':
                return {
                    badge: 'bg-red-50 text-red-700 border-red-200/70 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900/50',
                    dot: 'bg-red-600'
                }
            default:
                return {
                    badge: 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
                    dot: 'bg-zinc-400'
                }
        }
    }

    const filteredReports = REPORTS_DATA.filter(
        (r) =>
            (filter === 'all' || r.status === filter) &&
            (r.id.includes(searchQuery.trim()) ||
                r.type.includes(searchQuery.trim()) ||
                r.shipment.toLowerCase().includes(searchQuery.trim().toLowerCase()))
    )

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-10 font-cairo" dir="rtl">
            {/* Header Anchor — Solid Charcoal */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2">
                        <Link
                            to="../report"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors duration-150"
                        >
                            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                            <span>العودة إلى الدعم الفني</span>
                        </Link>
                        <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white">
                            سجل البلاغات
                        </h1>
                        <p className="text-sm font-normal text-zinc-400">
                            متابعة حالة البلاغات السابقة والردود الواردة من فريق الدعم
                        </p>
                    </div>

                    <Link
                        to="../report"
                        className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium transition-colors duration-150 active:scale-[0.98] shrink-0 w-full sm:w-auto"
                    >
                        <Plus className="h-4 w-4" strokeWidth={1.75} />
                        <span>تقديم بلاغ جديد</span>
                    </Link>
                </div>
            </header>

            {/* Search & Status Filters */}
            <section className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none flex flex-col lg:flex-row items-stretch lg:items-center gap-3.5">
                <div className="relative flex-1">
                    <Search
                        className="absolute start-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 pointer-events-none"
                        strokeWidth={1.5}
                    />
                    <input
                        type="text"
                        placeholder="ابحث برقم البلاغ أو نوع المشكلة أو رقم الشحنة"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full h-11 bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/90 dark:border-zinc-700/80 rounded-[10px] ps-10 pe-4 text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {STATUS_FILTERS.map((status) => {
                        const isSelected = filter === status
                        return (
                            <button
                                key={status}
                                type="button"
                                onClick={() => setFilter(status)}
                                className={cn(
                                    'px-3.5 h-9 rounded-lg text-[13px] font-medium border transition-colors duration-150 cursor-pointer',
                                    isSelected
                                        ? 'bg-zinc-900 dark:bg-zinc-100 border-zinc-900 dark:border-zinc-100 text-white dark:text-zinc-900'
                                        : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200/80 dark:border-zinc-700/60 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                )}
                            >
                                {status === 'all' ? 'الكل' : status}
                            </button>
                        )
                    })}
                </div>
            </section>

            {/* Reports List Tray */}
            <section className="bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5">
                {filteredReports.length > 0 ? (
                    <div className="flex flex-col gap-3.5">
                        {filteredReports.map((report) => {
                            const statusStyle = getStatusBadge(report.status)
                            return (
                                <article
                                    key={report.id}
                                    onClick={() => setSelectedReport(report)}
                                    className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors duration-150 cursor-pointer"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="flex-1 min-w-0 space-y-2">
                                            <div className="flex items-start gap-3">
                                                <div className="h-9 w-9 rounded-[10px] bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/70 dark:border-zinc-700/60 flex items-center justify-center text-zinc-500 dark:text-zinc-400 shrink-0 mt-0.5">
                                                    <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
                                                </div>
                                                <div className="min-w-0 space-y-0.5">
                                                    <div className="flex flex-wrap items-center gap-2 tabular-nums">
                                                        <h3 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                                            بلاغ <bdi dir="ltr">#{report.id}</bdi>
                                                        </h3>
                                                        <span className="text-zinc-300 dark:text-zinc-700">·</span>
                                                        <span className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
                                                            {report.type}
                                                        </span>
                                                        <span className="text-zinc-300 dark:text-zinc-700">·</span>
                                                        <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                            <bdi dir="ltr">{report.date}</bdi>
                                                        </span>
                                                    </div>
                                                    <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 leading-[1.6] line-clamp-1">
                                                        {report.description}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border',
                                                    statusStyle.badge
                                                )}
                                            >
                                                <span className={cn('h-1.5 w-1.5 rounded-full', statusStyle.dot)} />
                                                <span>{report.status}</span>
                                            </span>

                                            <span className="inline-flex items-center gap-1 text-[13px] font-medium text-zinc-600 dark:text-zinc-300">
                                                <span>التفاصيل</span>
                                                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                                            </span>
                                        </div>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                ) : (
                    <div className="py-12 px-6 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300/80 dark:border-zinc-700 space-y-2">
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            لا توجد بلاغات مطابقة
                        </p>
                        <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400">
                            جرّب تعديل كلمة البحث أو اختيار حالة أخرى
                        </p>
                    </div>
                )}
            </section>

            {/* Detail Modal */}
            <AnimatePresence>
                {selectedReport && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/50 font-cairo"
                        onClick={() => setSelectedReport(null)}
                    >
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 w-full max-w-xl rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] dark:shadow-none overflow-hidden"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="px-5 py-4 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-start justify-between gap-4">
                                <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                        <h2 className="text-base sm:text-lg !font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                                            تفاصيل البلاغ <bdi dir="ltr">#{selectedReport.id}</bdi>
                                        </h2>
                                        <span
                                            className={cn(
                                                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border',
                                                getStatusBadge(selectedReport.status).badge
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    'h-1.5 w-1.5 rounded-full',
                                                    getStatusBadge(selectedReport.status).dot
                                                )}
                                            />
                                            <span>{selectedReport.status}</span>
                                        </span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                                        <span>{selectedReport.type}</span>
                                        <span>·</span>
                                        <bdi dir="ltr">{selectedReport.shipment}</bdi>
                                        <span>·</span>
                                        <bdi dir="ltr">{selectedReport.date}</bdi>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setSelectedReport(null)}
                                    aria-label="إغلاق"
                                    className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60 transition-colors duration-150 cursor-pointer shrink-0"
                                >
                                    <X className="h-4 w-4" strokeWidth={1.5} />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <div className="p-5 sm:p-6 space-y-4">
                                <div className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-800 p-4 rounded-xl space-y-1.5">
                                    <h3 className="text-xs !font-medium text-zinc-500 dark:text-zinc-400">
                                        وصف المشكلة
                                    </h3>
                                    <p className="text-sm font-normal text-zinc-800 dark:text-zinc-200 leading-[1.7]">
                                        {selectedReport.description}
                                    </p>
                                </div>

                                {selectedReport.reply ? (
                                    <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 p-4 rounded-xl space-y-1.5">
                                        <h3 className="text-xs !font-medium text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                                            <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                                            <span>رد الدعم الفني</span>
                                        </h3>
                                        <p className="text-sm font-normal text-zinc-800 dark:text-zinc-200 leading-[1.7]">
                                            {selectedReport.reply}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 p-4 rounded-xl flex items-start gap-3">
                                        <Clock
                                            className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                                            strokeWidth={1.5}
                                        />
                                        <div className="space-y-0.5">
                                            <h3 className="text-sm !font-semibold text-amber-900 dark:text-amber-300">
                                                قيد المراجعة
                                            </h3>
                                            <p className="text-[13px] font-normal text-amber-800/80 dark:text-amber-400/80 leading-[1.6]">
                                                يعمل فريق الدعم على فحص البلاغ وسيصلك الرد عبر الإشعارات
                                            </p>
                                        </div>
                                    </div>
                                )}

                                <button
                                    type="button"
                                    onClick={() => setSelectedReport(null)}
                                    className="w-full h-10 bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 rounded-[10px] text-sm font-medium transition-colors duration-150 cursor-pointer"
                                >
                                    إغلاق
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
