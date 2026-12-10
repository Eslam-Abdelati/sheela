import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import {
    Bell,
    Moon,
    Sun,
    User,
    Menu,
    X,
    LogOut,
    Settings,
    ChevronDown,
    CheckCircle2,
    AlertTriangle,
    Info,
    CreditCard,
    Star
} from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { useThemeStore } from '@/store/useThemeStore'
import { useUIStore } from '@/store/useUIStore'
import { useNotificationStore } from '@/store/useNotificationStore'
import { notificationService } from '@/services/notificationService'
import { cn } from '@/utils/cn'
import { AnimatePresence, motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { ar } from 'date-fns/locale'

const numberFormatter = new Intl.NumberFormat('en-US')

export const Topbar = () => {
    const { user, logout, role } = useAuthStore()
    const { theme, toggleTheme } = useThemeStore()
    const { toggleSidebar, isSidebarOpen } = useUIStore()
    const { notifications, markAsRead, setNotifications } = useNotificationStore()

    // Fetch notifications on mount
    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const res = await notificationService.getUserNotifications()
                setNotifications(res)
            } catch (err) {
                console.warn('Failed to fetch notifications:', err)
            }
        }

        if (user) {
            fetchNotifications()
            const interval = setInterval(fetchNotifications, 60000)
            return () => clearInterval(interval)
        }
    }, [user])

    const filteredNotifications = (notifications ?? []).filter(
        (n) => !n.recipientRole || n.recipientRole === role
    )
    const activeNotifications = filteredNotifications.filter((n) => !n.isRead)

    const navigate = useNavigate()

    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
    const [selectedNotification, setSelectedNotification] = useState(null)
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false)
    const [isDetailLoading, setIsDetailLoading] = useState(false)

    const notificationRef = useRef(null)
    const userMenuRef = useRef(null)

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (notificationRef.current && !notificationRef.current.contains(event.target)) {
                setIsNotificationsOpen(false)
            }
            if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
                setIsUserMenuOpen(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleLogout = () => {
        logout()
        navigate('/login')
    }

    const handleNotificationClick = async (notif) => {
        setIsNotificationsOpen(false)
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

    const getRoleName = (r) => {
        const roles = {
            client: 'عميل',
            driver: 'كابتن',
            governorate: 'المحافظة',
            admin: 'مدير النظام',
            company: 'شركة',
            customer: 'عميل'
        }
        return roles[r] || 'مستخدم'
    }

    const avatarUrl =
        user?.driverDetails?.profile_picture ||
        user?.profile_picture ||
        user?.avatar ||
        user?.image

    const roleRoutePrefix = role === 'client' ? 'customer' : role

    return (
        <header className="h-16 bg-white dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800 px-4 md:px-6 flex items-center justify-between sticky top-0 z-40 font-cairo transition-colors duration-150">
            {/* Start: Mobile Sidebar Toggle */}
            <div className="flex items-center gap-3 flex-1">
                <button
                    onClick={toggleSidebar}
                    aria-label={isSidebarOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
                    className="lg:hidden h-9 w-9 flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-[10px] transition-colors duration-150 cursor-pointer"
                >
                    {isSidebarOpen ? (
                        <X className="h-[18px] w-[18px]" strokeWidth={1.5} />
                    ) : (
                        <Menu className="h-[18px] w-[18px]" strokeWidth={1.5} />
                    )}
                </button>
            </div>

            {/* End: Controls */}
            <div className="flex items-center gap-2 sm:gap-3">
                {/* Theme Toggle */}
                <button
                    onClick={toggleTheme}
                    aria-label={theme === 'light' ? 'الوضع الداكن' : 'الوضع الفاتح'}
                    title={theme === 'light' ? 'الوضع الداكن' : 'الوضع الفاتح'}
                    className="h-9 w-9 flex items-center justify-center text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700/70 rounded-[10px] transition-colors duration-150 cursor-pointer"
                >
                    {theme === 'light' ? (
                        <Moon className="h-[18px] w-[18px]" strokeWidth={1.5} />
                    ) : (
                        <Sun className="h-[18px] w-[18px]" strokeWidth={1.5} />
                    )}
                </button>

                {/* Notifications */}
                <div className="relative" ref={notificationRef}>
                    <button
                        onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                        aria-label="الإشعارات"
                        title="الإشعارات"
                        className={cn(
                            'h-9 w-9 flex items-center justify-center rounded-[10px] border transition-colors duration-150 relative cursor-pointer',
                            isNotificationsOpen
                                ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 bg-zinc-50 dark:bg-zinc-800/60 hover:bg-zinc-100 dark:hover:bg-zinc-800 border-zinc-200/80 dark:border-zinc-700/70'
                        )}
                    >
                        <Bell className="h-[18px] w-[18px]" strokeWidth={1.5} />
                        {activeNotifications.length > 0 && (
                            <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] bg-brand-primary text-white text-[11px] font-medium rounded-full border-2 border-white dark:border-zinc-900 flex items-center justify-center px-1 tabular-nums">
                                {numberFormatter.format(activeNotifications.length)}
                            </span>
                        )}
                    </button>

                    <AnimatePresence>
                        {isNotificationsOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 6 }}
                                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                className="fixed md:absolute inset-x-4 md:inset-x-auto md:end-0 top-[70px] md:top-full mt-2 w-auto md:w-[360px] max-w-[calc(100vw-32px)] md:max-w-none mx-auto md:mx-0 bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-none rounded-2xl overflow-hidden z-50"
                            >
                                <div className="px-4 py-3.5 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                                    <h4 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                        الإشعارات
                                    </h4>
                                    {activeNotifications.length > 0 && (
                                        <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                            {numberFormatter.format(activeNotifications.length)} غير مقروء
                                        </span>
                                    )}
                                </div>

                                <div className="max-h-[380px] overflow-y-auto custom-scrollbar divide-y divide-zinc-100 dark:divide-zinc-800/80">
                                    {filteredNotifications.length > 0 ? (
                                        filteredNotifications.slice(0, 5).map((notif) => (
                                            <button
                                                key={notif.id}
                                                type="button"
                                                onClick={() => handleNotificationClick(notif)}
                                                className={cn(
                                                    'w-full text-start px-4 py-3.5 transition-colors duration-150 cursor-pointer block',
                                                    !notif.isRead
                                                        ? 'bg-zinc-50 dark:bg-zinc-800/50 border-s-2 border-s-brand-primary'
                                                        : 'bg-white dark:bg-zinc-900 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30'
                                                )}
                                            >
                                                <div className="flex items-start justify-between gap-3 mb-1">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span
                                                            className={cn(
                                                                'shrink-0',
                                                                notif.type === 'success'
                                                                    ? 'text-emerald-600 dark:text-emerald-500'
                                                                    : notif.type === 'warning'
                                                                        ? 'text-amber-600 dark:text-amber-500'
                                                                        : 'text-zinc-500 dark:text-zinc-400'
                                                            )}
                                                        >
                                                            {notif.type === 'success' ? (
                                                                <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                                                            ) : notif.type === 'warning' ? (
                                                                <AlertTriangle className="h-4 w-4" strokeWidth={1.5} />
                                                            ) : (
                                                                <Info className="h-4 w-4" strokeWidth={1.5} />
                                                            )}
                                                        </span>
                                                        <h5
                                                            className={cn(
                                                                'text-[13px] leading-[1.4] truncate',
                                                                !notif.isRead
                                                                    ? '!font-semibold text-zinc-900 dark:text-zinc-100'
                                                                    : '!font-medium text-zinc-700 dark:text-zinc-300'
                                                            )}
                                                        >
                                                            {notif.title}
                                                        </h5>
                                                    </div>
                                                    <span className="text-xs font-normal text-zinc-400 dark:text-zinc-500 whitespace-nowrap shrink-0">
                                                        {formatDistanceToNow(
                                                            new Date(notif.createdAt || new Date()),
                                                            { addSuffix: true, locale: ar }
                                                        )}
                                                    </span>
                                                </div>
                                                <p className="text-xs leading-[1.6] text-zinc-500 dark:text-zinc-400 line-clamp-2 ps-6 font-normal">
                                                    {notif.desc}
                                                </p>
                                            </button>
                                        ))
                                    ) : (
                                        <div className="py-10 px-4 text-center space-y-2">
                                            <Bell
                                                className="h-6 w-6 text-zinc-300 dark:text-zinc-600 mx-auto"
                                                strokeWidth={1.5}
                                            />
                                            <p className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
                                                لا توجد إشعارات جديدة
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => {
                                        navigate(`/${roleRoutePrefix}/notifications`)
                                        setIsNotificationsOpen(false)
                                    }}
                                    className="w-full py-3 px-4 text-center text-[13px] font-medium text-zinc-600 dark:text-zinc-300 hover:text-brand-primary dark:hover:text-brand-primary hover:bg-zinc-50 dark:hover:bg-zinc-800/60 border-t border-zinc-100 dark:border-zinc-800 transition-colors duration-150 cursor-pointer"
                                >
                                    عرض جميع الإشعارات
                                </button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>

                <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 mx-0.5 hidden sm:block" />

                {/* User Profile Menu */}
                <div className="relative" ref={userMenuRef}>
                    <button
                        type="button"
                        onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                        className="flex items-center gap-2.5 px-2 py-1.5 rounded-[10px] hover:bg-zinc-100/80 dark:hover:bg-zinc-800/70 transition-colors duration-150 cursor-pointer"
                    >
                        <div className="h-8 w-8 bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 rounded-lg flex items-center justify-center text-zinc-700 dark:text-zinc-200 overflow-hidden text-[13px] font-medium shrink-0">
                            {avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt={user?.full_name || 'المستخدم'}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.target.onerror = null
                                        e.target.src = ''
                                        e.target.parentElement.textContent = user?.full_name?.charAt(0) || 'م'
                                    }}
                                />
                            ) : (
                                user?.full_name?.charAt(0) || <User className="h-4 w-4" strokeWidth={1.5} />
                            )}
                        </div>
                        <div className="text-start hidden lg:block">
                            <p className="text-[13px] font-medium text-zinc-900 dark:text-zinc-100 leading-tight max-w-[140px] truncate">
                                {user?.full_name || 'المستخدم'}
                            </p>
                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 leading-tight mt-0.5">
                                {getRoleName(user?.role || role)}
                            </p>
                        </div>
                        <ChevronDown
                            className={cn(
                                'h-4 w-4 text-zinc-400 hidden lg:block transition-transform duration-150',
                                isUserMenuOpen && 'rotate-180'
                            )}
                            strokeWidth={1.5}
                        />
                    </button>

                    <AnimatePresence>
                        {isUserMenuOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 6 }}
                                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                className="absolute end-0 top-full mt-2 w-[260px] bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-none rounded-2xl overflow-hidden z-50"
                            >
                                {/* Account Summary */}
                                <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/40 space-y-3">
                                    <div className="flex items-center gap-3">
                                        <div className="h-10 w-10 bg-white dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 rounded-[10px] flex items-center justify-center font-medium text-zinc-700 dark:text-zinc-200 overflow-hidden shrink-0">
                                            {avatarUrl ? (
                                                <img
                                                    src={avatarUrl}
                                                    alt={user?.full_name || 'المستخدم'}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                user?.full_name?.charAt(0) || 'م'
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <h5 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100 leading-tight truncate">
                                                {user?.full_name || 'المستخدم'}
                                            </h5>
                                            {user?.email && (
                                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                                                    <bdi dir="ltr">{user.email}</bdi>
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <div className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 px-3 py-2 rounded-lg">
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                الرصيد
                                            </p>
                                            <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
                                                0 <span className="text-xs font-normal text-zinc-500">ج.م</span>
                                            </p>
                                        </div>
                                        {role === 'driver' && (
                                            <div className="flex-1 bg-white dark:bg-zinc-900 border border-zinc-200/70 dark:border-zinc-800 px-3 py-2 rounded-lg">
                                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                    التقييم
                                                </p>
                                                <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1 tabular-nums mt-0.5">
                                                    <Star
                                                        className="h-3.5 w-3.5 text-amber-500 fill-amber-500"
                                                        strokeWidth={1.5}
                                                    />
                                                    <span>
                                                        {user?.averageRating ||
                                                            user?.driverDetails?.averageRating ||
                                                            '0.0'}
                                                    </span>
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Menu Links */}
                                <div className="p-1.5 space-y-0.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigate(`/${roleRoutePrefix}/profile`)
                                            setIsUserMenuOpen(false)
                                        }}
                                        className="w-full flex items-center gap-2.5 h-9 px-3 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800 rounded-lg transition-colors duration-150 cursor-pointer"
                                    >
                                        <User className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.5} />
                                        <span>الملف الشخصي</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigate(`/${roleRoutePrefix}/settings`)
                                            setIsUserMenuOpen(false)
                                        }}
                                        className="w-full flex items-center gap-2.5 h-9 px-3 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800 rounded-lg transition-colors duration-150 cursor-pointer"
                                    >
                                        <Settings className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.5} />
                                        <span>الإعدادات</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigate(`/${roleRoutePrefix}/billing`)
                                            setIsUserMenuOpen(false)
                                        }}
                                        className="w-full flex items-center gap-2.5 h-9 px-3 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100/80 dark:hover:bg-zinc-800 rounded-lg transition-colors duration-150 cursor-pointer"
                                    >
                                        <CreditCard className="h-4 w-4 text-zinc-400 shrink-0" strokeWidth={1.5} />
                                        <span>المحفظة والفواتير</span>
                                    </button>
                                </div>

                                <div className="p-1.5 border-t border-zinc-100 dark:border-zinc-800">
                                    <button
                                        type="button"
                                        onClick={handleLogout}
                                        className="w-full flex items-center gap-2.5 h-9 px-3 text-[13px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors duration-150 cursor-pointer"
                                    >
                                        <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                                        <span>تسجيل الخروج</span>
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Notification Detail Modal */}
            {isDetailModalOpen &&
                createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 font-cairo" dir="rtl">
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
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.12)] dark:shadow-none border border-zinc-200/80 dark:border-zinc-800 overflow-hidden"
                        >
                            {isDetailLoading ? (
                                <div className="p-12 text-center space-y-3">
                                    <div className="h-8 w-8 border-2 border-zinc-300 dark:border-zinc-700 border-t-brand-primary rounded-full animate-spin mx-auto" />
                                    <p className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                                        جاري تحميل التفاصيل
                                    </p>
                                </div>
                            ) : selectedNotification ? (
                                <div className="p-5 sm:p-6 space-y-5">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-start gap-3">
                                            <div
                                                className={cn(
                                                    'h-10 w-10 rounded-[10px] border flex items-center justify-center shrink-0',
                                                    selectedNotification.type === 'success' ||
                                                        selectedNotification.type === 'offer_accepted'
                                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-200/70 dark:border-emerald-800/60'
                                                        : selectedNotification.type === 'warning' ||
                                                              selectedNotification.type === 'alert'
                                                            ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-800/60'
                                                            : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200/70 dark:border-zinc-700'
                                                )}
                                            >
                                                {selectedNotification.type === 'success' ||
                                                selectedNotification.type === 'offer_accepted' ? (
                                                    <CheckCircle2 className="h-5 w-5" strokeWidth={1.5} />
                                                ) : selectedNotification.type === 'warning' ||
                                                  selectedNotification.type === 'alert' ? (
                                                    <AlertTriangle className="h-5 w-5" strokeWidth={1.5} />
                                                ) : selectedNotification.type === 'new_bid' ? (
                                                    <CreditCard className="h-5 w-5" strokeWidth={1.5} />
                                                ) : (
                                                    <Info className="h-5 w-5" strokeWidth={1.5} />
                                                )}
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
                            ) : null}
                        </motion.div>
                    </div>,
                    document.body
                )}
        </header>
    )
}


