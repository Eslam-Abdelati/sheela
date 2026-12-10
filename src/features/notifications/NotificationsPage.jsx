import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
    Bell,
    CheckCircle2,
    AlertTriangle,
    Info,
    X,
    CreditCard
} from 'lucide-react'
import { useNotificationStore } from '@/store/useNotificationStore'
import { useAuthStore } from '@/store/useAuthStore'
import { notificationService } from '@/services/notificationService'
import { cn } from '@/utils/cn'
import { formatDistanceToNow } from 'date-fns'
import { ar } from 'date-fns/locale'
import { Loading } from '@/components/ui/Loading'

const numberFormatter = new Intl.NumberFormat('en-US')

const FILTER_OPTIONS = [
    { id: 'all', label: 'الكل' },
    { id: 'unread', label: 'غير مقروء' },
    { id: 'read', label: 'تمت القراءة' }
]

const getNotifMeta = (type) => {
    if (type === 'success' || type === 'offer_accepted') {
        return {
            Icon: CheckCircle2,
            boxClass:
                'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-900/50'
        }
    }
    if (type === 'warning' || type === 'alert') {
        return {
            Icon: AlertTriangle,
            boxClass:
                'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-900/50'
        }
    }
    if (type === 'new_bid') {
        return {
            Icon: CreditCard,
            boxClass:
                'bg-orange-50 dark:bg-brand-primary/15 text-brand-primary border-brand-primary/25'
        }
    }
    return {
        Icon: Info,
        boxClass:
            'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-700'
    }
}

export const NotificationsPage = () => {
    const { role } = useAuthStore()
    const { notifications, setNotifications, markAsRead } = useNotificationStore()

    const [selectedNotification, setSelectedNotification] = useState(null)
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
    const [isDetailLoading, setIsDetailLoading] = useState(false)
    const [isListLoading, setIsListLoading] = useState(false)
    const [apiError, setApiError] = useState(null)
    const [filter, setFilter] = useState('all')

    useEffect(() => {
        let cancelled = false
        const fetchNotifications = async () => {
            setIsListLoading(true)
            setApiError(null)
            try {
                let isReadParam = null
                if (filter === 'read') isReadParam = true
                if (filter === 'unread') isReadParam = false

                const res = await notificationService.getUserNotifications(isReadParam)
                if (!cancelled) {
                    setNotifications(res)
                }
            } catch (err) {
                console.warn('Failed to fetch notifications:', err)
                if (!cancelled) {
                    setApiError(err?.message || 'تعذّر تحميل الإشعارات، يرجى المحاولة لاحقاً')
                }
            } finally {
                if (!cancelled) {
                    setIsListLoading(false)
                }
            }
        }
        fetchNotifications()
        return () => {
            cancelled = true
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filter])

    const roleFiltered = (notifications ?? []).filter(
        (n) => !n.recipientRole || n.recipientRole === role
    )
    const unreadCount = roleFiltered.filter((n) => !n.isRead).length

    const filteredList = roleFiltered
        .filter((n) => {
            if (filter === 'unread') return !n.isRead
            if (filter === 'read') return n.isRead
            return true
        })
        .sort(
            (a, b) =>
                new Date(b.createDateTime || b.createdAt) -
                new Date(a.createDateTime || a.createdAt)
        )

    const handleNotificationClick = async (notif) => {
        setIsDetailModalOpen(true)
        setIsDetailLoading(true)
        try {
            await notificationService.markAsRead(notif.id)
            setSelectedNotification(notif)
            markAsRead(notif.id)
        } catch (err) {
            console.warn('Failed to mark as read on server:', err)
            setSelectedNotification(notif)
            markAsRead(notif.id)
        } finally {
            setIsDetailLoading(false)
        }
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-10 font-cairo" dir="rtl">
            {/* Header Anchor — Solid Charcoal */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white">
                                الإشعارات
                            </h1>
                            {unreadCount > 0 && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-brand-primary/20 border border-brand-primary/35 text-xs font-medium text-orange-300 tabular-nums">
                                    <span className="h-1.5 w-1.5 rounded-full bg-brand-primary" />
                                    {numberFormatter.format(unreadCount)} غير مقروء
                                </span>
                            )}
                        </div>
                        <p className="text-sm font-normal text-zinc-400">
                            تحديثات الشحنات والعروض والمدفوعات الواردة على حسابك
                        </p>
                    </div>

                    {/* Filter Tabs */}
                    <div className="inline-flex items-center gap-1 bg-white/[0.06] border border-white/10 p-1 rounded-xl w-fit shrink-0">
                        {FILTER_OPTIONS.map((item) => {
                            const isSelected = filter === item.id
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setFilter(item.id)}
                                    className={cn(
                                        'px-3.5 h-8 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer',
                                        isSelected
                                            ? 'bg-white text-zinc-900'
                                            : 'text-zinc-300 hover:text-white hover:bg-white/[0.06]'
                                    )}
                                >
                                    {item.label}
                                </button>
                            )
                        })}
                    </div>
                </div>
            </header>

            {/* Error Banner */}
            {apiError && (
                <div className="bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-2xl p-4 flex items-start gap-3 text-red-700 dark:text-red-400">
                    <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={1.5} />
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold">تعذّر تحديث الإشعارات</p>
                        <p className="text-[13px] font-normal text-red-600/90 dark:text-red-400/80 leading-[1.6]">
                            {apiError}
                        </p>
                    </div>
                </div>
            )}

            {/* Notifications List Tray */}
            <section className="bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5">
                {isListLoading && filteredList.length === 0 ? (
                    <Loading section={true} text="جاري تحميل الإشعارات" />
                ) : filteredList.length > 0 ? (
                    <div className="flex flex-col gap-3">
                        {filteredList.map((notif) => {
                            const { Icon, boxClass } = getNotifMeta(notif.type)
                            const isUnread = !notif.isRead
                            return (
                                <article
                                    key={notif.id}
                                    onClick={() => handleNotificationClick(notif)}
                                    className={cn(
                                        'bg-white dark:bg-zinc-900 border rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors duration-150 cursor-pointer',
                                        isUnread
                                            ? 'border-zinc-300/90 dark:border-zinc-700 border-s-2 border-s-brand-primary'
                                            : 'border-zinc-200/80 dark:border-zinc-800'
                                    )}
                                >
                                    <div className="flex items-start gap-3.5">
                                        <div
                                            className={cn(
                                                'h-10 w-10 rounded-[10px] border flex items-center justify-center shrink-0 mt-0.5',
                                                boxClass
                                            )}
                                        >
                                            <Icon className="h-5 w-5" strokeWidth={1.5} />
                                        </div>

                                        <div className="flex-1 min-w-0 space-y-1">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    {isUnread && (
                                                        <span
                                                            aria-hidden="true"
                                                            className="h-2 w-2 rounded-full bg-brand-primary shrink-0"
                                                        />
                                                    )}
                                                    <h2
                                                        className={cn(
                                                            'text-sm sm:text-base leading-[1.4] truncate',
                                                            isUnread
                                                                ? '!font-semibold text-zinc-900 dark:text-zinc-100'
                                                                : '!font-medium text-zinc-700 dark:text-zinc-300'
                                                        )}
                                                    >
                                                        {notif.title}
                                                    </h2>
                                                </div>

                                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 shrink-0">
                                                    {formatDistanceToNow(
                                                        new Date(notif.createDateTime || notif.createdAt || new Date()),
                                                        { addSuffix: true, locale: ar }
                                                    )}
                                                </span>
                                            </div>

                                            <p
                                                className={cn(
                                                    'text-[13px] leading-[1.6] line-clamp-2 max-w-3xl font-normal',
                                                    isUnread
                                                        ? 'text-zinc-700 dark:text-zinc-300'
                                                        : 'text-zinc-500 dark:text-zinc-400'
                                                )}
                                            >
                                                {notif.body || notif.desc || notif.message}
                                            </p>
                                        </div>
                                    </div>
                                </article>
                            )
                        })}
                    </div>
                ) : (
                    <div className="py-14 px-6 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300/80 dark:border-zinc-700 space-y-2.5">
                        <div className="h-11 w-11 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-400 mx-auto">
                            <Bell className="h-5 w-5" strokeWidth={1.5} />
                        </div>
                        <h2 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                            لا توجد إشعارات
                        </h2>
                        <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400 max-w-xs mx-auto leading-[1.6]">
                            ستظهر هنا تحديثات شحناتك وعروض الكباتن فور وصولها
                        </p>
                    </div>
                )}
            </section>

            {/* Notification Detail Modal */}
            {isDetailModalOpen &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center p-4 font-cairo"
                        dir="rtl"
                    >
                        <AnimatePresence>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.18 }}
                                onClick={() => setIsDetailModalOpen(false)}
                                className="absolute inset-0 bg-zinc-950/50 cursor-pointer"
                            />
                        </AnimatePresence>

                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 10 }}
                            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                            className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] dark:shadow-none border border-zinc-200/90 dark:border-zinc-800 overflow-hidden"
                        >
                            {isDetailLoading ? (
                                <Loading
                                    section={true}
                                    text="جاري تحميل التفاصيل"
                                    className="border-none rounded-none py-14"
                                />
                            ) : selectedNotification ? (
                                (() => {
                                    const { Icon, boxClass } = getNotifMeta(selectedNotification.type)
                                    return (
                                        <div className="p-5 sm:p-6 space-y-5">
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="flex items-start gap-3">
                                                    <div
                                                        className={cn(
                                                            'h-10 w-10 rounded-[10px] border flex items-center justify-center shrink-0',
                                                            boxClass
                                                        )}
                                                    >
                                                        <Icon className="h-5 w-5" strokeWidth={1.5} />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100 leading-[1.4]">
                                                            {selectedNotification.title}
                                                        </h3>
                                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 mt-1">
                                                            {formatDistanceToNow(
                                                                new Date(
                                                                    selectedNotification.createDateTime ||
                                                                        selectedNotification.createdAt ||
                                                                        new Date()
                                                                ),
                                                                { addSuffix: true, locale: ar }
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => setIsDetailModalOpen(false)}
                                                    aria-label="إغلاق"
                                                    className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer shrink-0"
                                                >
                                                    <X className="h-4 w-4" strokeWidth={1.5} />
                                                </button>
                                            </div>

                                            <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-xl border border-zinc-200/70 dark:border-zinc-800">
                                                <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-[1.7] font-normal">
                                                    {selectedNotification.body ||
                                                        selectedNotification.desc ||
                                                        selectedNotification.message}
                                                </p>
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => setIsDetailModalOpen(false)}
                                                className="w-full h-10 bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white text-white dark:text-zinc-900 text-sm font-medium rounded-[10px] transition-colors duration-150 cursor-pointer"
                                            >
                                                إغلاق
                                            </button>
                                        </div>
                                    )
                                })()
                            ) : null}
                        </motion.div>
                    </div>,
                    document.body
                )}
        </div>
    )
}
