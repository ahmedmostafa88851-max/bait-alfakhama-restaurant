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
        @keyframes vanForwardOnly {
          0% {
            transform: translateX(-165px);
            opacity: 0;
          }
          12% {
            opacity: 1;
          }
          88% {
            opacity: 1;
          }
          100% {
            transform: translateX(165px);
            opacity: 0;
          }
        }
        @keyframes wheelForward {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes helloStage {
          0% { opacity: 0; transform: scale(0.55); }
          12%, 28% { opacity: 1; transform: scale(1.06); }
          35%, 100% { opacity: 0; transform: scale(0.9); }
        }
        @keyframes mainPhraseStage {
          0%, 30% { opacity: 0; transform: scale(0.35); }
          44%, 58% { opacity: 1; transform: scale(1.08); }
          66%, 100% { opacity: 1; transform: scale(1); }
        }
        .van-forward-anim {
          animation: vanForwardOnly 6.8s linear infinite;
        }
        .wheel-forward-anim {
          transform-box: fill-box;
          transform-origin: center;
          animation: wheelForward 0.65s linear infinite;
        }
        .hello-phrase-anim {
          animation: helloStage 6.8s ease-in-out infinite;
        }
        .main-phrase-anim {
          animation: mainPhraseStage 6.8s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
      `}</style>

      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-[#0c0c10] p-5 sm:p-6 text-white shadow-[0_20px_70px_rgba(212,164,23,0.2)]">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-52 w-52 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl" />

        <div className="relative space-y-4 text-center">
          <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3.5 py-1 text-[11px] font-bold text-amber-300">
            <Sparkles size={13} />
            <span>مطاعم ومطابخ بيت الفخامة • تشغيل وتطبيقات وتسويق</span>
          </div>

          {/* مشهد السيارة الأطول المتحركة للأمام + مرحبا ثم "اطلب ونوصلك وين ما كنت" */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-b from-[#1a140a] via-[#110f0c] to-[#09090c] px-3 pt-4 pb-2">
            <div className="relative mb-2 flex min-h-[46px] items-center justify-center">
              <span className="hello-phrase-anim absolute text-xl sm:text-2xl font-black text-amber-200">
                مرحبا
              </span>
              <span className="main-phrase-anim bg-gradient-to-l from-amber-200 via-amber-400 to-yellow-200 bg-clip-text text-lg sm:text-xl font-black text-transparent drop-shadow-[0_4px_16px_rgba(251,191,36,0.3)]">
                اطلب ونوصلك وين ما كنت
              </span>
            </div>

            <svg viewBox="0 0 380 135" className="w-full h-32">
              {/* مبنى في اليمين برسم خطي ذهبي */}
              <g stroke="rgba(251,191,36,0.45)" strokeWidth="1.4" fill="none">
                <rect x="282" y="24" width="76" height="70" rx="3" />
                <rect x="295" y="36" width="20" height="15" rx="1.5" />
                <rect x="325" y="36" width="20" height="15" rx="1.5" />
                <rect x="306" y="62" width="26" height="32" rx="1.5" />
                <line x1="282" y1="54" x2="358" y2="54" />
              </g>

              {/* بيت ونخلة في اليسار برسم خطي ذهبي */}
              <g stroke="rgba(251,191,36,0.45)" strokeWidth="1.4" fill="none">
                <rect x="46" y="42" width="64" height="52" rx="3" />
                <rect x="55" y="52" width="14" height="12" rx="1.5" />
                <rect x="84" y="52" width="14" height="12" rx="1.5" />
                <rect x="69" y="69" width="18" height="25" rx="1.5" />
                <path d="M 28 94 Q 24 66 26 44" />
                <path d="M 26 44 Q 12 36 6 44" />
                <path d="M 26 44 Q 16 28 24 22" />
                <path d="M 26 44 Q 36 28 44 36" />
                <path d="M 26 44 Q 40 40 44 50" />
              </g>

              {/* مسار الطريق */}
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

              {/* سيارة الفان الأطول المتجهة للأمام (نحو اليمين) */}
              <g className="van-forward-anim">
                <ellipse cx="190" cy="96" rx="44" ry="3.2" fill="rgba(0,0,0,0.55)" />
                {/* جسم الفان الطويل */}
                <path
                  d="M 142 88 L 142 62 Q 142 57 148 57 L 214 57 Q 221 57 225 64 L 236 73 Q 239 76 239 81 L 239 88 Z"
                  fill="#9d174d"
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                />
                {/* الزجاج الأمامي */}
                <path
                  d="M 215 61 L 222 61 L 231 72 L 215 72 Z"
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
                {/* شارة اسم المطعم على السيارة */}
                <rect
                  x="150"
                  y="66"
                  width="39"
                  height="12"
                  rx="2.5"
                  fill="#120e08"
                  stroke="#fbbf24"
                  strokeWidth="0.9"
                />
                <text
                  x="169.5"
                  y="74.5"
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="5.6"
                  fontWeight="bold"
                >
                  بيت الفخامة
                </text>

                {/* العجلة الأمامية */}
                <g className="wheel-forward-anim">
                  <circle cx="222" cy="89" r="6.8" fill="#111114" stroke="#fbbf24" strokeWidth="1.6" />
                  <line x1="222" y1="84" x2="222" y2="94" stroke="#fbbf24" strokeWidth="1" />
                  <line x1="217" y1="89" x2="227" y2="89" stroke="#fbbf24" strokeWidth="1" />
                </g>

                {/* العجلة الخلفية */}
                <g className="wheel-forward-anim">
                  <circle cx="161" cy="89" r="6.8" fill="#111114" stroke="#fbbf24" strokeWidth="1.6" />
                  <line x1="161" y1="84" x2="161" y2="94" stroke="#fbbf24" strokeWidth="1" />
                  <line x1="156" y1="89" x2="166" y2="89" stroke="#fbbf24" strokeWidth="1" />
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
