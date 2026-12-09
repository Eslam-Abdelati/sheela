import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import Logo from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/utils/cn";
import { authService } from "@/services/authService";
import { toast } from "react-hot-toast";
import { Loading } from "@/components/ui/Loading";

export const ForgotPasswordPage = () => {
  const OTP_LENGTH = 6;
  const [step, setStep] = useState(1); // 1: Phone, 2: OTP, 3: New Password
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [timer, setTimer] = useState(0);
  const [userId, setUserId] = useState(null);

  const navigate = useNavigate();

  useEffect(() => {
    let interval = null;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleSendCode = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!phoneNumber) {
      newErrors.phoneNumber = "يرجى إدخال رقم الهاتف";
    } else if (!/^01[0125]\d{8}$/.test(phoneNumber)) {
      newErrors.phoneNumber = "رقم هاتف مصري غير صالح";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    try {
      await authService.forgotPassword(phoneNumber);
      setStep(2);
      setTimer(59);
      setErrors({});
      toast.success("تم إرسال رمز استعادة كلمة المرور إلى رقم هاتفك عبر الواتساب");
    } catch (error) {
      toast.error(error.message || "فشل إرسال رمز التحقق");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (element, index) => {
    const val = element.value.replace(/\D/g, "");
    if (element.value !== "" && !val) return;

    setOtp((prev) => prev.map((d, idx) => (idx === index ? val : d)));
    if (errors.otp) setErrors({});

    if (element.nextSibling && val !== "") {
      element.nextSibling.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;
    e.preventDefault();
    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((d, i) => (next[i] = d));
    setOtp(next);
    if (errors.otp) setErrors({});
    const inputs = e.currentTarget.parentElement.querySelectorAll("input");
    inputs[Math.min(pasted.length, OTP_LENGTH) - 1]?.focus();
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key === "Backspace") {
      if (otp[index] === "" && e.target.previousSibling) {
        e.target.previousSibling.focus();
      }
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const otpValue = otp.join("");

    if (otpValue.length < OTP_LENGTH) {
      toast.error("يرجى إدخال رمز التحقق كاملاً");
      setErrors({ otp: "يرجى إدخال رمز التحقق كاملاً" });
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.verifyResetCode(phoneNumber, otpValue);
      toast.success("تم التحقق من الرمز بنجاح");

      // Assuming res.data.id or res.id contains the userId
      const id = res?.data?.id || res?.id || res?.userId || res?.data?.userId;
      if (id) {
        setUserId(id);
      }

      setStep(3);
      setErrors({});
    } catch (error) {
      toast.error(error.message || "رمز التحقق غير صحيح");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();

    const newErrors = {};
    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{8,}$/;

    if (!passwordRegex.test(newPassword)) {
      newErrors.newPassword =
        "يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل، تشمل أرقاماً وحروفاً";
    }

    if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = "كلمات المرور غير متطابقة";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword({
        userId: userId, // Using the stored userId
        password: newPassword,
        confirm_password: confirmPassword,
      });
      toast.success("تم تغيير كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول.");
      setTimeout(() => navigate("/login"), 2000);
    } catch (error) {
      toast.error(error.message || "حدث خطأ، يرجى المحاولة مرة أخرى");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (timer > 0 || isLoading) return;
    setIsLoading(true);

    try {
      await authService.forgotPassword(phoneNumber);
      setTimer(59);
      toast.success("تم إعادة إرسال رمز التحقق إلى رقم هاتفك عبر الواتساب");
    } catch (error) {
      toast.error(error.message || "فشل إعادة إرسال الرمز");
    } finally {
      setIsLoading(false);
    }
  };

  // handleOtpChange removed since otp is now a single input field

  return (
    <div
      className="min-h-screen flex flex-col md:flex-row w-full h-screen overflow-hidden font-cairo bg-white"
      dir="rtl"
    >
      {/* Form inputs side */}
      <div className="w-full md:w-1/2 h-full flex flex-col justify-start md:justify-between p-6 sm:p-12 md:py-12 md:px-16 lg:py-16 lg:px-24 overflow-y-auto md:overflow-hidden bg-white">
        <div className="mb-4 flex items-center justify-center gap-4">
          <Logo className="w-40" />
        </div>

        {/* Form Wrapper */}
        <div className="mt-2 mb-8 md:my-auto max-w-sm w-full mx-auto space-y-8">
          {step === 1 && (
            <div className="space-y-6">
              <div className="space-y-3 flex flex-col items-center justify-center">
                <h1 className="text-2xl font-semibold text-slate-900">
                  نسيت كلمة المرور؟
                </h1>
                <p className="text-sm font-medium text-center">
                  أدخل رقم هاتفك وسنرسل لك رمزاً لإعادة تعيين كلمة
                  المرور عبر الواتساب.
                </p>
              </div>
              <form onSubmit={handleSendCode} className="space-y-5">
                <div className="space-y-1.5 text-sm">
                  <span className="text-slate-900 font-semibold block">
                    رقم الهاتف
                  </span>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => {
                      setPhoneNumber(e.target.value);
                      if (errors.phoneNumber) setErrors({});
                    }}
                    placeholder="01xxxxxxxxx"
                    className={cn(
                      "block w-full text-sm rounded-xl border focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary px-4 py-3.5 transition-all bg-slate-50/50 hover:bg-slate-50",
                      errors.phoneNumber ? "border-red-500" : "border-slate-200",
                    )}
                  />
                  {errors.phoneNumber && (
                    <span className="text-xs text-red-500 mt-1 block font-semibold">
                      {errors.phoneNumber}
                    </span>
                  )}
                </div>
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-14 rounded-xl text-sm font-bold text-white bg-brand-secondary hover:bg-black transition-all shadow-xl shadow-brand-secondary/15 flex items-center justify-center cursor-pointer"
                >
                  {isLoading ? (
                    <Loading minimal={true} className="text-white mx-auto" />
                  ) : (
                    "إرسال الرمز"
                  )}
                </Button>
              </form>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8">
              <div className="space-y-3 flex flex-col items-center justify-center">
                <h1 className="text-2xl font-semibold text-slate-900">
                  تأكيد رقم الهاتف
                </h1>
                <p className="text-sm font-medium leading-relaxed text-center">
                  أدخل الرمز المكون من 6 أرقام المرسل عبر الواتساب إلى: <br />
                  <span
                    className="block font-semibold text-brand-primary mt-1"
                    dir="ltr"
                  >
                    {phoneNumber}
                  </span>
                </p>
              </div>
              <form onSubmit={handleVerifyOtp} className="space-y-6">
                <div className="space-y-2">
                  <div className="grid grid-cols-6 gap-2 sm:gap-3 w-full" dir="ltr">
                    {otp.map((data, index) => (
                      <input
                        key={index}
                        type="text"
                        inputMode="numeric"
                        autoComplete={index === 0 ? "one-time-code" : "off"}
                        maxLength="1"
                        value={data}
                        onChange={(e) => handleOtpChange(e.target, index)}
                        onPaste={handleOtpPaste}
                        onKeyDown={(e) => handleOtpKeyDown(e, index)}
                        className={cn(
                          "w-full h-12 sm:h-14 text-center text-lg sm:text-xl font-black rounded-xl border focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary transition-all bg-slate-50/50 hover:bg-slate-50",
                          errors.otp
                            ? "border-red-500"
                            : data
                              ? "border-brand-primary bg-orange-50/10 text-brand-primary font-black"
                              : "border-slate-200",
                        )}
                      />
                    ))}
                  </div>
                  {errors.otp && (
                    <span className="text-xs text-red-500 mt-1 block font-semibold text-center">
                      {errors.otp}
                    </span>
                  )}
                </div>
                <div className="space-y-4">
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-14 rounded-xl text-sm font-bold text-white bg-brand-secondary hover:bg-black transition-all shadow-xl shadow-brand-secondary/15 flex items-center justify-center cursor-pointer"
                  >
                    {isLoading ? (
                      <Loading minimal={true} className="text-white mx-auto" />
                    ) : (
                      <span>تأكيد الرمز</span>
                    )}
                  </Button>
                  <div className="text-center pt-2">
                    {timer > 0 ? (
                      <p className="text-xs text-slate-900 font-semibold">
                        إعادة إرسال الرمز خلال {timer} ثانية
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={isLoading}
                        className="text-sm font-semibold text-brand-primary hover:underline transition-all cursor-pointer"
                      >
                        إعادة إرسال الرمز
                      </button>
                    )}
                  </div>
                </div>
              </form>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="space-y-3 flex flex-col items-center justify-center">
                <h1 className="text-2xl font-semibold text-slate-900">
                  كلمة مرور جديدة
                </h1>
                <p className="text-sm font-medium">
                  يرجى إدخال كلمة المرور الجديدة وتأكيدها.
                </p>
              </div>
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div className="space-y-1.5 text-sm relative">
                  <span className="text-slate-900 font-semibold block">
                    كلمة المرور الجديدة
                  </span>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (errors.newPassword) setErrors({});
                      }}
                      placeholder="••••••••"
                      className={cn(
                        "block w-full text-sm rounded-xl border focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary pr-4 pl-12 py-3.5 transition-all bg-slate-50/50 hover:bg-slate-50",
                        errors.newPassword
                          ? "border-red-500"
                          : "border-slate-200",
                      )}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  {errors.newPassword && (
                    <span className="text-xs text-red-500 mt-1 block font-semibold">
                      {errors.newPassword}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5 text-sm relative">
                  <span className="text-slate-900 font-semibold block">
                    تأكيد كلمة المرور
                  </span>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errors.confirmPassword) setErrors({});
                      }}
                      placeholder="••••••••"
                      className={cn(
                        "block w-full text-sm rounded-xl border focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary pr-4 pl-12 py-3.5 transition-all bg-slate-50/50 hover:bg-slate-50",
                        errors.confirmPassword
                          ? "border-red-500"
                          : "border-slate-200",
                      )}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-5 w-5" />
                      ) : (
                        <Eye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <span className="text-xs text-red-500 mt-1 block font-semibold">
                      {errors.confirmPassword}
                    </span>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-14 rounded-xl text-sm font-bold text-white bg-brand-secondary hover:bg-black transition-all shadow-xl shadow-brand-secondary/15 flex items-center justify-center cursor-pointer"
                >
                  {isLoading ? (
                    <Loading minimal={true} className="text-white mx-auto" />
                  ) : (
                    "حفظ كلمة المرور"
                  )}
                </Button>
              </form>
            </div>
          )}

          <div className="text-center pt-2 border-t border-slate-100 mt-6">
            <p className="text-sm font-medium text-slate-900">
              <Link
                className="font-semibold text-brand-primary hover:underline"
                to="/login"
              >
                العودة لتسجيل الدخول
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
          src="https://images.unsplash.com/photo-1555529902-5261145633bf?auto=format&fit=crop&q=80&w=1200"
          alt="Shuhnety Logistics split screen image"
        />
        {/* Overlays */}
        <div className="absolute inset-0 bg-gradient-to-tr from-brand-secondary/80 to-slate-900/50 mix-blend-multiply"></div>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(235,106,29,0.15)_0%,transparent_60%)]"></div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
