import { useState, useEffect } from 'react'
import {
    Check,
    ChevronLeft,
    ChevronRight,
    ImagePlus,
    Info,
    Loader2,
    Lock,
    Package,
    Phone,
    Trash2,
    Upload,
    User,
    Weight
} from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { cn } from '@/utils/cn'
import { useShipmentStore } from '@/store/useShipmentStore'
import { useNotificationStore } from '@/store/useNotificationStore'
import { useAuthStore } from '@/store/useAuthStore'
import { shipmentService } from '@/services/shipmentService'
import { authService } from '@/services/authService'
import { API_BASE_URL } from '@/api/axiosClient'
import { GOODS_TYPES, getGoodsTypeLabel } from '@/utils/shipmentUtils'
import { Loading } from '@/components/ui/Loading'

const steps = [
    { title: 'تفاصيل البضاعة', hint: 'النوع والوزن والوصف' },
    { title: 'المسار والتواصل', hint: 'من أين وإلى أين' },
    { title: 'المراجعة والنشر', hint: 'تأكيد البيانات' }
]

const NEW_VALLEY = 'الوادي الجديد'

const governorates = [
    'الوادي الجديد', 'القاهرة', 'الجيزة', 'الإسكندرية', 'الدقهلية', 'البحر الأحمر', 'البحيرة', 'الفيوم', 'الغربية', 'الإسماعيلية', 'المنوفية', 'القليوبية', 'الأقصر', 'قنا', 'شمال سيناء', 'بورسعيد', 'سوهاج', 'جنوب سيناء', 'السويس', 'الشرقية', 'بني سويف', 'أسيوط', 'المنيا', 'دمياط', 'كفر الشيخ', 'مطروح', 'أسوان'
]

// Shared field styles, kept in one place so every control matches
const fieldBase =
    'w-full rounded-lg border bg-white text-sm text-zinc-900 placeholder:text-zinc-400 outline-none transition-[border-color,box-shadow] duration-150 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/15 dark:bg-zinc-900 dark:text-zinc-100'
const fieldBorder = (hasError) =>
    hasError ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : 'border-zinc-200 dark:border-white/10'

export const CreateShipmentPage = () => {
    const { id: editId } = useParams()
    const isEditMode = !!editId

    const { shipments = [], addShipment, updateShipment } = useShipmentStore()
    // eslint-disable-next-line no-unused-vars
    const addNotification = useNotificationStore((state) => state.addNotification)
    const [step, setStep] = useState(1)
    const [formData, setFormData] = useState({
        goodsType: 'electronics',
        otherGoodsType: '',
        weight: '',
        description: '',
        additionalNotes: '',
        shipmentImage: '',
        pickupGovernorate: NEW_VALLEY,
        pickupCity: '',
        pickupAddress: '',
        destinationGovernorate: NEW_VALLEY,
        destinationCity: '',
        destinationAddress: '',
        recipientOrSenderName: '',
        recipientOrSenderPhone: '',
        creatorRole: '', // '', 'SENDER' or 'RECEIVER'
        dimensions: { width: '', length: '', height: '' },
        insuranceValue: '',
        insuranceRequested: false
    })
    const [errors, setErrors] = useState({})
    const [wasNextAttempted, setWasNextAttempted] = useState(false)
    const [isUploading, setIsUploading] = useState(false)
    const [displayId, setDisplayId] = useState(editId)
    const [numericShipmentId, setNumericShipmentId] = useState(null)

    const navigate = useNavigate()

    const [isInitialLoading, setIsInitialLoading] = useState(isEditMode)

    // Scroll to top when switching steps
    useEffect(() => {
        const mainContent = document.querySelector('main');
        if (mainContent) {
            mainContent.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [step]);

    useEffect(() => {
        const fetchShipment = async () => {
            if (!isEditMode) return;

            try {
                setIsInitialLoading(true)
                const matched = shipments.find(
                    (s) =>
                        String(s.id) === String(editId) ||
                        String(s._id) === String(editId) ||
                        String(s.trackingNumber) === String(editId)
                )
                const lookupKey = matched?.trackingNumber || editId
                // دائماً نقوم بجلب البيانات من السيرفر لضمان الحصول على الكائن الكامل
                const fetchedShipment = await shipmentService.getShipmentById(lookupKey)

                if (fetchedShipment) {
                    if (fetchedShipment.id || matched?.id) {
                        setNumericShipmentId(fetchedShipment.id || matched?.id)
                    }
                    // منع التعديل إذا كانت الحالة ليست معلقة
                    if (!['pending', 'waiting_for_offers', 'في انتظار العروض', 'عروض رهن المراجعة'].includes(fetchedShipment.status)) {
                        const isPending = ['pending', 'في انتظار العروض', 'عروض رهن المراجعة'].some(s =>
                            fetchedShipment.status?.toLowerCase().includes(s.toLowerCase()) ||
                            fetchedShipment.status === s
                        );

                        if (!isPending) {
                            toast.error('لا يمكن تعديل الشحنة بعد قبول العروض')
                            navigate('/customer/shipments')
                            return
                        }
                    }

                    if (fetchedShipment.displayId) {
                        setDisplayId(fetchedShipment.displayId)
                    }

                    setFormData({
                        goodsType: fetchedShipment.goods_type || fetchedShipment.goodsType || 'electronics',
                        otherGoodsType: fetchedShipment.other_goods_type || fetchedShipment.otherGoodsType || '',
                        weight: fetchedShipment.total_weight || fetchedShipment.weight || '',
                        description: fetchedShipment.description || '',
                        additionalNotes: fetchedShipment.note || fetchedShipment.additionalNotes || '',
                        shipmentImage: fetchedShipment.shipment_image || fetchedShipment.shipmentImage || '',
                        pickupGovernorate: fetchedShipment.pickupGovernorate || NEW_VALLEY,
                        pickupCity: fetchedShipment.pickupCity || '',
                        pickupAddress: fetchedShipment.pickupAddressDetails || fetchedShipment.pickupAddress || '',
                        destinationGovernorate: fetchedShipment.destinationGovernorate || 'القاهرة',
                        destinationCity: fetchedShipment.destinationCity || '',
                        destinationAddress: fetchedShipment.destinationAddressDetails || fetchedShipment.destinationAddress || '',
                        recipientOrSenderName: fetchedShipment.recipientOrSenderName || fetchedShipment.recipientName || '',
                        recipientOrSenderPhone: fetchedShipment.recipientOrSenderPhone || fetchedShipment.recipientPhone || '',
                        creatorRole: fetchedShipment.creatorRole || fetchedShipment.userRole || fetchedShipment.user_role || 'SENDER',
                        dimensions: {
                            width: fetchedShipment.width || fetchedShipment.dimensions?.width || '',
                            length: fetchedShipment.length || fetchedShipment.dimensions?.length || '',
                            height: fetchedShipment.height || fetchedShipment.dimensions?.height || ''
                        },
                        insuranceValue: fetchedShipment.insuranceValue || '',
                        insuranceRequested: fetchedShipment.insuranceRequested || false
                    })
                }
            } catch (error) {
                console.error('Failed to fetch shipment for editing:', error)
                toast.error('تحذير: قد تظهر بعض البيانات ناقصة، يرجى إعادة تحميل الصفحة')
            } finally {
                setIsInitialLoading(false)
            }
        }
        fetchShipment()
    }, [isEditMode, editId, navigate])

    const collectGoodsErrors = (target) => {
        if (!formData.goodsType) target.goodsType = 'نوع الشحنة مطلوب'
        if (formData.goodsType === 'other' && !formData.otherGoodsType) target.otherGoodsType = 'برجاء تحديد نوع الشحنة'
        if (!formData.weight) target.weight = 'الوزن مطلوب'
        if (!formData.description) target.description = 'وصف الشحنة مطلوب'
    }

    const collectRouteErrors = (target) => {
        if (!formData.pickupCity) target.pickupCity = 'المدينة مطلوبة'
        if (!formData.pickupAddress) target.pickupAddress = 'العنوان التفصيلي مطلوب'
        if (!formData.destinationCity) target.destinationCity = 'المدينة مطلوبة'
        if (!formData.destinationAddress) target.destinationAddress = 'العنوان التفصيلي مطلوب'

        if (!formData.creatorRole) target.creatorRole = 'برجاء تحديد دورك أولاً'
        if (formData.creatorRole) {
            if (!formData.recipientOrSenderName) target.recipientOrSenderName = formData.creatorRole === 'SENDER' ? 'اسم المستلم مطلوب' : 'اسم المرسل مطلوب'
            if (!formData.recipientOrSenderPhone) target.recipientOrSenderPhone = formData.creatorRole === 'SENDER' ? 'رقم هاتف المستلم مطلوب' : 'رقم هاتف المرسل مطلوب'
            else if (!/^01[0125]\d{8}$/.test(formData.recipientOrSenderPhone)) target.recipientOrSenderPhone = 'رقم هاتف مصري غير صالح'
        }
    }

    const validateStep = (currentStep) => {
        const newErrors = {}
        if (currentStep === 1) collectGoodsErrors(newErrors)
        if (currentStep === 2) collectRouteErrors(newErrors)
        if (currentStep === 3) {
            collectGoodsErrors(newErrors)
            collectRouteErrors(newErrors)
        }

        setErrors(newErrors)
        return Object.keys(newErrors).length === 0
    }

    const nextStep = () => {
        setWasNextAttempted(true)
        if (validateStep(step)) {
            setWasNextAttempted(false)
            setStep(s => s + 1)
        }
    }
    const prevStep = () => {
        setWasNextAttempted(false)
        setStep(s => s - 1)
    }

    const handleChange = (field, value) => {
        setFormData(prev => {
            const newData = { ...prev, [field]: value };

            // تطبيق قوانين المسارات
            if (field === 'pickupGovernorate') {
                if (value !== NEW_VALLEY) {
                    newData.destinationGovernorate = NEW_VALLEY;
                }
            } else if (field === 'destinationGovernorate') {
                if (prev.pickupGovernorate !== NEW_VALLEY && value !== NEW_VALLEY) {
                    newData.destinationGovernorate = NEW_VALLEY;
                }
            }

            return newData;
        })
        if (errors[field]) {
            setErrors(prev => ({ ...prev, [field]: null }))
        }
    }

    const handleDimensionChange = (key, value) => {
        setFormData(prev => ({ ...prev, dimensions: { ...prev.dimensions, [key]: value } }))
    }

    const { user } = useAuthStore()

    const [isSubmitting, setIsSubmitting] = useState(false)

    const handleImageUpload = async (file) => {
        if (!file) return;

        const findStr = (obj) => {
            if (typeof obj === 'string') return obj;
            if (typeof obj !== 'object' || obj === null) return null;
            const keys = ['url', 'data', 'link', 'file', 'path', 'filePath'];
            for (const key of keys) {
                if (typeof obj[key] === 'string' && (obj[key].startsWith('http') || obj[key].includes('.'))) return obj[key];
            }
            for (let v of Object.values(obj)) {
                if (typeof v === 'string' && (v.startsWith('http') || v.includes('.') || v.startsWith('/'))) return v;
                if (typeof v === 'object' && v !== null) {
                    const nested = findStr(v);
                    if (nested) return nested;
                }
            }
            return null;
        };

        setIsUploading(true);
        const uploadData = new FormData();
        uploadData.append('key', 'shipment_image');
        uploadData.append('prefix', 'shipment');
        uploadData.append('file', file);

        try {
            const res = await authService.uploadImage(uploadData);

            let extractedUrl = findStr(res);
            if (extractedUrl && typeof extractedUrl === 'string') {
                if (!extractedUrl.startsWith('http')) {
                    extractedUrl = extractedUrl.startsWith('/') ? API_BASE_URL + extractedUrl : API_BASE_URL + '/' + extractedUrl;
                }
                handleChange('shipmentImage', extractedUrl);
                toast.success('تم رفع الصورة بنجاح');
            }
        } catch (err) {
            console.error('Failed to upload shipment image:', err);
            toast.error('فشل في رفع الصورة، يرجى المحاولة مرة أخرى');
        } finally {
            setIsUploading(false);
        }
    };

    const openImagePicker = () => document.getElementById('shipment-image-input')?.click()

    const handlePublish = async () => {
        if (isSubmitting) return
        setWasNextAttempted(true)
        if (!validateStep(step)) {
            toast.error('يرجى التأكد من ملء كافة البيانات المطلوبة بشكل صحيح')
            return
        }

        const loadingToast = toast.loading('جاري نشر شحنتك...')
        setIsSubmitting(true)
        try {
            let shipmentImageUrl = formData.shipmentImage?.trim() || null;
            if (!shipmentImageUrl) {
                shipmentImageUrl = null;
            } else if (!shipmentImageUrl.startsWith('http')) {
                const baseUrl = API_BASE_URL.startsWith('http')
                    ? API_BASE_URL
                    : window.location.origin + (API_BASE_URL.startsWith('/') ? '' : '/') + API_BASE_URL;

                const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
                const cleanPath = shipmentImageUrl.startsWith('/') ? shipmentImageUrl : '/' + shipmentImageUrl;
                shipmentImageUrl = cleanBase + cleanPath;
            }

            // Fallback for strict backend validation that requires a valid URL starting with http
            const NO_IMAGE_URL = "https://placehold.co/1x1/transparent/transparent.png";

            const apiPayload = {
                goods_type: formData.goodsType,
                other_goods_type: formData.goodsType === 'other' ? (formData.otherGoodsType?.trim() || null) : null,
                total_weight: parseFloat(formData.weight) || 0,
                description: formData.description.trim(),
                note: formData.additionalNotes.trim() || "لا يوجد ملاحظات",
                shipment_image: shipmentImageUrl || NO_IMAGE_URL,
                pickupGovernorate: formData.pickupGovernorate.trim(),
                pickupCity: formData.pickupCity.trim(),
                pickupAddressDetails: formData.pickupAddress.trim(),
                destinationGovernorate: formData.destinationGovernorate.trim(),
                destinationCity: formData.destinationCity.trim(),
                destinationAddressDetails: formData.destinationAddress.trim(),
                recipientOrSenderName: formData.recipientOrSenderName.trim(),
                recipientOrSenderPhone: formData.recipientOrSenderPhone.trim(),
                creatorRole: formData.creatorRole
            }

            if (formData.dimensions.width && parseFloat(formData.dimensions.width) > 0) apiPayload.width = parseFloat(formData.dimensions.width);
            if (formData.dimensions.height && parseFloat(formData.dimensions.height) > 0) apiPayload.height = parseFloat(formData.dimensions.height);
            if (formData.dimensions.length && parseFloat(formData.dimensions.length) > 0) apiPayload.length = parseFloat(formData.dimensions.length);

            if (isEditMode) {
                const targetId = numericShipmentId || editId
                await shipmentService.updateShipment(targetId, apiPayload)
                updateShipment({ id: targetId, ...formData })
                toast.success('تم تحديث بيانات الشحنة بنجاح')
            } else {
                const result = await shipmentService.createShipment(apiPayload)
                addShipment({
                    ...formData,
                    id: result.id,
                    pickupPoint: `${formData.pickupCity}، ${formData.pickupAddress}`,
                    destinationPoint: `${formData.destinationCity}، ${formData.destinationAddress}`,
                    customerName: user?.full_name || '',
                    customerPhone: user?.phone || '',
                    customerId: user?.id || ''
                })
                toast.success('تم إنشاء الشحنة بنجاح')
            }

            setTimeout(() => {
                navigate('/customer/shipments')
            }, 1000)

        } catch (error) {
            toast.error(error.message || 'فشل في اتمام العملية. يرجى المحاولة مرة أخرى.')
        } finally {
            toast.dismiss(loadingToast)
            setIsSubmitting(false)
        }
    }

    if (isInitialLoading) {
        return <Loading text="جاري تحميل بيانات الشحنة" />
    }

    const showErr = (key) => (wasNextAttempted && errors[key]) || null
    const isSender = formData.creatorRole === 'SENDER'
    const counterpartLabel = isSender ? 'المستلم' : 'المرسل'
    const hasDimensions = formData.dimensions.width || formData.dimensions.length || formData.dimensions.height

    return (
        <div className="mx-auto max-w-3xl pb-12">
            <header className="mb-8">
                <h1 className="text-2xl font-semibold leading-snug text-brand-secondary dark:text-white">
                    {isEditMode ? <>تعديل الشحنة <bdi className="tabular-nums text-zinc-500">{displayId}</bdi></> : 'شحنة جديدة'}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">
                    {isEditMode
                        ? 'يمكنك تعديل بيانات الشحنة طالما لم تقبل أي عرض بعد'
                        : 'أدخل بيانات الشحنة بدقة ليقدّم الكباتن عروض أسعار مناسبة'}
                </p>
            </header>

            <Stepper current={step} />

            <section className="mt-6 overflow-hidden rounded-2xl border border-zinc-900/[0.08] bg-white dark:border-white/10 dark:bg-zinc-900">
                <div key={step} className="animate-in fade-in duration-200 p-6 sm:p-8">
                    {step === 1 && (
                        <div className="space-y-8">
                            <StepHeading
                                title="تفاصيل البضاعة"
                                description="نوع البضاعة ووزنها يساعدان الكباتن على اختيار المركبة المناسبة وتسعير الرحلة"
                            />

                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                                <Field label="نوع البضاعة" error={showErr('goodsType')}>
                                    <select
                                        value={formData.goodsType}
                                        onChange={(e) => handleChange('goodsType', e.target.value)}
                                        className={cn(fieldBase, fieldBorder(showErr('goodsType')), 'h-11 cursor-pointer px-3')}
                                    >
                                        {GOODS_TYPES.map(type => (
                                            <option key={type.value} value={type.value}>{type.label}</option>
                                        ))}
                                    </select>
                                </Field>

                                <FormInput
                                    label="الوزن الإجمالي"
                                    type="number"
                                    inputMode="decimal"
                                    placeholder="450"
                                    icon={Weight}
                                    suffix="كجم"
                                    value={formData.weight}
                                    onChange={(e) => handleChange('weight', e.target.value)}
                                    error={showErr('weight')}
                                />

                                {formData.goodsType === 'other' && (
                                    <FormInput
                                        label="حدد نوع البضاعة"
                                        placeholder="مثال: أعشاب طبية، قطع غيار"
                                        icon={Package}
                                        className="md:col-span-2"
                                        value={formData.otherGoodsType}
                                        onChange={(e) => handleChange('otherGoodsType', e.target.value)}
                                        error={showErr('otherGoodsType')}
                                    />
                                )}
                            </div>

                            <fieldset className="space-y-3">
                                <legend className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                                    الأبعاد <span className="font-normal text-zinc-400">(اختياري)</span>
                                </legend>
                                <div className="grid grid-cols-3 gap-3">
                                    <FormInput
                                        aria-label="الطول بالسنتيمتر"
                                        placeholder="الطول"
                                        type="number"
                                        inputMode="decimal"
                                        suffix="سم"
                                        value={formData.dimensions.length}
                                        onChange={(e) => handleDimensionChange('length', e.target.value)}
                                    />
                                    <FormInput
                                        aria-label="العرض بالسنتيمتر"
                                        placeholder="العرض"
                                        type="number"
                                        inputMode="decimal"
                                        suffix="سم"
                                        value={formData.dimensions.width}
                                        onChange={(e) => handleDimensionChange('width', e.target.value)}
                                    />
                                    <FormInput
                                        aria-label="الارتفاع بالسنتيمتر"
                                        placeholder="الارتفاع"
                                        type="number"
                                        inputMode="decimal"
                                        suffix="سم"
                                        value={formData.dimensions.height}
                                        onChange={(e) => handleDimensionChange('height', e.target.value)}
                                    />
                                </div>
                            </fieldset>

                            <Field label="وصف البضاعة" error={showErr('description')}>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => handleChange('description', e.target.value)}
                                    rows={3}
                                    className={cn(fieldBase, fieldBorder(showErr('description')), 'resize-none px-3 py-2.5 leading-relaxed')}
                                    placeholder="ما الذي تشحنه وكيف هو مغلّف"
                                />
                            </Field>

                            <Field label="ملاحظات للكابتن" optional>
                                <textarea
                                    value={formData.additionalNotes}
                                    onChange={(e) => handleChange('additionalNotes', e.target.value)}
                                    rows={2}
                                    className={cn(fieldBase, fieldBorder(false), 'resize-none px-3 py-2.5 leading-relaxed')}
                                    placeholder="مثل: البضاعة قابلة للكسر، التسليم بعد الظهر"
                                />
                            </Field>

                            <Field label="صورة البضاعة" optional as="div">
                                <input
                                    id="shipment-image-input"
                                    type="file"
                                    className="hidden"
                                    accept="image/*"
                                    onChange={(e) => {
                                        handleImageUpload(e.target.files[0])
                                        e.target.value = ''
                                    }}
                                />
                                {isUploading ? (
                                    <div className="flex h-40 items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 text-sm text-zinc-500 dark:border-white/10 dark:bg-white/5">
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        جاري رفع الصورة
                                    </div>
                                ) : formData.shipmentImage ? (
                                    <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-white/10">
                                        <div className="flex h-56 items-center justify-center bg-zinc-50 dark:bg-white/5">
                                            <img
                                                src={formData.shipmentImage}
                                                className="max-h-full max-w-full object-contain"
                                                alt="صورة البضاعة"
                                            />
                                        </div>
                                        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 px-3 py-2 dark:border-white/10">
                                            <button
                                                type="button"
                                                onClick={openImagePicker}
                                                className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/5"
                                            >
                                                <Upload className="h-4 w-4" />
                                                تغيير
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleChange('shipmentImage', '')}
                                                className="inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm text-red-600 transition-colors hover:bg-red-50 dark:hover:bg-red-500/10"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                حذف
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={openImagePicker}
                                        className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/60 text-center transition-colors hover:border-brand-primary/50 hover:bg-brand-primary/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30 dark:border-white/15 dark:bg-white/5"
                                    >
                                        <ImagePlus className="h-5 w-5 text-zinc-400" strokeWidth={1.5} />
                                        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">أضف صورة للبضاعة</span>
                                        <span className="max-w-xs text-xs leading-relaxed text-zinc-500">
                                            الصورة الواضحة تساعد الكباتن على تقدير الحمولة
                                        </span>
                                    </button>
                                )}
                            </Field>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-8">
                            <StepHeading
                                title="المسار والتواصل"
                                description="حدد مكان استلام البضاعة ومكان تسليمها، ثم بيانات الطرف الآخر"
                            />

                            <p className="flex items-start gap-2 rounded-lg bg-zinc-50 px-4 py-3 text-sm leading-relaxed text-zinc-600 dark:bg-white/5 dark:text-zinc-400">
                                <Info className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" strokeWidth={1.5} />
                                نخدم الشحنات من وإلى محافظة الوادي الجديد، لذلك يجب أن تكون إحدى النقطتين داخلها
                            </p>

                            <div className="space-y-8">
                                <RouteStop kind="pickup" title="نقطة الانطلاق" connector>
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <Field label="المحافظة">
                                            <select
                                                value={formData.pickupGovernorate}
                                                onChange={(e) => handleChange('pickupGovernorate', e.target.value)}
                                                className={cn(fieldBase, fieldBorder(false), 'h-11 cursor-pointer px-3')}
                                            >
                                                {governorates.map(g => <option key={g} value={g}>{g}</option>)}
                                            </select>
                                        </Field>
                                        <FormInput
                                            label="المدينة أو المنطقة"
                                            placeholder="مثال: بلاط"
                                            value={formData.pickupCity}
                                            onChange={(e) => handleChange('pickupCity', e.target.value)}
                                            error={showErr('pickupCity')}
                                        />
                                        <FormInput
                                            label="العنوان التفصيلي"
                                            placeholder="الشارع، رقم المبنى، علامة مميزة"
                                            className="md:col-span-2"
                                            value={formData.pickupAddress}
                                            onChange={(e) => handleChange('pickupAddress', e.target.value)}
                                            error={showErr('pickupAddress')}
                                        />
                                    </div>
                                </RouteStop>

                                <RouteStop kind="destination" title="نقطة الوصول">
                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                        <Field label="المحافظة">
                                            <select
                                                value={formData.destinationGovernorate}
                                                onChange={(e) => handleChange('destinationGovernorate', e.target.value)}
                                                className={cn(fieldBase, fieldBorder(false), 'h-11 cursor-pointer px-3')}
                                            >
                                                {formData.pickupGovernorate !== NEW_VALLEY ? (
                                                    <option value={NEW_VALLEY}>{NEW_VALLEY}</option>
                                                ) : (
                                                    governorates.map(g => <option key={g} value={g}>{g}</option>)
                                                )}
                                            </select>
                                        </Field>
                                        <FormInput
                                            label="المدينة أو المنطقة"
                                            placeholder="مثال: الخارجة"
                                            value={formData.destinationCity}
                                            onChange={(e) => handleChange('destinationCity', e.target.value)}
                                            error={showErr('destinationCity')}
                                        />
                                        <FormInput
                                            label="العنوان التفصيلي"
                                            placeholder="الشارع، رقم المبنى، علامة مميزة"
                                            className="md:col-span-2"
                                            value={formData.destinationAddress}
                                            onChange={(e) => handleChange('destinationAddress', e.target.value)}
                                            error={showErr('destinationAddress')}
                                        />
                                    </div>
                                </RouteStop>
                            </div>

                            <div className="space-y-4 border-t border-zinc-900/[0.06] pt-8 dark:border-white/10">
                                <Field label="دورك في هذه الشحنة" error={showErr('creatorRole')} as="div">
                                    <div role="radiogroup" aria-label="دورك في هذه الشحنة" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <RoleOption
                                            selected={formData.creatorRole === 'SENDER'}
                                            onSelect={() => handleChange('creatorRole', 'SENDER')}
                                            title="أنا المرسل"
                                            description="أنت من يسلّم البضاعة للكابتن"
                                            hasError={!!showErr('creatorRole')}
                                        />
                                        <RoleOption
                                            selected={formData.creatorRole === 'RECEIVER'}
                                            onSelect={() => handleChange('creatorRole', 'RECEIVER')}
                                            title="أنا المستلم"
                                            description="البضاعة ستصل إليك"
                                            hasError={!!showErr('creatorRole')}
                                        />
                                    </div>
                                </Field>

                                {formData.creatorRole && (
                                    <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
                                        <FormInput
                                            label={`اسم ${counterpartLabel}`}
                                            placeholder="الاسم بالكامل"
                                            icon={User}
                                            value={formData.recipientOrSenderName}
                                            onChange={(e) => handleChange('recipientOrSenderName', e.target.value)}
                                            error={showErr('recipientOrSenderName')}
                                        />
                                        <FormInput
                                            label={`رقم هاتف ${counterpartLabel}`}
                                            placeholder="01xxxxxxxxx"
                                            type="tel"
                                            inputMode="tel"
                                            dir="ltr"
                                            icon={Phone}
                                            value={formData.recipientOrSenderPhone}
                                            onChange={(e) => handleChange('recipientOrSenderPhone', e.target.value)}
                                            error={showErr('recipientOrSenderPhone')}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-6">
                            <StepHeading
                                title="المراجعة والنشر"
                                description="راجع البيانات قبل النشر، بعد النشر يبدأ الكباتن في تقديم عروضهم"
                            />

                            {/* Waybill summary */}
                            <article className="overflow-hidden rounded-xl border border-zinc-900/10 bg-brand-background dark:border-white/10 dark:bg-white/[0.03]">
                                <div className="flex items-center justify-between gap-4 border-b border-dashed border-zinc-300 px-5 py-4 dark:border-white/15">
                                    <div>
                                        <p className="text-xs text-zinc-500">بوليصة الشحن</p>
                                        <p className="mt-0.5 text-base font-semibold text-brand-secondary dark:text-white">
                                            {getGoodsTypeLabel(formData.goodsType, formData.otherGoodsType)}
                                        </p>
                                    </div>
                                    <p className="text-start">
                                        <span className="block text-xs text-zinc-500">الوزن</span>
                                        <span className="text-base font-semibold tabular-nums text-brand-secondary dark:text-white">
                                            {formData.weight} <span className="text-sm font-normal text-zinc-500">كجم</span>
                                        </span>
                                    </p>
                                </div>

                                <div className="flex flex-col gap-6 px-5 py-5 sm:flex-row">
                                    <div className="flex-1 space-y-6">
                                        <RouteStop kind="pickup" title="من" compact connector>
                                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                                {formData.pickupGovernorate}، {formData.pickupCity}
                                            </p>
                                            <p className="mt-0.5 text-sm text-zinc-500">{formData.pickupAddress}</p>
                                        </RouteStop>
                                        <RouteStop kind="destination" title="إلى" compact>
                                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                                {formData.destinationGovernorate}، {formData.destinationCity}
                                            </p>
                                            <p className="mt-0.5 text-sm text-zinc-500">{formData.destinationAddress}</p>
                                        </RouteStop>
                                    </div>

                                    {formData.shipmentImage && (
                                        <div className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-900/10 bg-white sm:w-32 dark:border-white/10 dark:bg-zinc-900">
                                            <img
                                                src={formData.shipmentImage}
                                                className="max-h-full max-w-full object-contain p-2"
                                                alt="صورة البضاعة"
                                            />
                                        </div>
                                    )}
                                </div>

                                <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-dashed border-zinc-300 px-5 py-5 sm:grid-cols-2 dark:border-white/15">
                                    <SummaryItem label={counterpartLabel}>
                                        <bdi>{formData.recipientOrSenderName}</bdi>
                                    </SummaryItem>
                                    <SummaryItem label="الهاتف">
                                        <bdi dir="ltr" className="tabular-nums">{formData.recipientOrSenderPhone}</bdi>
                                    </SummaryItem>
                                    {hasDimensions && (
                                        <SummaryItem label="الأبعاد (طول × عرض × ارتفاع)">
                                            <span className="tabular-nums">
                                                {formData.dimensions.length || '-'} × {formData.dimensions.width || '-'} × {formData.dimensions.height || '-'} سم
                                            </span>
                                        </SummaryItem>
                                    )}
                                    <SummaryItem label="الوصف" className="sm:col-span-2">
                                        {formData.description}
                                    </SummaryItem>
                                    {formData.additionalNotes && (
                                        <SummaryItem label="ملاحظات للكابتن" className="sm:col-span-2">
                                            {formData.additionalNotes}
                                        </SummaryItem>
                                    )}
                                </dl>
                            </article>

                            <p className="flex items-start gap-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" strokeWidth={1.5} />
                                لا يمكن حذف الشحنة بعد نشرها. يمكنك إلغاؤها فقط قبل قبول أي عرض، وبعد قبول العرض لا يمكن التراجع.
                            </p>
                        </div>
                    )}
                </div>

                <footer className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-zinc-900/[0.06] bg-zinc-50/60 px-6 py-4 sm:flex-row sm:items-center sm:px-8 dark:border-white/10 dark:bg-white/[0.02]">
                    {step > 1 ? (
                        <button
                            type="button"
                            onClick={prevStep}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white px-5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/40 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200"
                        >
                            <ChevronRight className="h-4 w-4" />
                            السابق
                        </button>
                    ) : <span className="hidden sm:block" />}

                    {step < steps.length ? (
                        <button
                            type="button"
                            onClick={nextStep}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-secondary px-6 text-sm font-medium text-white transition-colors hover:bg-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-secondary/40 active:scale-[0.98]"
                        >
                            التالي
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handlePublish}
                            disabled={isSubmitting}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-brand-primary px-6 text-sm font-semibold text-white transition-colors hover:bg-[#e04802] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    {isEditMode ? 'جاري الحفظ' : 'جاري النشر'}
                                </>
                            ) : (
                                <>
                                    {isEditMode ? 'حفظ التعديلات' : 'نشر الشحنة'}
                                    <Check className="h-4 w-4" />
                                </>
                            )}
                        </button>
                    )}
                </footer>
            </section>
        </div>
    )
}

export default CreateShipmentPage

/* ---------- Local building blocks ---------- */

const Stepper = ({ current }) => (
    <ol className="flex items-center gap-3" aria-label="خطوات إنشاء الشحنة">
        {steps.map((s, i) => {
            const n = i + 1
            const done = n < current
            const active = n === current
            return (
                <li key={s.title} className={cn('flex items-center gap-3', n < steps.length && 'flex-1')}>
                    <div className="flex items-center gap-3" aria-current={active ? 'step' : undefined}>
                        <span
                            className={cn(
                                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-colors',
                                done && 'bg-brand-secondary text-white',
                                active && 'bg-brand-primary text-white',
                                !done && !active && 'border border-zinc-300 bg-white text-zinc-500 dark:border-white/15 dark:bg-zinc-900'
                            )}
                        >
                            {done ? <Check className="h-4 w-4" /> : n}
                        </span>
                        <span className="hidden sm:block">
                            <span className={cn('block text-sm leading-tight', active || done ? 'font-medium text-zinc-900 dark:text-white' : 'text-zinc-500')}>
                                {s.title}
                            </span>
                            <span className="block text-xs text-zinc-400">{s.hint}</span>
                        </span>
                    </div>
                    {n < steps.length && (
                        <span
                            aria-hidden="true"
                            className={cn('h-px flex-1 transition-colors', done ? 'bg-brand-secondary' : 'bg-zinc-200 dark:bg-white/10')}
                        />
                    )}
                </li>
            )
        })}
    </ol>
)

const StepHeading = ({ title, description }) => (
    <div>
        <h2 className="text-lg font-semibold text-brand-secondary dark:text-white">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-zinc-500 dark:text-zinc-400">{description}</p>
    </div>
)

// The route line: an orange ring for pickup, a solid charcoal dot for destination,
// joined by a dashed line. Used in the route step and on the waybill.
const RouteStop = ({ kind, title, connector = false, compact = false, children }) => (
    <div className="relative ps-8">
        <span
            aria-hidden="true"
            className={cn(
                'absolute start-0 top-1 h-4 w-4 rounded-full',
                kind === 'pickup'
                    ? 'border-[3px] border-brand-primary bg-white dark:bg-zinc-900'
                    : 'bg-brand-secondary dark:bg-zinc-200'
            )}
        />
        {connector && (
            <span
                aria-hidden="true"
                className={cn(
                    'absolute start-[7px] top-6 w-0 border-s border-dashed border-zinc-300 dark:border-white/20',
                    compact ? '-bottom-6' : '-bottom-8'
                )}
            />
        )}
        <h3 className={cn(compact ? 'mb-1 text-xs font-normal text-zinc-500' : 'mb-4 text-sm font-semibold text-zinc-900 dark:text-white')}>
            {title}
        </h3>
        {children}
    </div>
)

const RoleOption = ({ selected, onSelect, title, description, hasError }) => (
    <button
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={onSelect}
        className={cn(
            'flex items-start gap-3 rounded-xl border p-4 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30',
            selected
                ? 'border-brand-primary bg-brand-primary/[0.04]'
                : hasError
                    ? 'border-red-500 bg-white dark:bg-zinc-900'
                    : 'border-zinc-200 bg-white hover:border-zinc-300 dark:border-white/10 dark:bg-zinc-900'
        )}
    >
        <span
            aria-hidden="true"
            className={cn(
                'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border',
                selected ? 'border-brand-primary' : 'border-zinc-300 dark:border-white/20'
            )}
        >
            {selected && <span className="h-2 w-2 rounded-full bg-brand-primary" />}
        </span>
        <span>
            <span className="block text-sm font-medium text-zinc-900 dark:text-white">{title}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">{description}</span>
        </span>
    </button>
)

const SummaryItem = ({ label, className, children }) => (
    <div className={className}>
        <dt className="text-xs text-zinc-500">{label}</dt>
        <dd className="mt-1 text-sm leading-relaxed text-zinc-900 dark:text-zinc-100">{children}</dd>
    </div>
)

const Field = ({ label, optional, error, className, as = 'label', children }) => {
    const Wrapper = as
    return (
        <Wrapper className={cn('block space-y-2', className)}>
            {label && (
                <span className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                    {label}
                    {optional && <span className="ms-1 font-normal text-zinc-400">(اختياري)</span>}
                </span>
            )}
            {children}
            {error && <span className="block text-xs text-red-600">{error}</span>}
        </Wrapper>
    )
}

const FormInput = ({ label, optional, icon: Icon, suffix, error, className, dir, ...props }) => (
    <Field label={label} optional={optional} error={error} className={className}>
        <span className="relative block">
            {Icon && (
                <Icon
                    aria-hidden="true"
                    strokeWidth={1.5}
                    className={cn('pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2', error ? 'text-red-400' : 'text-zinc-400')}
                />
            )}
            <input
                dir={dir}
                className={cn(
                    fieldBase,
                    fieldBorder(error),
                    'h-11',
                    // The icon sits on the right edge of the RTL wrapper, so padding is set
                    // on physical sides. This keeps LTR fields like the phone clear of the icon
                    Icon ? 'pr-9' : 'pr-3',
                    suffix ? 'pl-12' : 'pl-3',
                    dir === 'ltr' && 'text-end',
                    '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none'
                )}
                {...props}
            />
            {suffix && (
                <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400">
                    {suffix}
                </span>
            )}
        </span>
    </Field>
)
