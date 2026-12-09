import { useEffect, useState } from 'react'
import { Sparkles, ArrowLeft, UtensilsCrossed, Crown } from 'lucide-react'

const INTRO_SEEN_KEY = 'fakhama_intro_seen_session_v1'
const FLEET_SCENE_IMAGE = 'https://i.ibb.co/Q7cSsFHC/33dba570-f3bc-11f1-807b-9be9dcbace9b-1.png'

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
        @keyframes carDriveAcross {
          0% {
            transform: translateX(130px);
            opacity: 0;
          }
          12% {
            opacity: 1;
          }
          88% {
            opacity: 1;
          }
          100% {
            transform: translateX(-130px);
            opacity: 0;
          }
        }
        @keyframes wheelTurn {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(-360deg);
          }
        }
        @keyframes helloStage {
          0% {
            opacity: 0;
            transform: scale(0.6);
          }
          12%, 28% {
            opacity: 1;
            transform: scale(1.06);
          }
          36%, 100% {
            opacity: 0;
            transform: scale(0.92);
          }
        }
        @keyframes sloganGrowStage {
          0%, 32% {
            opacity: 0;
            transform: scale(0.35);
          }
          46%, 62% {
            opacity: 1;
            transform: scale(1.08);
          }
          70%, 100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        .car-drive-anim {
          animation: carDriveAcross 6.2s linear infinite;
          will-change: transform;
        }
        .wheel-turn-anim {
          transform-box: fill-box;
          transform-origin: center;
          animation: wheelTurn 0.65s linear infinite;
        }
        .hello-phrase-anim {
          animation: helloStage 6.2s ease-in-out infinite;
        }
        .slogan-grow-anim {
          animation: sloganGrowStage 6.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
      `}</style>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0c0c10] p-5 sm:p-6 text-white shadow-[0_20px_70px_rgba(212,164,23,0.2)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative space-y-4 text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-[11px] font-bold text-amber-300">
            <Sparkles size={13} />
            <span>مطاعم ومطابخ بيت الفخامة • تشغيل وتطبيقات وتسويق</span>
          </div>

          {/* خلفية ثابتة للمطعم والسيارات + سيارة متحركة في المسار + العبارة */}
          <div className="relative h-48 w-full overflow-hidden rounded-2xl border border-amber-400/30 bg-[#09090c]">
            {/* الصورة ثابتة بدون تحريك */}
            <img
              src={FLEET_SCENE_IMAGE}
              alt="سيارات التوصيل أمام مطاعم ومطابخ بيت الفخامة"
              className="h-full w-full object-cover"
            />

            {/* طبقة تدرج خفيفة */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/30" />

            {/* العبارة في الأعلى */}
            <div className="relative z-10 flex flex-col items-center pt-3 px-3 text-center">
              <div className="relative flex min-h-[38px] w-full items-center justify-center">
                <span className="hello-phrase-anim absolute text-xl font-black text-amber-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
                  مرحبا
                </span>
                <span className="slogan-grow-anim bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-base sm:text-lg font-black text-transparent drop-shadow-[0_4px_14px_rgba(0,0,0,0.95)]">
                  اطلب ونوصلك وين ما كنت
                </span>
              </div>
            </div>

            {/* السيارة المتحركة في الأسفل على مسار واضح */}
            <div className="pointer-events-none absolute inset-x-0 bottom-2 z-20 flex items-center justify-center">
              <svg viewBox="0 0 360 54" className="h-12 w-full">
                <g className="car-drive-anim">
                  <ellipse cx="180" cy="46" rx="34" ry="3.5" fill="rgba(0,0,0,0.65)" />
                  <path
                    d="M 146 40 L 146 20 Q 146 15 152 15 L 194 15 Q 200 15 203 21 L 214 29 Q 217 32 217 36 L 217 40 Z"
                    fill="#18130a"
                    stroke="#fbbf24"
                    strokeWidth="1.6"
                  />
                  <path
                    d="M 195 19 L 201 19 L 209 28 L 195 28 Z"
                    fill="#fef3c7"
                    opacity="0.85"
                  />
                  <rect
                    x="152"
                    y="22"
                    width="36"
                    height="11"
                    rx="2.5"
                    fill="#0d0b07"
                    stroke="#fbbf24"
                    strokeWidth="0.9"
                  />
                  <text
                    x="170"
                    y="29.8"
                    textAnchor="middle"
                    fill="#fbbf24"
                    fontSize="5.4"
                    fontWeight="bold"
                  >
                    بيت الفخامة
                  </text>
                  <g className="wheel-turn-anim">
                    <circle cx="201" cy="41" r="6" fill="#09090b" stroke="#fbbf24" strokeWidth="1.6" />
                    <line x1="201" y1="36.5" x2="201" y2="45.5" stroke="#fbbf24" strokeWidth="1" />
                    <line x1="196.5" y1="41" x2="205.5" y2="41" stroke="#fbbf24" strokeWidth="1" />
                  </g>
                  <g className="wheel-turn-anim">
                    <circle cx="160" cy="41" r="6" fill="#09090b" stroke="#fbbf24" strokeWidth="1.6" />
                    <line x1="160" y1="36.5" x2="160" y2="45.5" stroke="#fbbf24" strokeWidth="1" />
                    <line x1="155.5" y1="41" x2="164.5" y2="41" stroke="#fbbf24" strokeWidth="1" />
                  </g>
                </g>
              </svg>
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
