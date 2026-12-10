import React from 'react'
import { Package, Truck, CheckCircle2, XCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'

const numberFormatter = new Intl.NumberFormat('en-US')

const DashboardStats = ({ statsData, isLoading }) => {
    const stats = [
        {
            label: 'إجمالي الشحنات',
            value: statsData?.total ?? 0,
            meta: 'كل الطلبات المسجّلة',
            icon: Package,
            dotClass: 'bg-zinc-400 dark:bg-zinc-500',
            highlight: false
        },
        {
            label: 'قيد التنفيذ',
            value: statsData?.in_progress ?? 0,
            meta: 'شحنات نشطة حالياً',
            icon: Truck,
            dotClass: 'bg-brand-primary',
            highlight: true
        },
        {
            label: 'تم التسليم',
            value: statsData?.completed ?? 0,
            meta: 'شحنات مكتملة',
            icon: CheckCircle2,
            dotClass: 'bg-emerald-600 dark:bg-emerald-500',
            highlight: false
        },
        {
            label: 'الشحنات الملغاة',
            value: statsData?.canceled ?? 0,
            meta: 'طلبات تم إلغاؤها',
            icon: XCircle,
            dotClass: 'bg-red-600 dark:bg-red-500',
            highlight: false
        }
    ]

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map((stat, i) => (
                <motion.div
                    key={stat.label}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: 0.32,
                        delay: i * 0.05,
                        ease: [0.22, 1, 0.36, 1]
                    }}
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
                        {isLoading ? (
                            <div className="h-8 w-16 rounded-md bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
                        ) : (
                            <p
                                className={cn(
                                    'text-[28px] sm:text-[32px] leading-none font-semibold tabular-nums',
                                    stat.highlight
                                        ? 'text-brand-primary'
                                        : 'text-zinc-900 dark:text-zinc-100'
                                )}
                            >
                                {numberFormatter.format(Number(stat.value) || 0)}
                            </p>
                        )}
                        <span className="text-xs font-normal text-zinc-500 dark:text-zinc-500">
                            {stat.meta}
                        </span>
                    </div>
                </motion.div>
            ))}
        </div>
    )
}

export default DashboardStats


