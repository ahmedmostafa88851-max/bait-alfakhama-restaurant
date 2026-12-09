import { useEffect, useState } from 'react'
import { Sparkles, ArrowLeft, UtensilsCrossed, Crown, Navigation } from 'lucide-react'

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
        @keyframes welcomeWordAnim {
          0% {
            opacity: 0;
            transform: scale(0.65);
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
        @keyframes deliverySloganAnim {
          0%, 30% {
            opacity: 0;
            transform: scale(0.35);
          }
          45%, 60% {
            opacity: 1;
            transform: scale(1.08);
          }
          68%, 100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes routeLineFlow {
          0% {
            stroke-dashoffset: 0;
          }
          100% {
            stroke-dashoffset: -44;
          }
        }
        .welcome-word-anim {
          animation: welcomeWordAnim 5.5s ease-in-out infinite;
        }
        .delivery-slogan-anim {
          animation: deliverySloganAnim 5.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        .route-line-flow {
          stroke-dasharray: 8 10;
          animation: routeLineFlow 1.5s linear infinite;
        }
      `}</style>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0c0c10] p-5 sm:p-6 text-white shadow-[0_20px_70px_rgba(212,164,23,0.2)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative space-y-4 text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-[11px] font-bold text-amber-300">
            <Sparkles size={13} />
            <span>مطاعم ومطابخ بيت الفخامة • تشغيل وتطبيقات وتسويق</span>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-b from-[#19140a] via-[#100e0b] to-[#09090c] px-4 py-5">
            <svg
              viewBox="0 0 360 44"
              className="pointer-events-none mx-auto mb-2 h-6 w-full opacity-75"
            >
              <line
                x1="16"
                y1="22"
                x2="344"
                y2="22"
                stroke="#f59e0b"
                strokeWidth="2"
                className="route-line-flow"
              />
              <circle cx="16" cy="22" r="4" fill="#fbbf24" />
              <circle cx="344" cy="22" r="4" fill="#fde68a" />
            </svg>

            <div className="relative flex min-h-[52px] items-center justify-center">
              <span className="welcome-word-anim absolute text-2xl sm:text-3xl font-black text-amber-200">
                مرحبا
              </span>
              <span className="delivery-slogan-anim bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-xl sm:text-2xl font-black text-transparent drop-shadow-[0_4px_18px_rgba(251,191,36,0.35)]">
                اطلب ونوصلك وين ما كنت
              </span>
            </div>

            <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-200/80">
              <Navigation size={12} className="text-amber-400" />
              <span>توصيل سريع ومنظم لبوفيهاتك وطلباتك في تبوك</span>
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
