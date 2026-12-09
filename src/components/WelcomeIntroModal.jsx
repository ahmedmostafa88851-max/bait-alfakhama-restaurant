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
        @keyframes fleetPanMotion {
          0% {
            transform: scale(1.08) translate3d(-14px, 4px, 0);
          }
          50% {
            transform: scale(1.14) translate3d(14px, -4px, 0);
          }
          100% {
            transform: scale(1.08) translate3d(-14px, 4px, 0);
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
        .fleet-pan-anim {
          animation: fleetPanMotion 9s ease-in-out infinite;
          will-change: transform;
        }
        .hello-phrase-anim {
          animation: helloStage 6.5s ease-in-out infinite;
        }
        .slogan-grow-anim {
          animation: sloganGrowStage 6.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
      `}</style>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0c0c10] p-5 sm:p-6 text-white shadow-[0_20px_70px_rgba(212,164,23,0.2)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative space-y-4 text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-[11px] font-bold text-amber-300">
            <Sparkles size={13} />
            <span>مطاعم ومطابخ بيت الفخامة • تشغيل وتطبيقات وتسويق</span>
          </div>

          {/* مشهد السيارات الحقيقي المتحرك + مرحبا ثم "اطلب ونوصلك وين ما كنت" */}
          <div className="relative h-44 w-full overflow-hidden rounded-2xl border border-amber-400/30 bg-[#09090c]">
            <img
              src={FLEET_SCENE_IMAGE}
              alt="سيارات التوصيل أمام مطاعم ومطابخ بيت الفخامة"
              className="fleet-pan-anim h-full w-full object-cover"
            />

            {/* طبقة تظليل ذهبية-سوداء لوضوح النص وحفظ فخامة الصورة */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/35" />

            <div className="relative z-10 flex h-full flex-col items-center justify-end px-3 pb-3.5 text-center">
              <div className="relative flex min-h-[44px] w-full items-center justify-center">
                <span className="hello-phrase-anim absolute text-2xl font-black text-amber-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                  مرحبا
                </span>
                <span className="slogan-grow-anim bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-lg sm:text-xl font-black text-transparent drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)]">
                  اطلب ونوصلك وين ما كنت
                </span>
              </div>
              <span className="mt-1 rounded-full border border-amber-400/25 bg-black/55 px-2.5 py-0.5 text-[10px] font-bold text-amber-200/90">
                توصيل سريع ومنظم أمام وخلف الكواليس
              </span>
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
