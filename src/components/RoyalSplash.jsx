import { useEffect, useMemo, useState } from 'react'
import { BRAND, customLogo } from '../constants'
import { useSettings } from '../hooks/useSite'

const STORAGE_KEY = 'fakhama_royal_splash_seen_v5'

const FALLBACK_CANDIDATES = [
  '/log.jpg',
  '/fakhama_emblem.png',
  '/logo.png',
  '/logo.jpg',
  '/hero-facade.png',
]

export default function RoyalSplash({ onFinish }) {
  const { settings } = useSettings()
  const [visible, setVisible] = useState(false)
  const [closing, setClosing] = useState(false)
  const [candidateIndex, setCandidateIndex] = useState(0)
  const [loaded, setLoaded] = useState(false)

  const candidates = useMemo(() => {
    const rawList = [
      '/log.jpg',
      typeof customLogo === 'function' ? customLogo(settings) : customLogo,
      settings?.logo,
      settings?.logoUrl,
      ...FALLBACK_CANDIDATES,
    ]
    const cleaned = rawList
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)
    return Array.from(new Set(cleaned))
  }, [settings])

  useEffect(() => {
    setCandidateIndex(0)
    setLoaded(false)
  }, [candidates])

  const currentLogoSrc = candidates[candidateIndex] || ''

  useEffect(() => {
    try {
      const seen = sessionStorage.getItem(STORAGE_KEY)
      if (seen) {
        onFinish?.()
        return
      }
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // استمرار آمن لو sessionStorage غير متاح
    }

    setVisible(true)

    const fadeTimer = setTimeout(() => {
      setClosing(true)
    }, 1700)

    const endTimer = setTimeout(() => {
      setVisible(false)
      onFinish?.()
    }, 2150)

    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(endTimer)
    }
  }, [onFinish])

  const handleImageError = () => {
    setLoaded(false)
    setCandidateIndex((prev) => prev + 1)
  }

  const handleImageLoad = () => {
    setLoaded(true)
  }

  const handleSkip = () => {
    setClosing(true)
    setTimeout(() => {
      setVisible(false)
      onFinish?.()
    }, 200)
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label={settings?.restaurantName || BRAND.name}
      className={`fixed inset-0 z-[999] flex flex-col items-center justify-center bg-[#060608] px-6 text-center transition-opacity duration-400 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <style>{`
        @keyframes royalHeartbeat {
          0%, 100% {
            transform: scale(1);
            filter: drop-shadow(0 0 18px rgba(212, 164, 23, 0.35));
          }
          18% {
            transform: scale(1.08);
            filter: drop-shadow(0 0 34px rgba(246, 227, 166, 0.72));
          }
          32% {
            transform: scale(0.99);
            filter: drop-shadow(0 0 16px rgba(212, 164, 23, 0.30));
          }
          48% {
            transform: scale(1.06);
            filter: drop-shadow(0 0 28px rgba(212, 164, 23, 0.60));
          }
          68% {
            transform: scale(1);
            filter: drop-shadow(0 0 18px rgba(212, 164, 23, 0.35));
          }
        }
        .royal-heartbeat {
          animation: royalHeartbeat 1.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
          will-change: transform, filter;
        }
      `}</style>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-64 w-64 rounded-full bg-amber-500/12 blur-3xl"
      />

      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 left-5 rounded-full border border-primary/35 bg-white/[0.04] px-3.5 py-1.5 text-[11px] font-bold text-amber-200/85 backdrop-blur-sm transition hover:border-primary/70 hover:text-amber-300 active:scale-95"
      >
        تخطي
      </button>

      <div className="relative flex flex-col items-center">
        <div className="royal-heartbeat relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border border-primary/50 bg-gradient-to-br from-[#2a2109] via-[#141108] to-[#09090b] p-1.5 overflow-hidden">
          {currentLogoSrc ? (
            <img
              src={currentLogoSrc}
              alt={settings?.restaurantName || BRAND.name}
              loading="eager"
              decoding="sync"
              onLoad={handleImageLoad}
              onError={handleImageError}
              className={`h-full w-full rounded-full object-cover transition-opacity duration-200 ${
                loaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : null}

          {!loaded && (
            <span className="font-display text-3xl font-black text-amber-300">
              {BRAND.name?.slice(0, 1) || 'ب'}
            </span>
          )}
        </div>

        <h1 className="font-display gold-text mt-5 text-2xl sm:text-3xl tracking-wide">
          {settings?.restaurantName || BRAND.name}
        </h1>
      </div>
    </div>
  )
    }
