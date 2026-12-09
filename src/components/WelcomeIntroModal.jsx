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
        @keyframes vanMoveToHouse {
          0% {
            transform: translateX(135px);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          78% {
            transform: translateX(-82px);
            opacity: 1;
          }
          100% {
            transform: translateX(-82px);
            opacity: 1;
          }
        }
        @keyframes wheelRoll {
          0% {
            transform: rotate(0deg);
          }
          78% {
            transform: rotate(-720deg);
          }
          100% {
            transform: rotate(-720deg);
          }
        }
        @keyframes wordOtlob {
          0%, 8% { opacity: 0; transform: translateX(40px) scale(0.8); }
          14%, 26% { opacity: 1; transform: translateX(0px) scale(1.05); }
          34%, 100% { opacity: 0; transform: translateX(-90px) scale(0.95); }
        }
        @keyframes wordWanosalak {
          0%, 28% { opacity: 0; transform: translateX(60px) scale(0.8); }
          36%, 48% { opacity: 1; transform: translateX(0px) scale(1.05); }
          56%, 100% { opacity: 0; transform: translateX(-90px) scale(0.95); }
        }
        @keyframes wordLeen {
          0%, 50% { opacity: 0; transform: translateX(60px) scale(0.8); }
          58%, 70% { opacity: 1; transform: translateX(0px) scale(1.05); }
          76%, 100% { opacity: 0; transform: translateX(-70px) scale(0.95); }
        }
        @keyframes wordBabak {
          0%, 72% { opacity: 0; transform: translateX(45px) scale(0.75); }
          82%, 100% { opacity: 1; transform: translateX(0px) scale(1.08); }
        }
        .van-journey-sequence {
          animation: vanMoveToHouse 9.5s cubic-bezier(0.25, 0.1, 0.25, 1) infinite;
          will-change: transform;
        }
        .wheel-roll-sequence {
          transform-box: fill-box;
          transform-origin: center;
          animation: wheelRoll 9.5s linear infinite;
        }
        .w-otlob {
          animation: wordOtlob 9.5s ease-in-out infinite;
        }
        .w-wanosalak {
          animation: wordWanosalak 9.5s ease-in-out infinite;
        }
        .w-leen {
          animation: wordLeen 9.5s ease-in-out infinite;
        }
        .w-babak {
          animation: wordBabak 9.5s ease-out infinite;
        }
      `}</style>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0c0c10] p-5 sm:p-6 text-white shadow-[0_20px_70px_rgba(212,164,23,0.2)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative space-y-4 text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-[11px] font-bold text-amber-300">
            <Sparkles size={13} />
            <span>مطاعم ومطابخ بيت الفخامة • تشغيل وتطبيقات وتسويق</span>
          </div>

          {/* مشهد الرحلة بنفس التسلسل: اطلب -> ونوصلك -> لين -> بابك */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-b from-[#2b1414] via-[#180d0e] to-[#0d090a] px-3 pt-4 pb-2">
            <div className="relative mb-1 flex min-h-[46px] w-full items-center justify-center overflow-hidden">
              <span className="w-otlob absolute text-2xl sm:text-3xl font-black text-amber-100">
                اطلب
              </span>
              <span className="w-wanosalak absolute text-2xl sm:text-3xl font-black text-amber-200">
                ونوصلك
              </span>
              <span className="w-leen absolute text-2xl sm:text-3xl font-black text-amber-300">
                لين
              </span>
              <span className="w-babak absolute bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-2xl sm:text-3xl font-black text-transparent">
                بابك
              </span>
            </div>

            <svg viewBox="0 0 380 140" className="h-36 w-full">
              {/* مبنى المطعم برسم خطي ذهبي/أبيض في اليمين */}
              <g stroke="rgba(255,248,225,0.65)" strokeWidth="1.3" fill="none">
                <rect x="275" y="18" width="84" height="78" rx="3" />
                <rect x="288" y="28" width="22" height="14" rx="1.5" />
                <rect x="320" y="28" width="24" height="14" rx="1.5" />
                <rect x="288" y="48" width="22" height="12" rx="1.5" />
                <rect x="320" y="48" width="24" height="12" rx="1.5" />
                <rect x="303" y="68" width="26" height="28" rx="1.5" />
                <line x1="275" y1="64" x2="359" y2="64" />
              </g>

              {/* بيت ونخلة برسم خطي في اليسار */}
              <g stroke="rgba(255,248,225,0.72)" strokeWidth="1.4" fill="none">
                <rect x="52" y="38" width="68" height="58" rx="3" />
                <rect x="64" y="48" width="14" height="12" rx="1.5" />
                <rect x="92" y="48" width="14" height="12" rx="1.5" />
                <path d="M 78 96 L 78 72 Q 78 66 86 66 Q 94 66 94 72 L 94 96 Z" />
                {/* جذع وسعف النخلة */}
                <path d="M 32 96 Q 28 66 30 42" />
                <path d="M 30 42 Q 14 34 8 44" />
                <path d="M 30 42 Q 18 26 26 20" />
                <path d="M 30 42 Q 40 24 48 34" />
                <path d="M 30 42 Q 44 38 48 48" />
              </g>

              {/* مسار الطريق */}
              <rect x="0" y="96" width="380" height="8" rx="2" fill="#d97706" />

              {/* فان التوصيل المتحرك */}
              <g className="van-journey-sequence">
                <ellipse cx="190" cy="99" rx="44" ry="3.2" fill="rgba(0,0,0,0.5)" />
                {/* جسم الفان */}
                <path
                  d="M 142 90 L 142 63 Q 142 57 148 57 L 214 57 Q 221 57 225 64 L 236 74 Q 239 77 239 82 L 239 90 Z"
                  fill="#9d174d"
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                />
                {/* الزجاج الأمامي */}
                <path
                  d="M 215 61 L 222 61 L 231 73 L 215 73 Z"
                  fill="#fef3c7"
                  opacity="0.88"
                />
                {/* نافذة جانبية */}
                <rect
                  x="194"
                  y="62"
                  width="15"
                  height="10"
                  rx="2"
                  fill="#fef3c7"
                  opacity="0.45"
                />
                {/* شعار/اسم المطعم على الفان */}
                <rect
                  x="150"
                  y="67"
                  width="39"
                  height="12"
                  rx="2.5"
                  fill="#140f08"
                  stroke="#fbbf24"
                  strokeWidth="0.9"
                />
                <text
                  x="169.5"
                  y="75.5"
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="5.5"
                  fontWeight="bold"
                >
                  بيت الفخامة
                </text>

                {/* العجلة الأمامية */}
                <g className="wheel-roll-sequence">
                  <circle cx="222" cy="91" r="6.8" fill="#111114" stroke="#fbbf24" strokeWidth="1.6" />
                  <line x1="222" y1="86" x2="222" y2="96" stroke="#fbbf24" strokeWidth="1" />
                  <line x1="217" y1="91" x2="227" y2="91" stroke="#fbbf24" strokeWidth="1" />
                </g>

                {/* العجلة الخلفية */}
                <g className="wheel-roll-sequence">
                  <circle cx="161" cy="91" r="6.8" fill="#111114" stroke="#fbbf24" strokeWidth="1.6" />
                  <line x1="161" y1="86" x2="161" y2="96" stroke="#fbbf24" strokeWidth="1" />
                  <line x1="156" y1="91" x2="166" y2="91" stroke="#fbbf24" strokeWidth="1" />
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
