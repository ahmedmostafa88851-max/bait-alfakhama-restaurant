import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import SmartImage from './SmartImage'

const FALLBACK_BANNERS = [
  {
    id: 'fallback-buffet',
    title: 'البوفيهات المفتوحة',
    subtitle: 'بوفيه مفتوح كامل لمناسباتك وولائمك',
    cta: 'احجز بوفيهك الآن',
    type: 'buffet',
  },
  {
    id: 'fallback-royal',
    title: 'السفر الملكية',
    subtitle: 'سفر ملكي فاخر للأعراس والولائم',
    cta: 'احجز سفرتك الملكية',
    type: 'royal',
  },
]

const clamp = (n, min, max) => Math.min(max, Math.max(min, n))

function textScrim(b) {
  const raw = Number(b?.overlay)
  const overlay = Number.isFinite(raw) ? clamp(raw, 0, 85) : 42
  const a = overlay / 100
  return {
    overlay,
    style: {
      background: `linear-gradient(to left, rgba(6,6,9,${a.toFixed(2)}) 0%, rgba(6,6,9,${(a * 0.72).toFixed(2)}) 42%, rgba(6,6,9,${(a * 0.34).toFixed(2)}) 66%, rgba(6,6,9,0) 88%)`,
    },
  }
}

export default function PromoSlider({ banners }) {
  const slides = banners && banners.length ? banners : FALLBACK_BANNERS
  const [index, setIndex] = useState(0)
  const [brokenMap, setBrokenMap] = useState({})
  const navigate = useNavigate()
  const timer = useRef(null)

  useEffect(() => {
    if (index > slides.length - 1) setIndex(0)
  }, [slides.length, index])

  useEffect(() => {
    if (slides.length <= 1) return
    if (timer.current) clearInterval(timer.current)
    timer.current = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length)
    }, 5500)
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [slides.length, index])

  const go = useCallback(
    (dir) => {
      setIndex((i) => (i + dir + slides.length) % slides.length)
    },
    [slides.length],
  )

  const onCta = useCallback(
    (b) => {
      if (b.type === 'menu') {
        window.dispatchEvent(new CustomEvent('fakhama-jump-cat', { detail: 'chicken' }))
      } else {
        navigate(`/booking?type=${b.type || 'buffet'}`)
      }
    },
    [navigate],
  )

  const markImageBroken = useCallback((key) => {
    setBrokenMap((prev) => (prev[key] ? prev : { ...prev, [key]: true }))
  }, [])

  return (
    <div className="relative overflow-hidden rounded-3xl border border-primary/25 bg-[#0e0e12] h-[232px] md:h-[300px] shadow-[0_24px_60px_-38px_rgba(212,164,23,0.7)]">
      {slides.map((b, i) => {
        const slideKey = String(b?.id || i)
        const cleanImage = typeof b?.image === 'string' ? b.image.trim() : ''
        const showImage = Boolean(cleanImage) && !brokenMap[slideKey]
        const { style: scrimStyle } = textScrim(b)

        return (
          <div
            key={slideKey}
            className={`absolute inset-0 transition-opacity duration-500 ${
              i === index ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-[#23200f] via-[#141319] to-[#0b0b0e]">
              {showImage && (
                <div
                  className="h-full w-full"
                  onError={() => markImageBroken(slideKey)}
                >
                  <SmartImage
                    src={cleanImage}
                    alt={b.title || ''}
                    className="h-full w-full object-cover object-center brightness-[1.14] saturate-[1.1] contrast-[1.02]"
                  />
                </div>
              )}
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[76%]" style={scrimStyle} />

            <div className="relative h-full flex items-end justify-start p-3 md:p-5">
              <div className="max-w-[17rem] md:max-w-sm">
                <h3 className="font-display text-[18px] md:text-2xl gold-text leading-tight drop-shadow-[0_2px_7px_rgba(0,0,0,0.95)]">
                  {b.title}
                </h3>
                <p className="text-[11.5px] md:text-[13px] text-white/90 mt-1 mb-2.5 leading-snug [text-shadow:0_1px_7px_rgba(0,0,0,0.95)]">
                  {b.subtitle}
                </p>
                <button
                  type="button"
                  onClick={() => onCta(b)}
                  className="btn-gold px-3.5 py-1.5 text-[11.5px] md:text-[12.5px]"
                >
                  {b.cta || 'اطلب الآن'}
                </button>
              </div>
            </div>
          </div>
        )
      })}

      {slides.length > 1 && (
        <>
          <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
            <button
              type="button"
              onClick={() => go(-1)}
              className="h-8 w-8 grid place-items-center rounded-full bg-black/45 border border-white/20 text-white/85"
              aria-label="السابق"
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="h-8 w-8 grid place-items-center rounded-full bg-black/45 border border-white/20 text-white/85"
              aria-label="التالي"
            >
              <ChevronLeft size={16} />
            </button>
          </div>

          <div className="absolute top-4 right-3 flex items-center gap-1.5 z-10" dir="ltr">
            {slides.map((_, i) => (
              <button
                type="button"
                key={i}
                onClick={() => setIndex(i)}
                aria-label={`شريحة ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? 'w-6 bg-primary' : 'w-1.5 bg-white/55'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
                       }
