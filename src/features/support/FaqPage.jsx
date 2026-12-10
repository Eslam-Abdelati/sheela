import { useState } from "react";
import { Link } from "react-router-dom";
import {
  HelpCircle,
  ChevronDown,
  Truck,
  Box,
  CreditCard,
  Search,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { SimpleFooter } from "@/components/SimpleFooter";
import { PublicNavbar } from "@/components/PublicNavbar";

const FAQ_CATEGORIES = [
  { id: "general", label: "عام", icon: HelpCircle },
  { id: "drivers", label: "الكباتن", icon: Truck },
  { id: "merchants", label: "العملاء", icon: Box },
  { id: "payments", label: "الدفع والتحصيل", icon: CreditCard },
];

const FAQS = [
  {
    category: "general",
    question: "ما هي منصة شحنتي وكيف تعمل؟",
    answer:
      "تربط شحنتي أصحاب الشحنات بالكباتن وشركات النقل عبر عروض أسعار تنافسية، مع إمكانية مقارنة السعر والتقييم ومتابعة حالة الشحنة حتى التسليم.",
  },
  {
    category: "merchants",
    question: "كيف أبدأ كعميل أو صاحب بضاعة؟",
    answer:
      "أنشئ حساباً، ثم أضف تفاصيل شحنتك (نوع البضاعة، الوزن، ونقطتي الانطلاق والتسليم). ستصلك عروض أسعار من الكباتن المتاحين لتختار العرض الأنسب لك.",
  },
  {
    category: "drivers",
    question: "ما متطلبات التسجيل ككابتن؟",
    answer:
      "يلزم وجود رخصة قيادة سارية، أوراق المركبة، وبطاقة الرقم القومي. يراجع فريق المنصة جميع طلبات التسجيل قبل تفعيل الحساب.",
  },
  {
    category: "payments",
    question: "كيف تتم عمليات الدفع وتوثيق الحقوق؟",
    answer:
      "توثّق المنصة تفاصيل العرض المتفق عليه لكل شحنة، وتدعم خيارات الدفع النقدي والمحافظ الإلكترونية والبطاقات البنكية بما يحفظ حق العميل والكابتن.",
  },
  {
    category: "general",
    question: "هل يمكن تتبع الشحنة أثناء التوصيل؟",
    answer:
      "نعم، يمكنك متابعة مراحل الشحنة من صفحة التتبع باستخدام رقم الشحنة منذ قبول العرض وحتى تأكيد التسليم.",
  },
  {
    category: "drivers",
    question: "هل أوقات العمل مرنة للكباتن؟",
    answer:
      "نعم، يختار الكابتن الشحنات التي تناسب مساره ووقته ويقدّم عرضه بالسعر المناسب له دون التزام بساعات ثابتة.",
  },
];

export const FaqPage = () => {
  const [openIndex, setOpenIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  const filteredFaqs = FAQS.filter(
    (faq) =>
      (activeCategory === "all" || faq.category === activeCategory) &&
      (faq.question.includes(searchQuery.trim()) ||
        faq.answer.includes(searchQuery.trim())),
  );

  return (
    <div
      className="min-h-screen bg-[#faf8f5] font-cairo text-start"
      dir="rtl"
    >
      <PublicNavbar />

      {/* Header Section */}
      <header className="bg-[#18181b] py-16 sm:py-20 border-b border-zinc-800">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h1 className="text-2xl sm:text-4xl leading-[1.35] !font-semibold text-white">
            الأسئلة الشائعة
          </h1>
          <p className="text-zinc-400 text-sm sm:text-base font-normal leading-[1.7]">
            إجابات واضحة حول إنشاء الشحنات، التسجيل ككابتن، الدفع، وتتبع الطلبات.
          </p>

          {/* Search Input */}
          <div className="relative max-w-lg mx-auto pt-2">
            <Search
              className="absolute start-4 top-1/2 -translate-y-1/2 mt-1 h-4 w-4 text-zinc-400 pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث في الأسئلة"
              className="w-full h-12 bg-white rounded-[10px] ps-11 pe-4 text-sm font-normal text-zinc-900 placeholder:text-zinc-400 outline-none focus:ring-2 focus:ring-brand-primary/40 transition-shadow duration-150"
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-10">
        <section className="bg-white rounded-2xl border border-zinc-300/80 shadow-[0_2px_8px_rgba(0,0,0,0.04)] overflow-hidden">
          {/* Category Filter Bar */}
          <div className="px-5 py-4 bg-zinc-100/80 border-b border-zinc-200/80 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={cn(
                "px-3.5 h-9 rounded-lg text-[13px] font-medium border transition-colors duration-150 cursor-pointer",
                activeCategory === "all"
                  ? "bg-zinc-900 border-zinc-900 text-white"
                  : "bg-white border-zinc-200/90 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900",
              )}
            >
              الكل
            </button>
            {FAQ_CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg text-[13px] font-medium border transition-colors duration-150 cursor-pointer",
                    isSelected
                      ? "bg-zinc-900 border-zinc-900 text-white"
                      : "bg-white border-zinc-200/90 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900",
                  )}
                >
                  <cat.icon className="h-4 w-4" strokeWidth={1.5} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* FAQ Accordion List */}
          <div className="divide-y divide-zinc-100">
            {filteredFaqs.length > 0 ? (
              filteredFaqs.map((faq, index) => {
                const isOpen = openIndex === index;
                return (
                  <div key={faq.question} className="px-5 sm:px-6">
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? -1 : index)}
                      className="w-full flex items-center justify-between gap-4 py-4 text-start cursor-pointer group"
                    >
                      <span
                        className={cn(
                          "text-sm sm:text-base font-medium leading-[1.5] transition-colors duration-150",
                          isOpen
                            ? "text-brand-primary"
                            : "text-zinc-900 group-hover:text-brand-primary",
                        )}
                      >
                        {faq.question}
                      </span>
                      <span
                        className={cn(
                          "h-8 w-8 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150",
                          isOpen
                            ? "bg-brand-primary/10 text-brand-primary"
                            : "bg-zinc-100 text-zinc-500",
                        )}
                      >
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 transition-transform duration-150",
                            isOpen && "rotate-180",
                          )}
                          strokeWidth={1.5}
                        />
                      </span>
                    </button>

                    {isOpen && (
                      <div className="pb-5 pt-0.5 pe-2">
                        <p className="text-sm font-normal text-zinc-600 leading-[1.75]">
                          {faq.answer}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="py-14 px-6 text-center space-y-2">
                <HelpCircle
                  className="h-8 w-8 text-zinc-300 mx-auto"
                  strokeWidth={1.5}
                />
                <h2 className="text-sm !font-semibold text-zinc-900">
                  لا توجد نتائج مطابقة
                </h2>
                <p className="text-[13px] font-normal text-zinc-500">
                  جرّب البحث بكلمة أخرى أو اختيار تصنيف مختلف
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Contact CTA Card */}
        <section className="bg-[#18181b] border border-zinc-800 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5 text-white">
          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-[10px] bg-white/[0.06] border border-white/10 text-brand-primary flex items-center justify-center shrink-0">
              <MessageSquare className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg !font-semibold text-white">
                لم تجد إجابة لسؤالك؟
              </h2>
              <p className="text-sm font-normal text-zinc-400">
                تواصل مع فريق الدعم الفني وسنرد عليك خلال ساعات العمل
              </p>
            </div>
          </div>

          <Link
            to="/contact"
            className="inline-flex items-center justify-center h-10 px-5 rounded-[10px] bg-brand-primary hover:bg-[#e54900] text-white text-sm font-medium transition-colors duration-150 active:scale-[0.98] shrink-0 w-full sm:w-auto"
          >
            تواصل معنا
          </Link>
        </section>
      </main>

      <SimpleFooter />
    </div>
  );
};
