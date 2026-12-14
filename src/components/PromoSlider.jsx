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
    sort: 1,
  },
  {
    id: 'hot-kitchen',
    tag: 'مطبخ يومي متجدد',
    title: 'مندي ومظبي ومدفون على أصوله',
    subtitle: 'أطباق طازجة تُحضّر بعناية وتصل ساخنة إلى باب منزلك أو استراحتك.',
    cta: 'تصفح المنيو',
    to: '#cat-chicken',
    image: '/log.jpg',
    sort: 2,
  },
]

function unwrapBanner(raw) {
  if (!raw || typeof raw !== 'object') return raw
  if (raw.data && typeof raw.data === 'object') {
    return { ...raw.data, ...raw, id: raw.id ?? raw.data.id }
  }
  return raw
}

function pickImageField(raw) {
  if (!raw || typeof raw !== 'object') return ''
  const candidates = [
    raw.image,
    raw.img,
    raw.url,
    raw.src,
    raw.cover,
    raw.bannerUrl,
    raw.banner_url,
    raw.imageUrl,
    raw.image_url,
    raw.photo,
  ]
  for (const c of candidates) {
    if (typeof c === 'string' && c.trim()) return c.trim()
  }
  return ''
}

function normalizeSlide(input, idx) {
  const raw = unwrapBanner(input)

  if (typeof raw === 'string' && raw.trim()) {
    return {
      id: `slide-${idx}`,
      tag: 'عرض مميز',
      title: 'مطاعم ومطابخ بيت الفخامة',
      subtitle: '',
      cta: 'اكتشف المزيد',
      to: '/buffets',
      image: raw.trim(),
      sort: idx + 1,
    }
  }
  if (!raw || typeof raw !== 'object') return null
  if (raw.active === false) return null

  const title = String(raw.title || raw.heading || raw.name || '').trim()
  const subtitle = String(
    raw.subtitle || raw.desc || raw.description || raw.text || ''
  ).trim()
  const tag = String(raw.tag || raw.badge || raw.label || 'عرض مميز').trim()
  const cta = String(raw.cta || raw.buttonText || 'اكتشف المزيد').trim()
  const image = pickImageField(raw)
  const link = String(raw.link || raw.to || raw.href || '').trim()
  const sort = Number(raw.sort ?? idx + 1) || idx + 1

  if (!title && !subtitle && !image) return null

  return {
    id: String(raw.id || `slide-${idx}`),
    tag,
    title,
    subtitle,
    cta,
    to: link || '/buffets',
    image,
    sort,
  }
}

export default function PromoSlider({ banners }) {
  const navigate = useNavigate()

  const slides = useMemo(() => {
    if (Array.isArray(banners) && banners.length) {
      const seenIds = new Set()
      const normalized = []
      banners.forEach((item, idx) => {
        const slide = normalizeSlide(item, idx)
        if (!slide) return
        if (seenIds.has(slide.id)) return
        seenIds.add(slide.id)
        normalized.push(slide)
      })
      if (normalized.length) {
        return normalized.sort((a, b) => (a.sort || 0) - (b.sort || 0))
      }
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

  const hasTextOverlay = Boolean(current.title || current.subtitle)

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
        className="group relative overflow-hidden rounded-2xl md:rounded-3xl border border-primary/40 bg-[#0d0d11] min-h-[156px] sm:min-h-[180px] md:min-h-[210px] flex items-end cursor-pointer shadow-[0_18px_45px_-24px_rgba(212,164,23,0.45)] transition hover:border-primary/70 active:scale-[0.99]"
      >
        {current.image ? (
          <img
            src={current.image}
            alt={current.title || 'بنر ترويجي'}
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-l from-[#1c1608] via-[#111116] to-[#08080a]" />
        )}

        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background: hasTextOverlay
              ? 'linear-gradient(180deg, rgba(8,8,10,0.08) 0%, rgba(8,8,10,0.25) 45%, rgba(8,8,10,0.88) 100%)'
              : 'linear-gradient(180deg, rgba(8,8,10,0.02) 0%, rgba(8,8,10,0.45) 100%)',
          }}
        />

        {slides.length > 1 && (
          <div className="absolute top-2.5 right-3 z-20 rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-300 backdrop-blur-sm tabular-nums">
            {index + 1} / {slides.length}
          </div>
        )}

        <div className="relative z-10 w-full p-3.5 sm:p-5 flex items-end justify-between gap-3">
          <div className="min-w-0 max-w-xl">
            {current.tag && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/45 bg-black/65 backdrop-blur-sm px-2.5 py-0.5 text-[10px] sm:text-[11px] font-black text-amber-300">
                <Sparkles size={11} />
                <span>{current.tag}</span>
              </span>
            )}

            {current.title && (
              <h3 className="font-display gold-text mt-1 text-base sm:text-xl md:text-2xl leading-snug drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] line-clamp-1">
                {current.title}
              </h3>
            )}

            {current.subtitle && (
              <p className="mt-0.5 text-[11.5px] sm:text-[12.5px] text-white/85 leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] line-clamp-1">
                {current.subtitle}
              </p>
            )}
          </div>

          <span className="shrink-0 inline-flex items-center gap-1 rounded-xl border border-amber-300/55 bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] px-3 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-[12px] font-black text-[#17130a] shadow-[0_8px_20px_-8px_rgba(212,164,23,0.9)]">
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
              className="grid absolute left-2.5 top-2.5 z-20 h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/65 text-white/85 hover:border-primary/50 hover:text-primary"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="الشريحة السابقة"
              className="grid absolute right-20 top-2.5 z-20 h-8 w-8 place-items-center rounded-full border border-white/20 bg-black/65 text-white/85 hover:border-primary/50 hover:text-primary"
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
