import { useState } from "react";
import { Mail, Phone, Clock, AlertCircle, CheckCircle2 } from "lucide-react";
import { SimpleFooter } from "@/components/SimpleFooter";
import { PublicNavbar } from "@/components/PublicNavbar";
import { authService } from "@/services/authService";
import { Loading } from "@/components/ui/Loading";

export const ContactPage = () => {
  const [formStatus, setFormStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    subject: "general",
    message: "",
  });

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      await authService.submitContact(formData);
      setFormStatus("success");
      setFormData({
        full_name: "",
        email: "",
        subject: "general",
        message: "",
      });
      setTimeout(() => setFormStatus(null), 8000);
    } catch (error) {
      setErrorMessage(
        error.message || "تعذّر إرسال الرسالة، يرجى المحاولة مرة أخرى",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const contactInfo = [
    {
      title: "البريد الإلكتروني",
      info: "noreplymailer4@gmail.com",
      href: "mailto:noreplymailer4@gmail.com",
      icon: Mail,
    },
    {
      title: "الهاتف",
      info: "+20 120 872 3809",
      href: "tel:+201208723809",
      icon: Phone,
    },
  ];

  return (
    <div
      className="min-h-screen bg-[#faf8f5] font-cairo text-start"
      dir="rtl"
    >
      <PublicNavbar />

      {/* Header Section */}
      <header className="bg-[#18181b] py-16 sm:py-20 border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-4">
          <h1 className="text-2xl sm:text-4xl leading-[1.35] !font-semibold text-white">
            تواصل مع فريق شحنتي
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base font-normal max-w-xl mx-auto leading-[1.7]">
            أرسل استفسارك أو ملاحظتك حول الشحنات والخدمات، وسيرد عليك فريق الدعم خلال ساعات العمل.
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Contact Info Column */}
          <aside className="lg:col-span-1 space-y-4">
            {contactInfo.map((item) => (
              <a
                key={item.title}
                href={item.href}
                className="block bg-white p-5 rounded-2xl border border-zinc-300/80 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:border-zinc-400/80 transition-colors duration-150 space-y-3"
              >
                <div className="h-10 w-10 rounded-[10px] bg-zinc-100 border border-zinc-200/80 text-brand-primary flex items-center justify-center">
                  <item.icon className="h-5 w-5" strokeWidth={1.5} />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm !font-semibold text-zinc-900">
                    {item.title}
                  </h2>
                  <p className="text-sm font-normal text-zinc-600 tabular-nums">
                    <bdi dir="ltr">{item.info}</bdi>
                  </p>
                </div>
              </a>
            ))}

            {/* Working Hours Card */}
            <div className="bg-[#18181b] border border-zinc-800 p-5 rounded-2xl text-white space-y-4">
              <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
                <Clock className="h-4 w-4 text-brand-primary shrink-0" strokeWidth={1.5} />
                <h2 className="text-sm !font-semibold text-white">ساعات العمل</h2>
              </div>
              <div className="space-y-2.5 text-[13px]">
                <div className="flex justify-between items-center text-zinc-400">
                  <span>الأحد – الخميس</span>
                  <span className="text-zinc-100 font-medium tabular-nums">
                    9 ص – 6 م
                  </span>
                </div>
                <div className="flex justify-between items-center text-zinc-400">
                  <span>الجمعة والسبت</span>
                  <span className="text-orange-300 font-medium">عطلة أسبوعية</span>
                </div>
              </div>
            </div>
          </aside>

          {/* Contact Form Card */}
          <section className="lg:col-span-2 bg-white rounded-2xl border border-zinc-300/80 shadow-[0_2px_8px_rgba(0,0,0,0.04)] overflow-hidden">
            <div className="px-6 py-4 bg-zinc-100/80 border-b border-zinc-200/80">
              <h2 className="text-base !font-semibold text-zinc-900">
                أرسل رسالة
              </h2>
              <p className="text-[13px] font-normal text-zinc-600 mt-0.5">
                نرد على الرسائل خلال أقل من 12 ساعة عمل
              </p>
            </div>

            <div className="p-6 sm:p-8">
              {formStatus === "success" ? (
                <div className="bg-emerald-50/80 border border-emerald-200/80 p-8 rounded-xl text-center space-y-3">
                  <div className="h-12 w-12 bg-emerald-600 rounded-xl flex items-center justify-center text-white mx-auto">
                    <CheckCircle2 className="h-6 w-6" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-lg !font-semibold text-emerald-950">
                    تم إرسال رسالتك
                  </h3>
                  <p className="text-sm font-normal text-emerald-800 leading-[1.6]">
                    شكراً لتواصلك مع شحنتي، سيتواصل معك فريق الدعم قريباً.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="grid grid-cols-1 md:grid-cols-2 gap-5"
                >
                  {errorMessage && (
                    <div className="md:col-span-2 bg-red-50 border border-red-200/80 p-3.5 rounded-xl flex items-start gap-2.5 text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                      <p className="text-[13px] font-medium">{errorMessage}</p>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label
                      htmlFor="full_name"
                      className="text-[13px] font-medium text-zinc-700 block"
                    >
                      الاسم بالكامل
                    </label>
                    <input
                      id="full_name"
                      type="text"
                      required
                      value={formData.full_name}
                      onChange={handleInputChange}
                      placeholder="الاسم الكامل"
                      className="w-full h-11 bg-zinc-50 border border-zinc-200/90 rounded-[10px] px-3.5 text-sm font-normal text-zinc-900 placeholder:text-zinc-400 outline-none focus:bg-white focus:border-zinc-400 transition-colors duration-150"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="email"
                      className="text-[13px] font-medium text-zinc-700 block"
                    >
                      البريد الإلكتروني
                    </label>
                    <input
                      id="email"
                      type="email"
                      dir="ltr"
                      required
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="email@example.com"
                      className="w-full h-11 bg-zinc-50 border border-zinc-200/90 rounded-[10px] px-3.5 text-sm font-normal text-zinc-900 placeholder:text-zinc-400 outline-none focus:bg-white focus:border-zinc-400 transition-colors duration-150 text-end"
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1.5">
                    <label
                      htmlFor="subject"
                      className="text-[13px] font-medium text-zinc-700 block"
                    >
                      الموضوع
                    </label>
                    <select
                      id="subject"
                      value={formData.subject}
                      onChange={handleInputChange}
                      className="w-full h-11 bg-zinc-50 border border-zinc-200/90 rounded-[10px] px-3.5 text-sm font-normal text-zinc-900 outline-none focus:bg-white focus:border-zinc-400 transition-colors duration-150 cursor-pointer"
                    >
                      <option value="general">استفسار عام</option>
                      <option value="technical">مشكلة تقنية</option>
                      <option value="partner">شريك نقل (كابتن أو شركة)</option>
                      <option value="complaint">بلاغ عن شحنة</option>
                      <option value="other">أخرى</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-1.5">
                    <label
                      htmlFor="message"
                      className="text-[13px] font-medium text-zinc-700 block"
                    >
                      الرسالة
                    </label>
                    <textarea
                      id="message"
                      required
                      rows={5}
                      value={formData.message}
                      onChange={handleInputChange}
                      placeholder="اكتب استفسارك بالتفصيل"
                      className="w-full bg-zinc-50 border border-zinc-200/90 rounded-xl p-3.5 text-sm font-normal text-zinc-900 placeholder:text-zinc-400 outline-none focus:bg-white focus:border-zinc-400 transition-colors duration-150 resize-none leading-[1.6]"
                    />
                  </div>

                  <div className="md:col-span-2 pt-1">
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full sm:w-auto sm:min-w-[180px] h-11 px-6 rounded-[10px] bg-brand-primary hover:bg-[#e54900] disabled:opacity-60 text-white text-sm font-medium flex items-center justify-center transition-colors duration-150 active:scale-[0.98] cursor-pointer"
                    >
                      {isLoading ? (
                        <Loading minimal={true} className="text-white" />
                      ) : (
                        "إرسال الرسالة"
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>
        </div>
      </main>

      <SimpleFooter />
    </div>
  );
};
