import { useEffect, useState } from 'react'
import { Sparkles, ArrowLeft, UtensilsCrossed, Crown, Car } from 'lucide-react'

const INTRO_SEEN_KEY = 'fakhama_intro_seen_session_v1'

export default function WelcomeIntroModal({
  forceShow = false,
  onStartMenu,
  onSelectCatering,
  onContactMarketing,
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (forceShow) {
      setOpen(true)
      return
    }
    try {
      const seen = sessionStorage.getItem(INTRO_SEEN_KEY)
      if (!seen) setOpen(true)
    } catch {
      setOpen(true)
    }
  }, [forceShow])

  const closeIntro = (action) => {
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, '1')
    } catch {
      // ignore storage errors
    }
    setOpen(false)
    if (typeof action === 'function') action()
  }

  if (!open) return null

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
    >
      <style>{`
        @keyframes roadDashMove {
          0% { stroke-dashoffset: 0; }
          100% { stroke-dashoffset: -48; }
        }
        @keyframes carCruiseTop {
          0% { transform: translateX(115%) translateY(0px); opacity: 0; }
          12% { opacity: 1; }
          50% { transform: translateX(0%) translateY(-2px); opacity: 1; }
          88% { opacity: 1; }
          100% { transform: translateX(-115%) translateY(0px); opacity: 0; }
        }
        @keyframes carCruiseBottom {
          0% { transform: translateX(-115%) translateY(0px); opacity: 0; }
          12% { opacity: 1; }
          50% { transform: translateX(0%) translateY(2px); opacity: 1; }
          88% { opacity: 1; }
          100% { transform: translateX(115%) translateY(0px); opacity: 0; }
        }
        @keyframes sloganZoomReveal {
          0% {
            transform: scale(0.32);
            opacity: 0;
            letter-spacing: -0.04em;
          }
          55% {
            transform: scale(1.08);
            opacity: 1;
            letter-spacing: 0.01em;
          }
          100% {
            transform: scale(1);
            opacity: 1;
            letter-spacing: 0.02em;
          }
        }
        .road-dash {
          stroke-dasharray: 10 14;
          animation: roadDashMove 1.4s linear infinite;
        }
        .car-top-anim {
          animation: carCruiseTop 5.2s ease-in-out infinite;
        }
        .car-bottom-anim {
          animation: carCruiseBottom 6.1s ease-in-out infinite;
          animation-delay: -2.1s;
        }
        .slogan-zoom-anim {
          animation: sloganZoomReveal 1.35s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0c0c10] p-5 sm:p-6 text-white shadow-[0_20px_70px_rgba(212,164,23,0.2)]">
        {/* إضاءة ذهبية خلفية */}
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative space-y-4 text-center">
          {/* شارة علوية */}
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-[11px] font-bold text-amber-300">
            <Sparkles size={13} />
            <span>مطاعم ومطابخ بيت الفخامة • تشغيل وتطبيقات وتسويق</span>
          </div>

          {/* مشهد الطرقات وسيارات التوصيل وعبارة "نوصلك وين ما كنت" */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-b from-[#14120d] via-[#0d0d11] to-[#09090c] px-3 py-4">
            {/* شبكة طرقات متحركة في الخلفية */}
            <svg
              viewBox="0 0 400 130"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
              preserveAspectRatio="none"
            >
              {/* طريق علوي منحني */}
              <path
                d="M -10 34 Q 130 18, 220 38 T 410 30"
                fill="none"
                stroke="rgba(251, 191, 36, 0.22)"
                strokeWidth="14"
              />
              <path
                d="M -10 34 Q 130 18, 220 38 T 410 30"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.5"
                className="road-dash"
              />

              {/* طريق سفلي متقاطع */}
              <path
                d="M -10 98 Q 160 114, 260 92 T 410 102"
                fill="none"
                stroke="rgba(251, 191, 36, 0.2)"
                strokeWidth="14"
              />
              <path
                d="M -10 98 Q 160 114, 260 92 T 410 102"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.5"
                className="road-dash"
              />

              {/* مسار رابط */}
              <path
                d="M 110 26 Q 200 66, 295 96"
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="8"
              />
            </svg>

            {/* سيارة توصيل مسار علوي بشعار المطعم */}
            <div className="car-top-anim relative z-10 flex justify-center">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-[#17130a]/95 px-2.5 py-1 shadow-[0_0_18px_rgba(251,191,36,0.28)]">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[#140f04]">
                  <Car size={12} />
                </span>
                <span className="text-[10px] font-extrabold text-amber-300">
                  بيت الفخامة
                </span>
              </div>
            </div>

            {/* العبارة الرئيسية التي تبدأ صغيرة وتكبر تدريجياً */}
            <div className="relative z-20 my-2.5 flex min-h-[54px] items-center justify-center">
              <p className="slogan-zoom-anim bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-xl sm:text-2xl font-black text-transparent drop-shadow-[0_4px_18px_rgba(251,191,36,0.35)]">
                نوصلك وين ما كنت
              </p>
            </div>

            {/* سيارة توصيل مسار سفلي بشعار المطعم */}
            <div className="car-bottom-anim relative z-10 flex justify-center">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/45 bg-[#141109]/95 px-2.5 py-1 shadow-[0_0_16px_rgba(251,191,36,0.22)]">
                <span className="text-[10px] font-extrabold text-amber-200">
                  بيت الفخامة • توصيل سريع
                </span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[#140f04]">
                  <Car size={12} />
                </span>
              </div>
            </div>
          </div>

          {/* وصف مختصر يربط الضيافة بالتشغيل والتسويق */}
          <p className="text-xs leading-relaxed text-white/75">
            سفر ملكية، بوفيهات مفتوحة، وطلبات يومية تصل لبابك — ضمن منظومة تشغيل
            وتطوير منصات وترويج رقمي تصنع حضوراً قوياً للمشاريع.
          </p>

          {/* أزرار الأقسام */}
          <div className="grid grid-cols-2 gap-2.5 text-right">
            <button
              type="button"
              onClick={() => closeIntro(onSelectCatering)}
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-amber-400/40 hover:bg-amber-400/10"
            >
              <Crown size={17} className="shrink-0 text-amber-300" />
              <div>
                <div className="text-[11.5px] font-bold text-white">بوفيه وسفر ملكية</div>
                <div className="text-[10px] text-white/50">ولائم ومناسبات</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => closeIntro(onStartMenu)}
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-amber-400/40 hover:bg-amber-400/10"
            >
              <UtensilsCrossed size={17} className="shrink-0 text-amber-300" />
              <div>
                <div className="text-[11.5px] font-bold text-white">المنيو والطلبات</div>
                <div className="text-[10px] text-white/50">توصيل سريع</div>
              </div>
            </button>
          </div>

          {/* الزر الأساسي */}
          <button
            type="button"
            onClick={() => closeIntro(onStartMenu)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-amber-500 to-amber-300 py-3 text-sm font-extrabold text-black transition hover:brightness-105"
          >
            <span>ادخل للتطبيق الآن</span>
            <ArrowLeft size={16} />
          </button>

          {/* سطر جذب العملاء للشغل والتسويق */}
          <div className="border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={() => closeIntro(onContactMarketing)}
              className="text-[11px] text-white/60 transition hover:text-amber-300"
            >
              صاحب مطعم أو مشروع وتريد تطبيق طلبات وتسويق يجيب عملاء؟{' '}
              <span className="font-bold underline decoration-amber-400/60">تواصل معنا</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
