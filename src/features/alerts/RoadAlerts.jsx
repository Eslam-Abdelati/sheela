import { useState, useEffect } from 'react'
import {
    AlertTriangle,
    MapPin,
    ShieldAlert,
    Eye,
    Plus,
    Navigation,
    Clock,
    ThumbsUp,
    Wind,
    X,
    CheckCircle2
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { roadAlertService } from '@/services/roadAlertService'
import { toast } from 'react-hot-toast'
import { z } from 'zod'
import { useAuthStore } from '@/store/useAuthStore'
import { Loading } from '@/components/ui/Loading'
import { format } from 'date-fns'
import { ar } from 'date-fns/locale'

const numberFormatter = new Intl.NumberFormat('en-US')

const roadAlertSchema = z.object({
    type: z
        .string({
            required_error: 'يرجى اختيار نوع التنبيه'
        })
        .min(1, 'يرجى اختيار نوع التنبيه'),
    locationText: z
        .string()
        .min(10, 'وصف الموقع يجب ألا يقل عن 10 أحرف ليكون واضحاً للكباتن')
        .max(200, 'وصف الموقع طويل جداً')
})

const ALERT_TYPES = [
    {
        id: 'accident',
        name: 'حادث',
        icon: AlertTriangle,
        boxClass:
            'bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border-red-200/70 dark:border-red-900/50'
    },
    {
        id: 'road_work',
        name: 'أعمال طريق',
        icon: Navigation,
        boxClass:
            'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-700'
    },
    {
        id: 'heavy_traffic',
        name: 'ازدحام شديد',
        icon: Clock,
        boxClass:
            'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200/70 dark:border-amber-900/50'
    },
    {
        id: 'sand_dunes',
        name: 'كثبان رملية',
        icon: Wind,
        boxClass:
            'bg-orange-50 dark:bg-brand-primary/15 text-brand-primary border-brand-primary/25'
    }
]

export const RoadAlerts = () => {
    const [showReportModal, setShowReportModal] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [selectedType, setSelectedType] = useState('')
    const [locationText, setLocationText] = useState('')
    const [activeAlerts, setActiveAlerts] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [formErrors, setFormErrors] = useState({})
    const { user } = useAuthStore()

    const fetchActiveAlerts = async () => {
        setIsLoading(true)
        try {
            const response = await roadAlertService.getActiveAlerts()
            const alertsList = response.data || response
            setActiveAlerts(Array.isArray(alertsList) ? alertsList : [])
        } catch (error) {
            console.error('Failed to fetch road alerts:', error)
        } finally {
            setIsLoading(false)
        }
    }

    useEffect(() => {
        fetchActiveAlerts()
    }, [])

    const handleSubmitAlert = async (e) => {
        if (e) e.preventDefault()
        setFormErrors({})

        const result = roadAlertSchema.safeParse({
            type: selectedType,
            locationText: locationText.trim()
        })

        if (!result.success) {
            const errors = {}
            result.error.issues.forEach((err) => {
                errors[err.path[0]] = err.message
            })
            setFormErrors(errors)
            toast.error('يرجى التأكد من البيانات المدخلة')
            return
        }

        setIsSubmitting(true)
        try {
            await roadAlertService.createRoadAlert(result.data)
            toast.success('تم إرسال التنبيه')
            setShowReportModal(false)
            setSelectedType('')
            setLocationText('')
            setFormErrors({})
            fetchActiveAlerts()
        } catch (error) {
            toast.error(error.message || 'تعذّر إرسال التنبيه')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleConfirmAlert = async (alertId) => {
        if (!alertId) return
        try {
            await roadAlertService.confirmRoadAlert(alertId)
            toast.success('تم تأكيد التنبيه')
            fetchActiveAlerts()
        } catch (error) {
            toast.error(error.message || 'تعذّر تأكيد التنبيه')
        }
    }

    const formatAlertTime = (alert) => {
        const raw =
            alert.created_at ||
            alert.createdAt ||
            alert.createDateTime ||
            alert.create_date_time ||
            alert.reported_at ||
            alert.reportedAt ||
            alert.timestamp ||
            alert.updated_at ||
            alert.updatedAt ||
            alert.date

        if (!raw) return alert.time || ''

        let dateObj
        if (typeof raw === 'number') {
            dateObj = new Date(raw < 1e12 ? raw * 1000 : raw)
        } else if (typeof raw === 'string') {
            const trimmed = raw.trim()
            const normalized =
                trimmed.includes(' ') && !trimmed.includes('T')
                    ? trimmed.replace(' ', 'T')
                    : trimmed
            dateObj = new Date(normalized)
            if (isNaN(dateObj.getTime())) {
                dateObj = new Date(trimmed)
            }
        } else {
            dateObj = new Date(raw)
        }

        if (isNaN(dateObj.getTime())) return alert.time || ''
        return format(dateObj, 'dd MMM yyyy · hh:mm a', { locale: ar })
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-10 font-cairo" dir="rtl">
            {/* Header Anchor — Solid Charcoal */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white">
                                تنبيهات الطريق
                            </h1>
                            {!isLoading && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-xs font-medium text-zinc-200 tabular-nums">
                                    {numberFormatter.format(activeAlerts.length)} تنبيه نشط
                                </span>
                            )}
                        </div>
                        <p className="text-sm font-normal text-zinc-400">
                            تابع حالة الطرق وأبلغ الكباتن عن الحوادث والأعمال والازدحام
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowReportModal(true)}
                        className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium transition-colors duration-150 active:scale-[0.98] cursor-pointer shrink-0 w-full sm:w-auto"
                    >
                        <Plus className="h-4 w-4" strokeWidth={1.75} />
                        <span>إبلاغ عن تنبيه</span>
                    </button>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                {/* Main Column (2/3): Alerts List Tray */}
                <section className="lg:col-span-2 bg-zinc-100/75 dark:bg-zinc-900/50 border border-zinc-200/70 dark:border-zinc-800/80 rounded-2xl p-4 sm:p-5">
                    {isLoading ? (
                        <Loading section={true} text="جاري تحميل تنبيهات الطريق" />
                    ) : activeAlerts.length > 0 ? (
                        <div className="flex flex-col gap-3.5">
                            {activeAlerts.map((alert, idx) => {
                                const typeInfo =
                                    ALERT_TYPES.find((t) => t.id === alert.type) || {
                                        name: alert.type || 'تنبيه',
                                        icon: AlertTriangle,
                                        boxClass:
                                            'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200/80 dark:border-zinc-700'
                                    }

                                const isMyAlert =
                                    alert.reporterId === user?.id ||
                                    (typeof alert.reporter === 'object' && alert.reporter?.id === user?.id) ||
                                    alert.userId === user?.id

                                const reporterName =
                                    typeof alert.reporter === 'object'
                                        ? alert.reporter?.full_name || 'منصة شحنتي'
                                        : alert.reporter || 'منصة شحنتي'

                                const reliability = numberFormatter.format(
                                    Number(alert.reliabilityScore || alert.reliability || 100)
                                )

                                return (
                                    <article
                                        key={alert.id || idx}
                                        className="bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors duration-150 space-y-4"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div className="flex items-start gap-3.5 min-w-0">
                                                <div
                                                    className={cn(
                                                        'h-10 w-10 rounded-[10px] border flex items-center justify-center shrink-0',
                                                        typeInfo.boxClass
                                                    )}
                                                >
                                                    <typeInfo.icon className="h-5 w-5" strokeWidth={1.5} />
                                                </div>
                                                <div className="min-w-0 space-y-1">
                                                    <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                                        {typeInfo.name}
                                                    </h2>
                                                    <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 flex items-start gap-1.5 leading-[1.6]">
                                                        <MapPin
                                                            className="h-4 w-4 text-zinc-400 shrink-0 mt-0.5"
                                                            strokeWidth={1.5}
                                                        />
                                                        <span>{alert.locationText || alert.location}</span>
                                                    </p>
                                                </div>
                                            </div>

                                            {formatAlertTime(alert) && (
                                                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums shrink-0">
                                                    {formatAlertTime(alert)}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
                                            <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/70 dark:border-zinc-700/60 text-zinc-600 dark:text-zinc-300 font-medium">
                                                    <ThumbsUp className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.5} />
                                                    <span>موثوقية {reliability}%</span>
                                                </span>
                                                <span className="text-zinc-500 dark:text-zinc-400">
                                                    بواسطة:{' '}
                                                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                                                        {reporterName}
                                                    </span>
                                                </span>
                                            </div>

                                            {!isMyAlert && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleConfirmAlert(alert.id)}
                                                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 hover:border-brand-primary/40 hover:text-brand-primary text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors duration-150 cursor-pointer tabular-nums"
                                                >
                                                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                                                    <span>
                                                        تأكيد
                                                        {alert.confirmationsCount > 0
                                                            ? ` (${numberFormatter.format(alert.confirmationsCount)})`
                                                            : ''}
                                                    </span>
                                                </button>
                                            )}
                                        </div>
                                    </article>
                                )
                            })}
                        </div>
                    ) : (
                        <div className="py-14 px-6 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300/80 dark:border-zinc-700 space-y-2.5">
                            <div className="h-11 w-11 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-400 mx-auto">
                                <ShieldAlert className="h-5 w-5" strokeWidth={1.5} />
                            </div>
                            <h2 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                لا توجد تنبيهات نشطة حالياً
                            </h2>
                            <p className="text-[13px] font-normal text-zinc-500 dark:text-zinc-400 max-w-xs mx-auto leading-[1.6]">
                                عند رصد أي عائق على الطريق يمكنك الإبلاغ عنه لمساعدة الكباتن الآخرين
                            </p>
                        </div>
                    )}
                </section>

                {/* Side Column (1/3): Coverage Map & Info */}
                <aside className="space-y-5">
                    <div className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 text-white space-y-5 shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                        <div className="space-y-1">
                            <h2 className="text-base !font-semibold text-white">نطاق المتابعة</h2>
                            <p className="text-xs font-normal text-zinc-400">
                                عرض التنبيهات النشطة ضمن نطاق 50 كم
                            </p>
                        </div>

                        <div className="h-44 rounded-xl bg-white/[0.04] border border-white/10 flex flex-col items-center justify-center gap-2.5 text-center p-4">
                            <div className="h-11 w-11 rounded-xl bg-brand-primary/15 border border-brand-primary/30 text-brand-primary flex items-center justify-center">
                                <MapPin className="h-5 w-5" strokeWidth={1.5} />
                            </div>
                            <p className="text-xs font-normal text-zinc-400">
                                الخريطة التفاعلية للتنبيهات قيد التطوير
                            </p>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none flex items-start gap-3">
                        <div className="h-9 w-9 rounded-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                            <Eye className="h-4 w-4" strokeWidth={1.5} />
                        </div>
                        <p className="text-[13px] text-zinc-600 dark:text-zinc-400 leading-[1.7] font-normal">
                            تساعد التنبيهات الدقيقة الكباتن الآخرين على تجنّب التأخير واختيار المسار الأكثر أماناً للشحنات.
                        </p>
                    </div>
                </aside>
            </div>

            {/* Create Alert Modal */}
            {showReportModal && (
                <div
                    className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-zinc-950/50 font-cairo"
                    onClick={() => !isSubmitting && setShowReportModal(false)}
                >
                    <div
                        className="w-full sm:max-w-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-t-2xl sm:rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.14)] overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
                            <div>
                                <h3 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                    إبلاغ عن تنبيه طريق
                                </h3>
                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 mt-0.5">
                                    اختر نوع التنبيه وحدد الموقع بوضوح
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => setShowReportModal(false)}
                                aria-label="إغلاق"
                                className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60 transition-colors duration-150 cursor-pointer"
                            >
                                <X className="h-4 w-4" strokeWidth={1.5} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmitAlert} className="p-5 sm:p-6 space-y-5">
                            {/* Alert Type Grid */}
                            <div className="space-y-2">
                                <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                    نوع التنبيه
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    {ALERT_TYPES.map((type) => {
                                        const isSelected = selectedType === type.id
                                        return (
                                            <button
                                                key={type.id}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedType(type.id)
                                                    if (formErrors.type) setFormErrors((prev) => ({ ...prev, type: null }))
                                                }}
                                                className={cn(
                                                    'p-4 rounded-xl flex flex-col items-center gap-2 border transition-colors duration-150 cursor-pointer',
                                                    isSelected
                                                        ? 'border-brand-primary bg-orange-50/70 dark:bg-brand-primary/15 text-zinc-900 dark:text-white'
                                                        : 'border-zinc-200/90 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'h-9 w-9 rounded-lg border flex items-center justify-center',
                                                        type.boxClass
                                                    )}
                                                >
                                                    <type.icon className="h-4 w-4" strokeWidth={1.5} />
                                                </span>
                                                <span className="text-[13px] font-medium">{type.name}</span>
                                            </button>
                                        )
                                    })}
                                </div>
                                {formErrors.type && (
                                    <p className="text-xs font-normal text-red-600 dark:text-red-400">
                                        {formErrors.type}
                                    </p>
                                )}
                            </div>

                            {/* Location Input */}
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="alert_location"
                                    className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block"
                                >
                                    وصف الموقع
                                </label>
                                <input
                                    id="alert_location"
                                    type="text"
                                    value={locationText}
                                    onChange={(e) => {
                                        setLocationText(e.target.value)
                                        if (formErrors.locationText) {
                                            setFormErrors((prev) => ({ ...prev, locationText: null }))
                                        }
                                    }}
                                    placeholder="مثال: طريق القاهرة الإسكندرية الصحراوي - كم 45"
                                    className={cn(
                                        'w-full h-11 bg-zinc-50 dark:bg-zinc-800/60 border rounded-[10px] px-3.5 text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-zinc-900 transition-colors duration-150',
                                        formErrors.locationText
                                            ? 'border-red-500'
                                            : 'border-zinc-200/90 dark:border-zinc-700 focus:border-zinc-400'
                                    )}
                                />
                                {formErrors.locationText && (
                                    <p className="text-xs font-normal text-red-600 dark:text-red-400">
                                        {formErrors.locationText}
                                    </p>
                                )}
                            </div>

                            <div className="flex gap-2.5 pt-1">
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-1 h-11 rounded-[10px] bg-brand-primary hover:bg-[#e54900] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center transition-colors duration-150 cursor-pointer"
                                >
                                    {isSubmitting ? <Loading minimal={true} className="text-white" /> : 'إرسال التنبيه'}
                                </button>
                                <button
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={() => setShowReportModal(false)}
                                    className="h-11 px-4 rounded-[10px] text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
                                >
                                    إلغاء
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}
