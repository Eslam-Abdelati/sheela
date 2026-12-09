import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthStore } from "@/store/useAuthStore";
import { cn } from "@/utils/cn";
import Logo from "@/components/Logo";
import { authService } from "@/services/authService";
import { toast } from "react-hot-toast";
import { Loading } from "@/components/ui/Loading";
import coverImage from "@/assets/cover.jpg";

const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, "رقم الهاتف مطلوب")
    .regex(/^01[0125]\d{8}$/, "رقم هاتف مصري غير صالح"),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: "onSubmit",
  });

  const onLoginSubmit = async (data) => {
    setIsLoading(true);
    const trimmedData = {
      ...data,
      phone: data.phone.trim(),
    };

    try {
      // Use real API
      const response = await authService.login(trimmedData);

      // extract data exactly as it comes from API (it might be nested in response.data)
      const apiData = response.data || response;
      const { access_token, isVerified, is_verified, role: rawRole } = apiData;
      const verified = isVerified ?? is_verified;

      if (!access_token && verified === false) {
        toast.error("يجب تفعيل الحساب أولاً قبل تسجيل الدخول");

        setTimeout(() => {
          navigate("/verify-phone", {
            state: {
              phone_number:
                apiData?.phone_number ||
                apiData?.user?.phone_number ||
                data.phone.trim(),
              role: rawRole === "client" ? "customer" : rawRole,
            },
          });
        }, 2000);
        return;
      }

      toast.success("تم تسجيل الدخول بنجاح");

      // Use uiRole for frontend navigation only
      const uiRole = rawRole === "client" ? "customer" : rawRole;

      // Pass RAW data to store to be saved in cookies
      login(apiData, uiRole);

      navigate(`/${uiRole === "governorate" ? "gov" : uiRole}`);
    } catch (error) {
      // Show error from API
      const errorMsg =
        error.message || "رقم الهاتف أو كلمة المرور غير صحيحة";
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col md:flex-row w-full h-screen overflow-hidden font-cairo bg-white"
      dir="rtl"
    >
      {/* Form inputs side */}
      <div className="w-full md:w-1/2 h-full flex flex-col justify-start md:justify-between p-6 sm:p-12 md:py-12 md:px-16 lg:py-16 lg:px-24 overflow-y-auto md:overflow-hidden bg-white">
        {/* Top Logo / Navigation */}
        <div className="mb-4 flex items-center justify-center gap-4">
          <Logo className="w-40" />
        </div>

        {/* Form Wrapper */}
        <div className="mt-2 mb-8 md:my-auto max-w-sm w-full mx-auto space-y-8">
          <div className="space-y-3 flex flex-col items-center justify-center">
            <h1 className="text-2xl font-semibold text-slate-900">
              تسجيل الدخول
            </h1>
            <p className="text-sm font-medium">
              مرحباً بك مجدداً ! يرجى إدخال بياناتك للدخول لحسابك.
            </p>
          </div>

          <form onSubmit={handleSubmit(onLoginSubmit)} className="space-y-5">
            <div className="space-y-1.5 text-sm">
              <span className="text-slate-900 font-semibold block">
                رقم الهاتف
              </span>
              <input
                {...register("phone")}
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                maxLength={11}
                dir="ltr"
                className={cn(
                  "block w-full text-sm rounded-xl border focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary px-4 py-3.5 transition-all bg-slate-50/50 hover:bg-slate-50",
                  errors.phone ? "border-red-500" : "border-slate-200",
                )}
                placeholder="01xxxxxxxxx"
              />
              {errors.phone && (
                <span className="text-xs text-red-500 mt-1 block font-semibold">
                  {errors.phone.message}
                </span>
              )}
            </div>

            <div className="space-y-1.5 text-sm relative">
              <span className="text-slate-900 font-semibold block">
                كلمة المرور
              </span>
              <div className="relative">
                <input
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  className={cn(
                    "block w-full text-sm rounded-xl border focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary pr-4 pl-12 py-3.5 transition-all bg-slate-50/50 hover:bg-slate-50",
                    errors.password ? "border-red-500" : "border-slate-200",
                  )}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {errors.password && (
                <span className="text-xs text-red-500 mt-1 block font-semibold">
                  {errors.password.message}
                </span>
              )}
            </div>

            <div className="text-left">
              <Link
                className="text-xs font-semibold text-brand-primary hover:underline"
                to="/forgot-password"
              >
                نسيت كلمة المرور؟
              </Link>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-14 rounded-xl text-sm font-bold text-white bg-brand-primary transition-all shadow-xl shadow-brand-secondary/15 flex items-center justify-center cursor-pointer"
            >
              {isLoading ? (
                <Loading minimal={true} className="text-white mx-auto" />
              ) : (
                "تسجيل الدخول"
              )}
            </Button>
          </form>

          <div className="text-center pt-2">
            <p className="text-sm font-medium text-slate-900">
              ليس لديك حساب؟{" "}
              <Link
                className="font-semibold text-brand-primary hover:underline"
                to="/register"
              >
                إنشاء حساب جديد
              </Link>
            </p>
          </div>
        </div>

        {/* Footer Copyright */}
        <div className="mt-auto pt-8 text-center text-[11px] text-slate-900 font-semibold">
          © {new Date().getFullYear()} جميع الحقوق محفوظة لمنصة شحنتي
        </div>
      </div>

      {/* Split Screen Image side */}
      <div className="hidden md:block w-1/2 h-full relative bg-slate-900">
        <img
          aria-hidden="true"
          className="object-cover w-full h-full opacity-70 select-none pointer-events-none"
          src={coverImage}
          alt="Shuhnety Logistics split screen image"
        />
        {/* Overlays */}
        <div className="absolute inset-0 bg-gradient-to-tr from-brand-secondary/80 to-slate-900/50 mix-blend-multiply"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(235,106,29,0.15)_0%,transparent_60%)]"></div>

        {/* Floating Brand Text */}
        <div className="absolute bottom-10 right-10 left-20 text-white space-y-4">
          <h2 className="text-2xl font-bold leading-tight drop-shadow-md">
            طريقك الأسرع لتوصيل شحناتك بأمان وثقة
          </h2>
          <p className="text-slate-200/80 max-w-sm leading-relaxed">
            منصة شحنتي توفر لك البيئة الرقمية الأكثر كفاءة للتفاوض المباشر وتتبع
            شحنتك لحظة بلحظة.
          </p>
        </div>
      </div>
    </div>
  );
};
