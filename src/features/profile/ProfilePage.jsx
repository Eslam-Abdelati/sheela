import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
    User,
    Mail,
    Phone,
    MapPin,
    Shield,
    Camera,
    CheckCircle2,
    Wallet,
    Truck,
    Calendar,
    ShieldCheck,
    Box,
    Lock,
    CreditCard,
    MapPinned,
    Hash,
    Info,
    ChevronLeft,
    Award,
    Smartphone,
    Eye,
    X
} from 'lucide-react'
import { getVehicleTypeLabel } from '@/utils/shipmentUtils'
import { useAuthStore } from '@/store/useAuthStore'
import { cn } from '@/utils/cn'
import { authService } from '@/services/authService'
import { toast } from 'react-hot-toast'
import { API_BASE_URL } from '@/api/axiosClient'
import { Loading } from '@/components/ui/Loading'

const numberFormatter = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
})

export const ProfilePage = () => {
    const { user, role, updateUser } = useAuthStore()
    const [activeSection, setActiveSection] = useState('profile')

    const [isEditing, setIsEditing] = useState(false)
    const [isUpdating, setIsUpdating] = useState(false)
    const [isUploadingImage, setIsUploadingImage] = useState(false)
    const [isImageModalOpen, setIsImageModalOpen] = useState(false)
    const [formData, setFormData] = useState({
        full_name: '',
        phone_number: '',
        address: '',
        birth_date: ''
    })

    const avatarUrl =
        user?.driverDetails?.profile_picture || user?.profile_picture || user?.avatar

    const handleEditClick = () => {
        setIsEditing(true)
        setFormData({
            full_name: user?.full_name || '',
            phone_number: user?.phone_number || '',
            address: user?.address || '',
            birth_date: user?.birth_date ? user.birth_date.split('T')[0] : ''
        })
    }

    const handleCancelEdit = () => {
        setIsEditing(false)
    }

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    }

    const handleSaveProfile = async () => {
        try {
            setIsUpdating(true)
            const res = await authService.updateProfile({ ...formData })
            toast.success('تم تحديث البيانات')
            setIsEditing(false)

            if (res.user || res.data) {
                updateUser(res.user || res.data)
            }

            setTimeout(() => {
                window.location.reload()
            }, 1000)
        } catch (error) {
            toast.error(error.message || 'تعذّر تحديث البيانات')
        } finally {
            setIsUpdating(false)
        }
    }

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return

        setIsUploadingImage(true)
        const formDataToSend = new FormData()
        formDataToSend.append('key', 'profile_picture')
        formDataToSend.append('prefix', role === 'driver' ? 'driver' : 'client')
        formDataToSend.append('file', file)

        try {
            const res = await authService.uploadImage(formDataToSend)

            let extractedUrl = res?.data?.url || res?.url || res
            if (typeof extractedUrl === 'object') {
                extractedUrl = extractedUrl.url || extractedUrl.file
            }

            if (!extractedUrl && res) {
                const search = (obj) => {
                    if (typeof obj === 'string' && (obj.startsWith('http') || obj.includes('.'))) return obj
                    if (typeof obj !== 'object' || obj === null) return null
                    for (const v of Object.values(obj)) {
                        const r = search(v)
                        if (r) return r
                    }
                    return null
                }
                extractedUrl = search(res)
            }

            if (extractedUrl && typeof extractedUrl === 'string') {
                if (!extractedUrl.startsWith('http')) {
                    extractedUrl = extractedUrl.startsWith('/')
                        ? API_BASE_URL + extractedUrl
                        : API_BASE_URL + '/' + extractedUrl
                }

                const updateRes = await authService.updateProfile({ profile_picture: extractedUrl })
                toast.success('تم تحديث الصورة الشخصية')

                if (updateRes.user || updateRes.data) {
                    updateUser(updateRes.user || updateRes.data)
                }

                setTimeout(() => window.location.reload(), 1000)
            } else {
                toast.error('تعذّر قراءة رابط الصورة')
            }
        } catch (error) {
            toast.error(error.message || 'تعذّر رفع الصورة')
        } finally {
            setIsUploadingImage(false)
        }
    }

    const menuItems = [
        { id: 'profile', label: 'المعلومات الشخصية', icon: User },
        ...(role === 'driver' ? [{ id: 'vehicle', label: 'بيانات المركبة', icon: Truck }] : []),
        { id: 'wallet', label: 'المحفظة والرصيد', icon: Wallet },
        { id: 'security', label: 'كلمة المرور والأمان', icon: Shield }
    ]

    const profileFields = [
        { label: 'الاسم بالكامل', value: user?.full_name, icon: User },
        { label: 'البريد الإلكتروني', value: user?.email, icon: Mail, ltr: true },
        { label: 'رقم الهاتف', value: user?.phone_number, icon: Phone, ltr: true },
        { label: 'المحافظة', value: user?.governorate?.name_ar || 'غير محدد', icon: MapPinned },
        { label: 'المدينة', value: user?.city?.name_ar || 'غير محدد', icon: MapPinned },
        { label: 'العنوان', value: user?.address || 'غير محدد', icon: MapPin },
        { label: 'تاريخ الميلاد', value: user?.birth_date?.split('T')[0], icon: Calendar, ltr: true },
        ...(role === 'driver'
            ? [{ label: 'الرقم القومي', value: user?.driverDetails?.national_id, icon: CreditCard, ltr: true }]
            : [])
    ]

    const vehicleDetails = user?.vehicleDetails?.[0]
    const walletBalance = numberFormatter.format(Number(user?.wallet?.balance) || 0)

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-10 font-cairo" dir="rtl">
            {/* Hidden Profile Image Input */}
            <input
                type="file"
                id="profile-upload-input"
                className="hidden"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={isUploadingImage}
            />

            {/* Header Anchor — Solid Charcoal */}
            <header className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white shadow-[0_2px_10px_rgba(0,0,0,0.08)]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div className="flex items-center gap-4">
                        <div className="relative shrink-0 group">
                            <button
                                type="button"
                                onClick={() => {
                                    if (avatarUrl) setIsImageModalOpen(true)
                                }}
                                aria-label="عرض الصورة الشخصية"
                                className={cn(
                                    'h-16 w-16 sm:h-20 sm:w-20 rounded-xl bg-zinc-800 border border-white/15 overflow-hidden flex items-center justify-center text-zinc-300 relative',
                                    avatarUrl && 'cursor-pointer'
                                )}
                            >
                                {avatarUrl ? (
                                    <img
                                        src={avatarUrl}
                                        alt={user?.full_name || 'المستخدم'}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <User className="h-7 w-7 text-zinc-400" strokeWidth={1.5} />
                                )}

                                {avatarUrl && !isUploadingImage && (
                                    <span className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                                        <Eye className="h-5 w-5 text-white" strokeWidth={1.5} />
                                    </span>
                                )}

                                {isUploadingImage && (
                                    <span className="absolute inset-0 bg-zinc-950/75 flex items-center justify-center">
                                        <Loading minimal={true} className="text-white" />
                                    </span>
                                )}
                            </button>
                        </div>

                        <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h1 className="text-xl sm:text-2xl leading-[1.35] !font-semibold text-white truncate">
                                    {user?.full_name || 'المستخدم'}
                                </h1>
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-white/10 border border-white/15 text-xs font-medium text-zinc-200">
                                    {role === 'driver' ? 'كابتن شحنتي' : 'حساب عميل'}
                                </span>
                            </div>
                            {user?.email && (
                                <p className="text-xs sm:text-sm font-normal text-zinc-400 truncate">
                                    <bdi dir="ltr">{user.email}</bdi>
                                </p>
                            )}
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled={isUploadingImage}
                        onClick={() => document.getElementById('profile-upload-input')?.click()}
                        className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[10px] bg-white/10 hover:bg-white/15 disabled:opacity-60 border border-white/15 text-sm font-medium text-white transition-colors duration-150 cursor-pointer shrink-0 w-full sm:w-auto"
                    >
                        <Camera className="h-4 w-4" strokeWidth={1.5} />
                        <span>{isUploadingImage ? 'جاري الرفع' : 'تغيير الصورة'}</span>
                    </button>
                </div>
            </header>

            {/* Workspace Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
                {/* Side Tabs */}
                <nav className="lg:col-span-1 bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl p-2 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none flex lg:flex-col gap-1 overflow-x-auto">
                    {menuItems.map((item) => {
                        const isActive = activeSection === item.id
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => setActiveSection(item.id)}
                                className={cn(
                                    'flex items-center gap-2.5 h-10 px-3.5 rounded-[10px] text-[13px] font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer shrink-0 lg:w-full text-start',
                                    isActive
                                        ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                                        : 'text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-white'
                                )}
                            >
                                <item.icon
                                    className={cn(
                                        'h-4 w-4 shrink-0',
                                        isActive
                                            ? 'text-brand-primary dark:text-brand-primary'
                                            : 'text-zinc-400 dark:text-zinc-500'
                                    )}
                                    strokeWidth={1.5}
                                />
                                <span>{item.label}</span>
                            </button>
                        )
                    })}
                </nav>

                {/* Active Section Content */}
                <section className="lg:col-span-3 bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-800 rounded-2xl shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
                    {/* 1. Personal Info */}
                    {activeSection === 'profile' && (
                        <div>
                            <div className="px-5 py-4 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                        المعلومات الشخصية
                                    </h2>
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 mt-0.5">
                                        بيانات حسابك الأساسية ومعلومات التواصل
                                    </p>
                                </div>

                                {!isEditing ? (
                                    <button
                                        type="button"
                                        onClick={handleEditClick}
                                        className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-300/80 dark:border-zinc-700 text-[13px] font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer"
                                    >
                                        تعديل البيانات
                                    </button>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={handleCancelEdit}
                                            className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg text-[13px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60 transition-colors duration-150 cursor-pointer"
                                        >
                                            إلغاء
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleSaveProfile}
                                            disabled={isUpdating}
                                            className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-brand-primary hover:bg-[#e54900] disabled:opacity-60 text-white text-[13px] font-medium transition-colors duration-150 cursor-pointer"
                                        >
                                            {isUpdating ? (
                                                <Loading minimal={true} className="text-white" text="جاري الحفظ" />
                                            ) : (
                                                'حفظ التغييرات'
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="p-5 sm:p-6 space-y-6">
                                {!isEditing ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        {profileFields.map((field) => (
                                            <div
                                                key={field.label}
                                                className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-4 py-3 space-y-1"
                                            >
                                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                                                    <field.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                                                    <span>{field.label}</span>
                                                </p>
                                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums truncate">
                                                    {field.value ? (
                                                        field.ltr ? (
                                                            <bdi dir="ltr">{field.value}</bdi>
                                                        ) : (
                                                            field.value
                                                        )
                                                    ) : (
                                                        '—'
                                                    )}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                                الاسم بالكامل
                                            </label>
                                            <input
                                                type="text"
                                                name="full_name"
                                                value={formData.full_name}
                                                onChange={handleChange}
                                                className="w-full h-11 px-3.5 rounded-[10px] border border-zinc-200/90 dark:border-zinc-700 text-sm font-normal bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                                رقم الهاتف
                                            </label>
                                            <input
                                                type="text"
                                                name="phone_number"
                                                dir="ltr"
                                                value={formData.phone_number}
                                                onChange={handleChange}
                                                className="w-full h-11 px-3.5 rounded-[10px] border border-zinc-200/90 dark:border-zinc-700 text-sm font-normal bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 text-end tabular-nums outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                                العنوان
                                            </label>
                                            <input
                                                type="text"
                                                name="address"
                                                value={formData.address}
                                                onChange={handleChange}
                                                className="w-full h-11 px-3.5 rounded-[10px] border border-zinc-200/90 dark:border-zinc-700 text-sm font-normal bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <label className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300 block">
                                                تاريخ الميلاد
                                            </label>
                                            <input
                                                type="date"
                                                name="birth_date"
                                                value={formData.birth_date}
                                                onChange={handleChange}
                                                className="w-full h-11 px-3.5 rounded-[10px] border border-zinc-200/90 dark:border-zinc-700 text-sm font-normal bg-zinc-50 dark:bg-zinc-800/60 text-zinc-900 dark:text-zinc-100 tabular-nums outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-zinc-400 dark:focus:border-zinc-500 transition-colors duration-150"
                                            />
                                        </div>

                                        <div className="sm:col-span-2 space-y-1.5 opacity-70">
                                            <label className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400 block">
                                                البريد الإلكتروني (غير قابل للتعديل)
                                            </label>
                                            <input
                                                type="text"
                                                dir="ltr"
                                                value={user?.email || ''}
                                                disabled
                                                className="w-full h-11 px-3.5 rounded-[10px] border border-zinc-200 dark:border-zinc-800 text-sm font-normal bg-zinc-100 dark:bg-zinc-800/40 text-zinc-500 dark:text-zinc-400 text-end cursor-not-allowed"
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Driver Status Cards */}
                                {role === 'driver' && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                                        <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 flex items-center gap-3.5">
                                            <div className="h-10 w-10 rounded-[10px] bg-emerald-600 text-white flex items-center justify-center shrink-0">
                                                <CheckCircle2 className="h-5 w-5" strokeWidth={1.5} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                                    حالة الحساب
                                                </p>
                                                <p className="text-xs font-normal text-emerald-700 dark:text-emerald-400">
                                                    نشط وموثّق
                                                </p>
                                            </div>
                                        </div>

                                        <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 flex items-center gap-3.5">
                                            <div className="h-10 w-10 rounded-[10px] bg-zinc-900 dark:bg-zinc-700 text-white flex items-center justify-center shrink-0">
                                                <Award className="h-5 w-5" strokeWidth={1.5} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                                    مستوى العضوية
                                                </p>
                                                <p className="text-xs font-normal text-zinc-600 dark:text-zinc-400">
                                                    عضوية برونزية
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* 2. Vehicle Info (Driver Only) */}
                    {activeSection === 'vehicle' && role === 'driver' && (
                        <div>
                            <div className="px-5 py-4 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                        بيانات المركبة
                                    </h2>
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 mt-0.5">
                                        المركبة المسجّلة والمعتمدة على حسابك
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900/50 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                                    <span>موثّقة</span>
                                </span>
                            </div>

                            <div className="p-5 sm:p-6 space-y-5">
                                <div className="bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-900/50 rounded-xl p-4 flex items-start gap-3">
                                    <ShieldCheck
                                        className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                                        strokeWidth={1.5}
                                    />
                                    <div className="space-y-0.5">
                                        <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                            حالة التوثيق
                                        </h3>
                                        <p className="text-[13px] font-normal text-zinc-600 dark:text-zinc-400 leading-[1.6]">
                                            تمت مراجعة رخصة القيادة وأوراق المركبة وهي مفعّلة على حسابك.
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    {[
                                        {
                                            label: 'نوع المركبة',
                                            value: getVehicleTypeLabel(vehicleDetails?.vehicle_type) || 'غير محدد',
                                            icon: Truck
                                        },
                                        {
                                            label: 'الماركة',
                                            value: vehicleDetails?.vehicle_brand || 'غير محدد',
                                            icon: Box
                                        },
                                        {
                                            label: 'الموديل',
                                            value: vehicleDetails?.model || 'غير محدد',
                                            icon: Hash
                                        },
                                        {
                                            label: 'رقم اللوحة',
                                            value: vehicleDetails?.vehicle_plate_number || 'غير محدد',
                                            icon: CreditCard,
                                            ltr: true
                                        },
                                        {
                                            label: 'سنة الصنع',
                                            value: vehicleDetails?.manufacture_year || '—',
                                            icon: Calendar,
                                            ltr: true
                                        },
                                        {
                                            label: 'اللون',
                                            value: vehicleDetails?.color || '—',
                                            icon: Info
                                        }
                                    ].map((item) => (
                                        <div
                                            key={item.label}
                                            className="bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-4 py-3 space-y-1"
                                        >
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                                                <item.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                                                <span>{item.label}</span>
                                            </p>
                                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                                                {item.ltr ? <bdi dir="ltr">{item.value}</bdi> : item.value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 3. Wallet & Balance */}
                    {activeSection === 'wallet' && (
                        <div>
                            <div className="px-5 py-4 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800">
                                <h2 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                    المحفظة والرصيد
                                </h2>
                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 mt-0.5">
                                    متابعة الرصيد وطرق الدفع المرتبطة بالحساب
                                </p>
                            </div>

                            <div className="p-5 sm:p-6 space-y-5">
                                <div className="bg-[#18181b] border border-zinc-800 rounded-2xl p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                                    <div className="space-y-1.5">
                                        <p className="text-xs font-normal text-zinc-400">الرصيد المتاح</p>
                                        <p className="text-3xl font-semibold text-white tabular-nums">
                                            {walletBalance}{' '}
                                            <span className="text-sm font-normal text-orange-300">ج.م</span>
                                        </p>
                                        <p className="text-xs font-normal text-zinc-400">
                                            آخر عملية شحن: {user?.wallet?.last_topup || 'لا توجد عمليات شحن بعد'}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap sm:flex-col gap-2 shrink-0">
                                        <button
                                            type="button"
                                            className="h-10 px-5 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium transition-colors duration-150 cursor-pointer"
                                        >
                                            شحن الرصيد
                                        </button>
                                        <button
                                            type="button"
                                            className="h-10 px-5 rounded-[10px] bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-medium transition-colors duration-150 cursor-pointer"
                                        >
                                            سحب الرصيد
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="p-5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 space-y-3">
                                        <div className="h-9 w-9 rounded-[10px] bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300">
                                            <CreditCard className="h-4 w-4" strokeWidth={1.5} />
                                        </div>
                                        <div className="space-y-1">
                                            <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                                البطاقات البنكية
                                            </h3>
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 leading-[1.6]">
                                                أضف بطاقتك البنكية لإتمام المدفوعات بسهولة
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-primary hover:underline cursor-pointer"
                                        >
                                            <span>إضافة بطاقة</span>
                                            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                                        </button>
                                    </div>

                                    <div className="p-5 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-800 space-y-3">
                                        <div className="h-9 w-9 rounded-[10px] bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300">
                                            <Smartphone className="h-4 w-4" strokeWidth={1.5} />
                                        </div>
                                        <div className="space-y-1">
                                            <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                                المحافظ الإلكترونية
                                            </h3>
                                            <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 leading-[1.6]">
                                                اربط محفظة فودافون كاش للسحب والإيداع
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-primary hover:underline cursor-pointer"
                                        >
                                            <span>ربط المحفظة</span>
                                            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 4. Security & Password */}
                    {activeSection === 'security' && (
                        <div>
                            <div className="px-5 py-4 bg-zinc-100/80 dark:bg-zinc-800/60 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-base !font-semibold text-zinc-900 dark:text-zinc-100">
                                        كلمة المرور والأمان
                                    </h2>
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 mt-0.5">
                                        إدارة حماية حسابك ومراجعة نشاط الدخول
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-900/50 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} />
                                    <span>حساب محمي</span>
                                </span>
                            </div>

                            <div className="p-5 sm:p-6 space-y-5">
                                {/* Security Strength */}
                                <div className="bg-zinc-50 dark:bg-zinc-800/50 p-4 rounded-xl border border-zinc-200/80 dark:border-zinc-800 space-y-3">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                            مستوى حماية الحساب
                                        </span>
                                        <span className="font-semibold text-brand-primary tabular-nums">
                                            70% · جيد جداً
                                        </span>
                                    </div>
                                    <div className="h-2 w-full bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                                        <div className="h-full w-[70%] bg-brand-primary rounded-full" />
                                    </div>
                                    <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 leading-[1.6]">
                                        يمكنك تعزيز أمان الحساب عبر تحديث كلمة المرور بشكل دوري.
                                    </p>
                                </div>

                                {/* Actions */}
                                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 border-t border-zinc-100 dark:border-zinc-800">
                                    <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-3.5">
                                            <div className="h-10 w-10 rounded-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                                                <Lock className="h-4 w-4" strokeWidth={1.5} />
                                            </div>
                                            <div>
                                                <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                                    كلمة المرور
                                                </h3>
                                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400 tabular-nums">
                                                    آخر تغيير منذ 3 أشهر
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            className="h-9 px-4 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200/90 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-[13px] font-medium text-zinc-700 dark:text-zinc-200 transition-colors duration-150 cursor-pointer shrink-0"
                                        >
                                            تغيير كلمة المرور
                                        </button>
                                    </div>

                                    <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div className="flex items-center gap-3.5">
                                            <div className="h-10 w-10 rounded-[10px] bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                                                <Shield className="h-4 w-4" strokeWidth={1.5} />
                                            </div>
                                            <div>
                                                <h3 className="text-sm !font-semibold text-zinc-900 dark:text-zinc-100">
                                                    سجل الدخول الأخير
                                                </h3>
                                                <p className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
                                                    القاهرة، مصر · منذ ساعتين
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            className="h-9 px-4 rounded-lg text-[13px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 cursor-pointer shrink-0"
                                        >
                                            عرض التفاصيل
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* Profile Image Preview Modal */}
            <AnimatePresence>
                {isImageModalOpen && avatarUrl && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/80"
                        onClick={() => setIsImageModalOpen(false)}
                    >
                        <button
                            type="button"
                            aria-label="إغلاق"
                            className="absolute top-5 end-5 h-10 w-10 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors duration-150 cursor-pointer"
                            onClick={() => setIsImageModalOpen(false)}
                        >
                            <X className="h-5 w-5" strokeWidth={1.5} />
                        </button>
                        <img
                            src={avatarUrl}
                            alt={user?.full_name || 'الصورة الشخصية'}
                            className="max-w-full max-h-[85vh] object-contain rounded-2xl border border-white/10"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
