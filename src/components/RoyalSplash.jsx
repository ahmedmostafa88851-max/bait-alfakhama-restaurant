
import { useEffect, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { BRAND, customLogo } from '../constants'
import { useSettings } from '../hooks/useSite'
import LogoMark from './LogoMark'
import SmartImage from './SmartImage'

const STORAGE_KEY = 'fakhama_royal_splash_seen_v1'

export default function RoyalSplash({ onFinish }) {
  const { settings } = useSettings()
  const [visible, setVisible] = useState(false)
  const [closing, setClosing] = useState(false)

  const logoUrl =
    typeof customLogo === 'function'
      ? customLogo(settings) || settings?.logo || ''
      : settings?.logo || ''

  useEffect(() => {
    try {
      const alreadySeen = sessionStorage.getItem(STORAGE_KEY)
      if (alreadySeen) {
        onFinish?.()
        return
      }
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // لو sessionStorage غير متاح نكمل عرضها بأمان
    }

    setVisible(true)

    const fadeTimer = setTimeout(() => {
      setClosing(true)
    }, 1850)

    const doneTimer = setTimeout(() => {
      setVisible(false)
      onFinish?.()
    }, 2350)

    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(doneTimer)
    }
  }, [onFinish])

  const handleSkip = () => {
    setClosing(true)
    setTimeout(() => {
      setVisible(false)
      onFinish?.()
    }, 220)
  }

  if (!visible) return null

  return (
    <div
      role="dialog"
      aria-label="ترحيب بيت الفخامة"
      className={`fixed inset-0 z-[999] flex flex-col items-center justify-center overflow-hidden bg-[#070709] px-6 text-center transition-opacity duration-500 ${
        closing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* وهج ذهبي هادئ في الخلفية */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-amber-500/15 blur-3xl animate-pulse"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(212,164,23,0.12) 0%, rgba(7,7,9,0.92) 70%, rgba(7,7,9,1) 100%)',
        }}
      />

      {/* زر تخطي سريع */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-5 left-5 z-10 rounded-full border border-primary/35 bg-white/[0.05] px-3.5 py-1.5 text-[11.5px] font-bold text-amber-200/90 backdrop-blur-sm transition hover:border-primary/70 hover:text-amber-300 active:scale-95"
      >
        تخطي
      </button>

      {/* المحتوى الملكي في المنتصف */}
      <div className="relative z-10 flex flex-col items-center max-w-sm">
        <div className="relative flex items-center justify-center">
          <div className="absolute -inset-2 rounded-full border border-primary/30 animate-ping [animation-duration:2.2s]" />
          {logoUrl ? (
            <SmartImage
              src={logoUrl}
              alt={settings?.restaurantName || BRAND.name}
              className="h-24 w-24 rounded-full object-cover ring-2 ring-primary/60 shadow-[0_0_50px_-8px_rgba(212,164,23,0.9)]"
            />
          ) : (
            <LogoMark className="h-24 w-24" />
          )}
        </div>

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-[10.5px] font-bold text-amber-300">
          <Sparkles size={12} />
          كرم الضيافة • ولائم • بوفيهات مفتوحة
        </span>

        <h1 className="font-display gold-text mt-3 text-3xl sm:text-4xl leading-tight">
          {settings?.restaurantName || BRAND.name}
        </h1>

        <p className="mt-1.5 text-xs sm:text-sm text-white/75 leading-relaxed">
          {settings?.tagline || BRAND.tagline}
        </p>

        {/* خط ذهبي رفيع للتحميل */}
        <div className="mt-6 h-[2px] w-36 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-full origin-right rounded-full bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] animate-[pulse_1.4s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  )
}
