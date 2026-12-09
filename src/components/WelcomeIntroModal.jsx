import { useEffect, useState } from 'react'
import { Sparkles, ArrowLeft, UtensilsCrossed, Crown } from 'lucide-react'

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
        @keyframes vanJourney {
          0% {
            transform: translateX(135px);
            opacity: 0;
          }
          12% {
            opacity: 1;
          }
          88% {
            opacity: 1;
          }
          100% {
            transform: translateX(-135px);
            opacity: 0;
          }
        }
        @keyframes wheelRotate {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(-360deg); }
        }
        @keyframes stepWord1 {
          0%, 10% { opacity: 0; transform: scale(0.5); }
          15%, 36% { opacity: 1; transform: scale(1.05); }
          40%, 100% { opacity: 0.18; transform: scale(0.95); }
        }
        @keyframes stepWord2 {
          0%, 32% { opacity: 0; transform: scale(0.5); }
          38%, 60% { opacity: 1; transform: scale(1.06); }
          64%, 100% { opacity: 0.18; transform: scale(0.95); }
        }
        @keyframes stepWord3 {
          0%, 56% { opacity: 0; transform: scale(0.5); }
          62%, 82% { opacity: 1; transform: scale(1.08); }
          86%, 100% { opacity: 0.25; transform: scale(0.96); }
        }
        @keyframes stepWord4 {
          0%, 76% { opacity: 0; transform: scale(0.45); }
          82%, 100% { opacity: 1; transform: scale(1.1); }
        }
        .van-journey-anim {
          animation: vanJourney 6.5s ease-in-out infinite;
        }
        .wheel-rotate-anim {
          transform-box: fill-box;
          transform-origin: center;
          animation: wheelRotate 0.7s linear infinite;
        }
        .word-step-1 {
          animation: stepWord1 6.5s ease-in-out infinite;
        }
        .word-step-2 {
          animation: stepWord2 6.5s ease-in-out infinite;
        }
        .word-step-3 {
          animation: stepWord3 6.5s ease-in-out infinite;
        }
        .word-step-4 {
          animation: stepWord4 6.5s ease-in-out infinite;
        }
      `}</style>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0c0c10] p-5 sm:p-6 text-white shadow-[0_20px_70px_rgba(212,164,23,0.2)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative space-y-4 text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-[11px] font-bold text-amber-300">
            <Sparkles size={13} />
            <span>مطاعم ومطابخ بيت الفخامة • تشغيل وتطبيقات وتسويق</span>
          </div>

          {/* مشهد الرحلة من المطعم إلى باب البيت مع ظهور الكلمات تدريجياً */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-b from-[#1a140a] via-[#110f0c] to-[#09090c] px-3 pt-4 pb-2">
            {/* العبارات المتتابعة أثناء حركة السيارة */}
            <div className="mb-2 flex min-h-[44px] items-center justify-center gap-2 text-xl sm:text-2xl font-black">
              <span className="word-step-1 inline-block text-amber-200">اطلب</span>
              <span className="word-step-2 inline-block text-amber-300">ونوصلك</span>
              <span className="word-step-3 inline-block text-amber-400">لين</span>
              <span className="word-step-4 inline-block bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-transparent">
                بابك
              </span>
            </div>

            {/* رسم خطي للمطعم في اليمين والبيت والنخلة في اليسار + الفان المتحرك على الطريق */}
            <svg viewBox="0 0 380 135" className="w-full h-32">
              {/* مبنى المطعم في اليمين (رسم خطي ذهبي خفيف) */}
              <g stroke="rgba(251,191,36,0.45)" strokeWidth="1.4" fill="none">
                <rect x="275" y="22" width="82" height="72" rx="3" />
                <rect x="290" y="34" width="22" height="16" rx="1.5" />
                <rect x="322" y="34" width="22" height="16" rx="1.5" />
                <rect x="302" y="62" width="28" height="32" rx="1.5" />
                <line x1="275" y1="54" x2="357" y2="54" />
              </g>

              {/* بيت ونخلة في اليسار (رسم خطي ذهبي خفيف) */}
              <g stroke="rgba(251,191,36,0.45)" strokeWidth="1.4" fill="none">
                <rect x="46" y="42" width="66" height="52" rx="3" />
                <rect x="56" y="52" width="14" height="12" rx="1.5" />
                <rect x="86" y="52" width="14" height="12" rx="1.5" />
                <rect x="70" y="69" width="18" height="25" rx="1.5" />
                {/* جذع وسعف نخلة */}
                <path d="M 28 94 Q 24 66 26 44" />
                <path d="M 26 44 Q 12 36 6 44" />
                <path d="M 26 44 Q 16 28 24 22" />
                <path d="M 26 44 Q 36 28 44 36" />
                <path d="M 26 44 Q 40 40 44 50" />
              </g>

              {/* مسار الطريق الذهبي */}
              <rect x="0" y="94" width="380" height="7" rx="2" fill="#d97706" opacity="0.85" />
              <line
                x1="8"
                y1="97.5"
                x2="372"
                y2="97.5"
                stroke="#fef3c7"
                strokeWidth="1.2"
                strokeDasharray="8 10"
              />

              {/* سيارة التوصيل المتحركة على الطريق */}
              <g className="van-journey-anim">
                {/* ظل أسفل السيارة */}
                <ellipse cx="190" cy="96" rx="34" ry="3" fill="rgba(0,0,0,0.55)" />
                {/* جسم الفان */}
                <path
                  d="M 156 88 L 156 64 Q 156 59 162 59 L 204 59 Q 210 59 213 65 L 222 73 Q 225 76 225 81 L 225 88 Z"
                  fill="#9d174d"
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                />
                {/* نافذة أمامية */}
                <path
                  d="M 204 63 L 211 63 L 218 72 L 204 72 Z"
                  fill="#fef3c7"
                  opacity="0.85"
                />
                {/* شارة اسم المطعم على جانب السيارة */}
                <rect
                  x="163"
                  y="68"
                  width="35"
                  height="11"
                  rx="2.5"
                  fill="#120e08"
                  stroke="#fbbf24"
                  strokeWidth="0.9"
                />
                <text
                  x="180.5"
                  y="75.8"
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="5.4"
                  fontWeight="bold"
                >
                  بيت الفخامة
                </text>

                {/* العجلة الأمامية */}
                <g className="wheel-rotate-anim">
                  <circle cx="211" cy="89" r="6.5" fill="#111114" stroke="#fbbf24" strokeWidth="1.6" />
                  <line x1="211" y1="84.5" x2="211" y2="93.5" stroke="#fbbf24" strokeWidth="1" />
                  <line x1="206.5" y1="89" x2="215.5" y2="89" stroke="#fbbf24" strokeWidth="1" />
                </g>

                {/* العجلة الخلفية */}
                <g className="wheel-rotate-anim">
                  <circle cx="171" cy="89" r="6.5" fill="#111114" stroke="#fbbf24" strokeWidth="1.6" />
                  <line x1="171" y1="84.5" x2="171" y2="93.5" stroke="#fbbf24" strokeWidth="1" />
                  <line x1="166.5" y1="89" x2="175.5" y2="89" stroke="#fbbf24" strokeWidth="1" />
                </g>
              </g>
            </svg>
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
