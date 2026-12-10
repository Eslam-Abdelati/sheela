import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import {
    AlertTriangle,
    MessageSquare,
    CheckCircle2,
    HelpCircle,
    UploadCloud,
    Camera,
    Trash2,
    ChevronLeft
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { cn } from '@/utils/cn'
import { Loading } from '@/components/ui/Loading'

const RECENT_REPORTS = [
    { id: '123', status: 'قيد المراجعة', date: '2024-03-10' },
    { id: '122', status: 'تم الحل', date: '2024-03-05' }
]

export const ReportIssuePage = () => {
    const [submitting, setSubmitting] = useState(false)
    const [submitted, setSubmitted] = useState(false)
    const [formData, setFormData] = useState({
        type: '',
        description: '',
        shipmentId: '',
        image: null
    })
    const [imagePreview, setImagePreview] = useState(null)
    const [errors, setErrors] = useState({})

    const handleImageChange = (e) => {
        const file = e.target.files?.[0]
        if (!file) return

        if (file.size > 5 * 1024 * 1024) {
            toast.error('يجب أن يكون حجم الصورة أقل من 5 ميجابايت')
            return
        }
        setFormData((prev) => ({ ...prev, image: file }))
        const reader = new FileReader()
        reader.onloadend = () => {
            setImagePreview(reader.result)
        }
        reader.readAsDataURL(file)
    }

    const removeImage = () => {
        setFormData((prev) => ({ ...prev, image: null }))
        setImagePreview(null)
    }

    const validate = () => {
        const newErrors = {}
        if (!formData.type) {
            newErrors.type = 'يرجى اختيار نوع المشكلة'
        }
        if (!formData.description || formData.description.trim().length < 10) {
            newErrors.description = 'يرجى كتابة وصف لا يقل عن 10 أحرف'
        }
        if (formData.type === 'مشكلة في شحنة' && !formData.shipmentId.trim()) {
            newErrors.shipmentId = 'رقم الشحنة مطلوب عند اختيار مشكلة في شحنة'
        }
        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!validate()) return

        setSubmitting(true)
        try {
            await new Promise((r) => setTimeout(r, 1500))
            setSubmitted(true)
            toast.success('تم إرسال البلاغ')
        } catch {
            toast.error('تعذّر إرسال البلاغ، حاول مرة أخرى')
        } finally {
            setSubmitting(false)
        }
    }

    if (submitted) {
        return (
            <div
                className="max-w-lg mx-auto my-10 bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-6 sm:p-8 text-center shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none font-cairo space-y-5"
                dir="rtl"
            >
                <div className="h-12 w-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
                </div>
                <div className="space-y-2">
                    <h2 className="text-xl !font-semibold text-zinc-900 dark:text-zinc-100">
                        تم استلام البلاغ
                    </h2>
                    <p className="text-sm font-normal text-zinc-600 dark:text-zinc-400 leading-[1.7]">
                        سيراجع فريق الدعم الفني المشكلة خلال أقل من 12 ساعة، وسنتواصل معك عبر الإشعارات أو الهاتف عند الحاجة لمزيد من التفاصيل.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
                    <button
                        type="button"
                        onClick={() => window.history.back()}
                        className="w-full sm:w-auto inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-white text-sm font-medium transition-colors duration-150 cursor-pointer"
                    >
                        العودة للوحة التحكم
                    </button>
                    <Link
                        to="../reports-history"
                        className="w-full sm:w-auto inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200/70 dark:hover:bg-zinc-700 text-sm font-medium transition-colors duration-150"
                    >
                        عرض سجل البلاغات
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-10 font-cairo" dir="rtl">
            {/* Header Anchor — Solid Charcoal */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                        <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white">
                            الدعم الفني والبلاغات
                        </h1>
                        <p className="text-sm font-normal text-zinc-400 leading-[1.6]">
                            أرسل بلاغاً حول أي شحنة أو عملية دفع، وسيتابعه فريق الدعم معك خطوة بخطوة
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-[10px] bg-white/[0.06] border border-white/10 text-xs text-zinc-300">
                            <HelpCircle className="h-4 w-4 text-brand-primary shrink-0" strokeWidth={1.5} />
                            <span>متاح طوال الأسبوع للحالات الطارئة</span>
                        </div>
                        <Link
                            to="../reports-history"
                            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-[10px] bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium text-white transition-colors duration-150"
                        >
                            <span>سجل البلاغات</span>
                            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                        </Link>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
                {/* Report Form (3 Columns) */}
                <section className="lg:col-span-3 bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                    <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2.5">
                        <span className="h-7 w-7 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                            <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
                        </span>
                        <h2 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                            تقديم بلاغ جديد
                        </h2>
                    </div>

                    <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
                        {/* Issue Type */}
                        <div className="space-y-1.5">
                            <label
                                htmlFor="issue_type"
                                className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block"
                            >
                                نوع المشكلة
                            </label>
                            <select
                                id="issue_type"
                                value={formData.type}
                                required
                                onChange={(e) => {
                                    setFormData((prev) => ({ ...prev, type: e.target.value }))
                                    if (errors.type) setErrors((prev) => ({ ...prev, type: null }))
                                }}
                                className={cn(
                                    'w-full h-11 bg-zinc-50 dark:bg-zinc-800/60 border rounded-[10px] px-3.5 text-sm font-normal text-zinc-900 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150 cursor-pointer',
                                    errors.type
                                        ? 'border-red-500 bg-red-50/40 dark:bg-red-950/20'
                                        : 'border-zinc-200/90 dark:border-zinc-700/80'
                                )}
                            >
                                <option value="" disabled>
                                    اختر نوع المشكلة
                                </option>
                                <option value="مشكلة في شحنة">مشكلة في شحنة</option>
                                <option value="مشكلة في الدفع">مشكلة في الدفع</option>
                                <option value="مشكلة مع سائق">مشكلة مع سائق</option>
                                <option value="أخرى">أخرى</option>
                            </select>
                            {errors.type && (
                                <p className="text-xs font-normal text-red-600 dark:text-red-400">
                                    {errors.type}
                                </p>
                            )}
                        </div>

                        {/* Conditional Shipment ID */}
                        {formData.type === 'مشكلة في شحنة' && (
                            <div className="space-y-1.5">
                                <label
                                    htmlFor="shipment_id"
                                    className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block"
                                >
                                    رقم الشحنة
                                </label>
                                <input
                                    id="shipment_id"
                                    type="text"
                                    value={formData.shipmentId}
                                    required
                                    onChange={(e) => {
                                        setFormData((prev) => ({ ...prev, shipmentId: e.target.value }))
                                        if (errors.shipmentId) setErrors((prev) => ({ ...prev, shipmentId: null }))
                                    }}
                                    placeholder="مثال: SH-8291"
                                    className={cn(
                                        'w-full h-11 bg-zinc-50 dark:bg-zinc-800/60 border rounded-[10px] px-3.5 text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150',
                                        errors.shipmentId
                                            ? 'border-red-500 bg-red-50/40 dark:bg-red-950/20'
                                            : 'border-zinc-200/90 dark:border-zinc-700/80'
                                    )}
                                />
                                {errors.shipmentId && (
                                    <p className="text-xs font-normal text-red-600 dark:text-red-400">
                                        {errors.shipmentId}
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Description */}
                        <div className="space-y-1.5">
                            <label
                                htmlFor="issue_description"
                                className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block"
                            >
                                وصف المشكلة
                            </label>
                            <textarea
                                id="issue_description"
                                rows={5}
                                value={formData.description}
                                required
                                onChange={(e) => {
                                    setFormData((prev) => ({ ...prev, description: e.target.value }))
                                    if (errors.description) setErrors((prev) => ({ ...prev, description: null }))
                                }}
                                placeholder="اذكر تفاصيل المشكلة وتوقيت حدوثها"
                                className={cn(
                                    'w-full bg-zinc-50 dark:bg-zinc-800/60 border rounded-xl p-3.5 text-sm font-normal text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150 resize-none leading-[1.6]',
                                    errors.description
                                        ? 'border-red-500 bg-red-50/40 dark:bg-red-950/20'
                                        : 'border-zinc-200/90 dark:border-zinc-700/80'
                                )}
                            />
                            {errors.description && (
                                <p className="text-xs font-normal text-red-600 dark:text-red-400">
                                    {errors.description}
                                </p>
                            )}
                        </div>

                        {/* Image Upload */}
                        <div className="space-y-1.5">
                            <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                إرفاق صورة (اختياري)
                            </label>
                            <input
                                id="report_image"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageChange}
                            />

                            {!imagePreview ? (
                                <button
                                    type="button"
                                    onClick={() => document.getElementById('report_image')?.click()}
                                    className="w-full border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-brand-primary/60 bg-zinc-50/70 dark:bg-zinc-800/40 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 rounded-xl p-6 transition-colors duration-150 cursor-pointer flex flex-col items-center justify-center gap-2 text-center"
                                >
                                    <div className="h-10 w-10 rounded-[10px] bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-zinc-500 dark:text-zinc-400">
                                        <UploadCloud className="h-5 w-5" strokeWidth={1.5} />
                                    </div>
                                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
                                        اختر صورة للمشكلة
                                    </p>
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                        PNG أو JPG بحد أقصى 5 ميجابايت
                                    </p>
                                </button>
                            ) : (
                                <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-3 rounded-xl border border-zinc-200/90 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-800/40">
                                    <div className="w-28 h-28 aspect-square rounded-lg overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0 bg-zinc-100 dark:bg-zinc-900">
                                        <img
                                            src={imagePreview}
                                            alt="معاينة المرفق"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => document.getElementById('report_image')?.click()}
                                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-[13px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
                                        >
                                            <Camera className="h-4 w-4" strokeWidth={1.5} />
                                            <span>تغيير الصورة</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={removeImage}
                                            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200/70 dark:border-red-900/50 text-[13px] font-medium text-red-600 dark:text-red-400 hover:bg-red-100/70 dark:hover:bg-red-950/60 transition-colors duration-150 cursor-pointer"
                                        >
                                            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                                            <span>حذف</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full h-11 bg-brand-primary hover:bg-[#e54900] disabled:opacity-60 text-white rounded-[10px] text-sm font-medium flex items-center justify-center transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                        >
                            {submitting ? <Loading minimal={true} className="text-white" /> : 'إرسال البلاغ'}
                        </button>
                    </form>
                </section>

                {/* Side Column (2 Columns): History & Guidelines */}
                <aside className="lg:col-span-2 space-y-6">
                    {/* Recent Reports */}
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between">
                            <h3 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                بلاغاتي السابقة
                            </h3>
                            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 tabular-nums">
                                {RECENT_REPORTS.length}
                            </span>
                        </div>

                        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                            {RECENT_REPORTS.map((report) => {
                                const isResolved = report.status === 'تم الحل'
                                return (
                                    <div
                                        key={report.id}
                                        className="px-5 py-4 hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40 transition-colors duration-150 space-y-1.5"
                                    >
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                                                بلاغ <bdi dir="ltr">#{report.id}</bdi>
                                            </span>
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium border',
                                                    isResolved
                                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900/50'
                                                        : 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/50'
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'h-1.5 w-1.5 rounded-full',
                                                        isResolved ? 'bg-emerald-600' : 'bg-amber-500'
                                                    )}
                                                />
                                                <span>{report.status}</span>
                                            </span>
                                        </div>
                                        <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                            تاريخ التقديم: <bdi dir="ltr">{report.date}</bdi>
                                        </p>
                                    </div>
                                )
                            })}
                        </div>

                        <div className="px-5 py-3 bg-zinc-50 dark:bg-zinc-800/40 border-t border-zinc-100 dark:border-zinc-800 text-center">
                            <Link
                                to="../reports-history"
                                className="inline-flex items-center gap-1 text-[13px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-brand-primary transition-colors duration-150"
                            >
                                <span>عرض جميع البلاغات</span>
                                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                            </Link>
                        </div>
                    </div>

                    {/* Support Scope Info Card */}
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                        <div className="px-5 py-3.5 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center gap-2.5">
                            <span className="h-7 w-7 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-brand-primary shrink-0">
                                <AlertTriangle className="h-4 w-4" strokeWidth={1.5} />
                            </span>
                            <h3 className="text-sm sm:text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                كيف نراجع بلاغك
                            </h3>
                        </div>

                        <div className="p-5 space-y-4">
                            <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 leading-[1.7]">
                                يراجع فريق شحنتي كل بلاغ للتحقق من تفاصيل الشحنة والمدفوعات وحفظ حقوق العميل والكابتن.
                            </p>
                            <ul className="space-y-2.5">
                                {[
                                    'مراجعة النزاعات المالية وتأكيد التحويلات',
                                    'متابعة تأخر الاستلام أو التسليم',
                                    'توثيق الملاحظات واتخاذ الإجراء المناسب'
                                ].map((item) => (
                                    <li
                                        key={item}
                                        className="flex items-center gap-2.5 text-[13px] font-normal text-zinc-700 dark:text-zinc-300"
                                    >
                                        <span className="h-1.5 w-1.5 bg-brand-primary rounded-full shrink-0" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    )
}
