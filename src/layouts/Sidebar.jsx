import { Link, useLocation } from 'react-router-dom'
import {
    BarChart3,
    Package,
    Truck,
    Settings,
    LogOut,
    LayoutDashboard,
    PlusSquare,
    FileSearch,
    AlertTriangle,
    MapPin,
    X,
    MessageSquare
} from 'lucide-react'
import { useAuthStore } from '@/store/useAuthStore'
import { useUIStore } from '@/store/useUIStore'
import { cn } from '@/utils/cn'
import { Logo } from '@/components/Logo'

const navigation = {
    customer: [
        { name: 'الرئيسية', href: '/customer', icon: LayoutDashboard },
        { name: 'إنشاء شحنة', href: '/customer/create', icon: PlusSquare },
        { name: 'شحناتي', href: '/customer/shipments', icon: Package },
        { name: 'العروض', href: '/customer/bids', icon: FileSearch },
        { name: 'تتبع الشحنات', href: '/customer/tracking', icon: MapPin },
        { name: 'الدعم الفني', href: '/customer/report', icon: MessageSquare },
        { name: 'الإعدادات', href: '/customer/settings', icon: Settings },
    ],
    driver: [
        { name: 'الرئيسية', href: '/driver', icon: LayoutDashboard },
        { name: 'شحنات متاحة', href: '/driver/available', icon: FileSearch },
        { name: 'سجل رحلاتي', href: '/driver/active', icon: Truck },
        { name: 'تنبيهات الطريق', href: '/driver/alerts', icon: AlertTriangle },
        { name: 'التقارير', href: '/driver/reports', icon: BarChart3 },
        { name: 'الدعم الفني', href: '/driver/report', icon: MessageSquare },
        { name: 'الإعدادات', href: '/driver/settings', icon: Settings },
    ],
}

export const Sidebar = () => {
    const { role, logout } = useAuthStore()
    const { isSidebarOpen, closeSidebar } = useUIStore()
    const location = useLocation()

    const links = navigation[role] || []

    return (
        <aside
            className={cn(
                'fixed inset-y-0 start-0 z-50 flex h-full w-64 flex-col bg-[#111113] text-zinc-300 border-e border-white/[0.08] transition-transform duration-200 ease-out lg:static lg:translate-x-0 font-cairo',
                isSidebarOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
            )}
        >
            {/* Logo Area — aligned to Topbar height (64px) */}
            <div className="flex h-16 items-center justify-between px-4 shrink-0 border-b border-white/[0.08]">
                <Logo
                    to={links[0]?.href || '/'}
                    variant="white"
                    boxClassName="h-9 w-9 bg-brand-primary border-0 shadow-none rounded-[10px] flex items-center justify-center text-white"
                    iconClassName="h-5 w-5"
                    textClassName="text-base !font-semibold text-white"
                />
                <button
                    onClick={closeSidebar}
                    aria-label="إغلاق القائمة"
                    className="lg:hidden h-8 w-8 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors duration-150 cursor-pointer"
                >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
            </div>

            {/* Navigation Links */}
            <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto custom-scrollbar">
                {links.map((item) => {
                    const isActive = location.pathname === item.href
                    return (
                        <Link
                            key={item.href}
                            to={item.href}
                            onClick={() => {
                                if (window.innerWidth < 1024) closeSidebar()
                            }}
                            className={cn(
                                'group flex items-center gap-3 h-10 px-3 text-sm rounded-[10px] transition-colors duration-150 relative',
                                isActive
                                    ? 'bg-white/[0.09] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                                    : 'text-zinc-400 font-normal hover:bg-white/[0.04] hover:text-zinc-100'
                            )}
                        >
                            {isActive && (
                                <span
                                    aria-hidden="true"
                                    className="absolute start-0 top-2 bottom-2 w-0.5 rounded-full bg-brand-primary"
                                />
                            )}
                            <item.icon
                                className={cn(
                                    'h-[18px] w-[18px] shrink-0 transition-colors duration-150',
                                    isActive
                                        ? 'text-brand-primary'
                                        : 'text-zinc-500 group-hover:text-zinc-300'
                                )}
                                strokeWidth={1.5}
                            />
                            <span className="truncate">{item.name}</span>
                        </Link>
                    )
                })}
            </nav>

            {/* Bottom Footer Area */}
            <div className="p-3 mt-auto border-t border-white/[0.08]">
                <button
                    onClick={logout}
                    className="flex w-full items-center gap-3 h-10 px-3 text-sm font-normal text-zinc-400 hover:text-red-400 hover:bg-red-500/10 rounded-[10px] transition-colors duration-150 cursor-pointer"
                >
                    <LogOut className="h-[18px] w-[18px] shrink-0" strokeWidth={1.5} />
                    <span>تسجيل الخروج</span>
                </button>
            </div>
        </aside>
    )
}


