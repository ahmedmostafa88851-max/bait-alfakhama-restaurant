// PromoSlider.jsx
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Sparkles, ArrowUpLeft } from 'lucide-react'

const FALLBACK_SLIDES = [
  {
    id: 'royal-buffets',
    tag: 'ولائم وبوفيهات',
    title: 'بوفيهات وسفر ملكية تناسب ضيوفك',
    subtitle: 'تجهيز متكامل وسخانات تحافظ على حرارة الطعام بأعلى مستوى من الضيافة.',
    cta: 'احسب الباقة',
    to: '/buffets',
    image: '/hero-facade.png',
  },
  {
    id: 'hot-kitchen',
    tag: 'مطبخ يومي متجدد',
    title: 'مندي ومظبي ومدفون على أصوله',
    subtitle: 'أطباق طازجة تُحضّر بعناية وتصل ساخنة إلى باب منزلك أو استراحتك.',
    cta: 'تصفح المنيو',
    to: '#cat-chicken',
    image: '/log.jpg',
  },
]

function normalizeSlide(raw, idx) {
  if (!raw || typeof raw !== 'object') return null
  const title = String(raw.title || raw.heading || raw.name || '').trim()
  const subtitle = String(
    raw.subtitle || raw.desc || raw.description || raw.text || ''
  ).trim()
  const tag = String(raw.tag || raw.badge || raw.label || 'عرض مميز').trim()
  const cta = String(raw.cta || raw.buttonText || 'اكتشف المزيد').trim()
  const image = String(raw.image || raw.img || raw.url || '').trim()
  const link = String(raw.link || raw.to || raw.href || '').trim()

  if (!title && !subtitle && !image) return null

  return {
    id: raw.id || `slide-${idx}`,
    tag,
    title: title || 'مطاعم ومطابخ بيت الفخامة',
    subtitle,
    cta,
    to: link || '/buffets',
    image,
  }
}

export default function PromoSlider({ banners }) {
  const navigate = useNavigate()
  const slides = useMemo(() => {
    if (Array.isArray(banners) && banners.length) {
      const normalized = banners.map(normalizeSlide).filter(Boolean)
      if (normalized.length) return normalized
    }
    return FALLBACK_SLIDES
  }, [banners])

  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const touchStartX = useRef(null)

  useEffect(() => {
    if (index >= slides.length) setIndex(0)
  }, [index, slides.length])

  useEffect(() => {
    if (paused || slides.length <= 1) return
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length)
    }, 4500)
    return () => window.clearInterval(timer)
  }, [paused, slides.length])

  const current = slides[index] || slides[0]

  const handleGo = (target) => {
    if (!target) return
    if (target.startsWith('#')) {
      const el = document.getElementById(target.slice(1))
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
    }
    if (target.startsWith('http')) {
      window.open(target, '_blank', 'noopener,noreferrer')
      return
    }
    navigate(target)
  }

  const prevSlide = (e) => {
    e?.stopPropagation()
    setIndex((prev) => (prev - 1 + slides.length) % slides.length)
  }

  const nextSlide = (e) => {
    e?.stopPropagation()
    setIndex((prev) => (prev + 1) % slides.length)
  }

  const onTouchStart = (e) => {
    touchStartX.current = e.touches?.[0]?.clientX ?? null
    setPaused(true)
  }

  const onTouchEnd = (e) => {
    const startX = touchStartX.current
    const endX = e.changedTouches?.[0]?.clientX ?? null
    touchStartX.current = null
    setPaused(false)
    if (startX === null || endX === null) return
    const diff = endX - startX
    if (Math.abs(diff) > 35) {
      if (diff > 0) setIndex((prev) => (prev - 1 + slides.length) % slides.length)
      else setIndex((prev) => (prev + 1) % slides.length)
    }
  }

  if (!current) return null

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className="relative select-none"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => handleGo(current.to)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleGo(current.to)
          }
        }}
        className="group relative overflow-hidden rounded-2xl md:rounded-3xl border border-primary/35 bg-gradient-to-l from-[#181308] via-[#0d0d11] to-[#08080a] p-4 sm:p-5 md:p-6 min-h-[132px] sm:min-h-[146px] flex items-center justify-between gap-4 cursor-pointer shadow-[0_18px_45px_-24px_rgba(212,164,23,0.45)] transition hover:border-primary/60 active:scale-[0.99]"
      >
        {current.image && (
          <>
            <img
              src={current.image}
              alt={current.title}
              className="absolute inset-0 h-full w-full object-cover opacity-25 group-hover:opacity-35 transition-opacity duration-500"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(8,8,10,0.45) 0%, rgba(12,12,16,0.86) 45%, rgba(22,17,7,0.96) 100%)',
              }}
            />
          </>
        )}

        <div className="relative z-10 max-w-xl min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black text-amber-300">
            <Sparkles size={11} />
            <span>{current.tag}</span>
          </span>

          <h3 className="font-display gold-text mt-1.5 text-base sm:text-lg md:text-2xl leading-snug line-clamp-1">
            {current.title}
          </h3>

          {current.subtitle && (
            <p className="mt-1 text-[11.5px] sm:text-[12.5px] text-white/75 leading-relaxed line-clamp-2">
              {current.subtitle}
            </p>
          )}
        </div>

        <div className="relative z-10 shrink-0 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-xl border border-amber-300/50 bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] px-3 py-2 text-[11.5px] sm:text-[12.5px] font-black text-[#17130a] shadow-[0_8px_20px_-8px_rgba(212,164,23,0.85)] group-hover:brightness-105">
            <span>{current.cta}</span>
            <ArrowUpLeft size={14} strokeWidth={2.6} />
          </span>
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="الشريحة التالية"
              className="hidden sm:grid absolute left-2.5 top-1/2 -translate-y-1/2 z-20 h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/60 text-white/80 hover:border-primary/50 hover:text-primary"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="الشريحة السابقة"
              className="hidden sm:grid absolute right-2.5 top-1/2 -translate-y-1/2 z-20 h-8 w-8 place-items-center rounded-full border border-white/15 bg-black/60 text-white/80 hover:border-primary/50 hover:text-primary"
            >
              <ChevronRight size={16} />
            </button>
          </>
        )}
      </div>

      {slides.length > 1 && (
        <div className="mt-2 flex items-center justify-center gap-1.5">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`الانتقال إلى الشريحة ${i + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                i === index
                  ? 'w-6 bg-gradient-to-l from-[#f6e3a6] to-[#dcae2e]'
                  : 'w-2 bg-white/20 hover:bg-white/40'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  )
}
