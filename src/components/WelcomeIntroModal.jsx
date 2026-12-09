import { useEffect, useState } from 'react'
import { Sparkles, ArrowLeft, UtensilsCrossed, Crown } from 'lucide-react'

const INTRO_SEEN_KEY = 'fakhama_intro_seen_session_v1'

function DeliveryCar({ label = 'بيت الفخامة', reverse = false }) {
  return (
    <div
      className={`inline-flex items-center rounded-2xl border border-amber-400/50 bg-gradient-to-b from-[#231d10] to-[#110e08] px-3 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.65),0_0_16px_rgba(251,191,36,0.22)] ${
        reverse ? 'flex-row-reverse' : 'flex-row'
      }`}
    >
      {/* هيكل السيارة الواقعي المبسط */}
      <div className="relative flex items-end gap-1">
        {/* كشاف أمامي */}
        <span
          className={`h-2 w-2 rounded-full bg-amber-200 shadow-[0_0_8px_#fde68a] self-center ${
            reverse ? 'order-last mr-1' : 'order-first ml-1'
          }`}
        />

        {/* جسم السيارة وكابينة السائق */}
        <div className="relative flex flex-col items-center">
          {/* سقف وزجاج السيارة */}
          <div className="h-2.5 w-11 rounded-t-lg border border-amber-300/35 bg-gradient-to-r from-amber-300/20 via-amber-200/35 to-amber-300/20" />
          {/* هيكل السيارة وعليه شعار/اسم المطعم */}
          <div className="flex h-5 w-16 items-center justify-center rounded-md border border-amber-400/60 bg-[#181308] px-1">
            <span className="truncate text-[8.5px] font-black tracking-tight text-amber-300">
              {label}
            </span>
          </div>
          {/* العجلتان المتحركتان */}
          <div className="mt-0.5 flex w-12 justify-between px-0.5">
            <span className="wheel-spin flex h-2.5 w-2.5 items-center justify-center rounded-full border border-amber-300/80 bg-[#09090b]">
              <span className="h-0.5 w-full bg-amber-300/70" />
            </span>
            <span className="wheel-spin flex h-2.5 w-2.5 items-center justify-center rounded-full border border-amber-300/80 bg-[#09090b]">
              <span className="h-0.5 w-full bg-amber-300/70" />
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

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
        @keyframes wheelSpin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes carCruiseTop {
          0% { transform: translateX(118%); opacity: 0; }
          12% { opacity: 1; }
          50% { transform: translateX(0%); opacity: 1; }
          88% { opacity: 1; }
          100% { transform: translateX(-118%); opacity: 0; }
        }
        @keyframes carCruiseBottom {
          0% { transform: translateX(-118%); opacity: 0; }
          12% { opacity: 1; }
          50% { transform: translateX(0%); opacity: 1; }
          88% { opacity: 1; }
          100% { transform: translateX(118%); opacity: 0; }
        }
        @keyframes sloganZoomReveal {
          0% {
            transform: scale(0.28);
            opacity: 0;
          }
          55% {
            transform: scale(1.08);
            opacity: 1;
          }
          100% {
            transform: scale(1);
            opacity: 1;
          }
        }
        .road-dash {
          stroke-dasharray: 10 14;
          animation: roadDashMove 1.3s linear infinite;
        }
        .wheel-spin {
          animation: wheelSpin 0.75s linear infinite;
        }
        .car-top-anim {
          animation: carCruiseTop 5.4s ease-in-out infinite;
        }
        .car-bottom-anim {
          animation: carCruiseBottom 6.2s ease-in-out infinite;
          animation-delay: -2.2s;
        }
        .slogan-zoom-anim {
          animation: sloganZoomReveal 1.4s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0c0c10] p-5 sm:p-6 text-white shadow-[0_20px_70px_rgba(212,164,23,0.2)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-48 w-48 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative space-y-4 text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-[11px] font-bold text-amber-300">
            <Sparkles size={13} />
            <span>مطاعم ومطابخ بيت الفخامة • تشغيل وتطبيقات وتسويق</span>
          </div>

          {/* مشهد الطرقات والسيارات وعبارة "نوصلك وين ما كنت" */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-b from-[#15120c] via-[#0c0c10] to-[#09090c] px-3 py-4">
            <svg
              viewBox="0 0 400 140"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-60"
              preserveAspectRatio="none"
            >
              <path
                d="M -10 34 Q 130 20, 220 36 T 410 32"
                fill="none"
                stroke="rgba(255, 255, 255, 0.09)"
                strokeWidth="18"
              />
              <path
                d="M -10 34 Q 130 20, 220 36 T 410 32"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="1.5"
                className="road-dash"
              />

              <path
                d="M -10 106 Q 160 120, 260 100 T 410 108"
                fill="none"
                stroke="rgba(255, 255, 255, 0.09)"
                strokeWidth="18"
              />
              <path
                d="M -10 106 Q 160 120, 260 100 T 410 108"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="1.5"
                className="road-dash"
              />
            </svg>

            {/* سيارة المسار العلوي */}
            <div className="car-top-anim relative z-10 flex justify-center">
              <DeliveryCar label="بيت الفخامة" />
            </div>

            {/* العبارة التي تبدأ صغيرة وتكبر */}
            <div className="relative z-20 my-2.5 flex min-h-[56px] items-center justify-center">
              <p className="slogan-zoom-anim bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-xl sm:text-2xl font-black text-transparent drop-shadow-[0_4px_18px_rgba(251,191,36,0.35)]">
                نوصلك وين ما كنت
              </p>
            </div>

            {/* سيارة المسار السفلي */}
            <div className="car-bottom-anim relative z-10 flex justify-center">
              <DeliveryCar label="بيت الفخامة • توصيل" reverse />
            </div>
          </div>

          <p className="text-xs leading-relaxed text-white/75">
            سفر ملكية، بوفيهات مفتوحة، وطلبات يومية تصل لبابك — ضمن منظومة تشغيل
            وتطوير منصات وترويج رقمي تصنع حضوراً قوياً للمشاريع.
          </p>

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

          <button
            type="button"
            onClick={() => closeIntro(onStartMenu)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-amber-500 to-amber-300 py-3 text-sm font-extrabold text-black transition hover:brightness-105"
          >
            <span>ادخل للتطبيق الآن</span>
            <ArrowLeft size={16} />
          </button>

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
