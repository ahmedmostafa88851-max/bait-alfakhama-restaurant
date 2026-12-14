// Home.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  Bike, Drumstick, Beef, Soup, Salad, CakeSlice, CupSoda, Wallet, ShieldCheck, Sparkles, Flame, Info,
  ArrowUp, ChevronUp, Phone, MapPin, UtensilsCrossed, CreditCard, Search, X,
} from 'lucide-react'
import { BRAND, CATEGORIES, CATEGORY_IMAGES, IMAGE_CREDITS, customLogo, CHICKEN_BASE_SIZES } from '../constants'
import { useSettings, useMenu, useBanners } from '../hooks/useSite'
import { auth } from '../lib/auth'
import PromoSlider from '../components/PromoSlider'
import VideoShowcase from '../components/VideoShowcase'
import ItemCard from '../components/ItemCard'
import LogoMark from '../components/LogoMark'
import SmartImage from '../components/SmartImage'
import RoyalSplash from '../components/RoyalSplash'

const ICONS = {
  drumstick: Drumstick, beef: Beef, flame: Flame, soup: Soup,
  salad: Salad, cake: CakeSlice, cup: CupSoda,
}

const HERO_FACADE_IMAGE = '/hero-facade.png'

const DEFAULT_OPEN_MINUTES = 11 * 60
const DEFAULT_CLOSE_MINUTES = 1 * 60

function parseTimeToMinutes(timeStr, fallbackMinutes) {
  if (typeof timeStr !== 'string') return fallbackMinutes
  const trimmed = timeStr.trim()
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return fallbackMinutes
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return fallbackMinutes
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return fallbackMinutes
  return hours * 60 + minutes
}

function formatMinutesToArabic12h(totalMinutes) {
  const minsInDay = ((totalMinutes % 1440) + 1440) % 1440
  const h24 = Math.floor(minsInDay / 60)
  const mins = minsInDay % 60
  const period = h24 >= 12 ? 'م' : 'ص'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return mins === 0 ? `${h12} ${period}` : `${h12}:${String(mins).padStart(2, '0')} ${period}`
}

function isWithinBusinessHours(openMinutes, closeMinutes, date = new Date()) {
  const nowMinutes = date.getHours() * 60 + date.getMinutes()
  if (closeMinutes <= openMinutes) {
    return nowMinutes >= openMinutes || nowMinutes <= closeMinutes
  }
  return nowMinutes >= openMinutes && nowMinutes <= closeMinutes
}

function normalizeAssetPath(val) {
  if (!val || typeof val !== 'string') return ''
  return val.trim()
}

export default function Home() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const { menu, loading } = useMenu()
  const { banners } = useBanners()

  const activeBanners = useMemo(() => {
    const list = Array.isArray(banners) ? banners.filter((b) => b && b.active !== false) : []
    return [...list].sort((a, b) => (Number(a?.sort) || 0) - (Number(b?.sort) || 0))
  }, [banners])

  const openMinutes = useMemo(
    () => parseTimeToMinutes(settings?.openTime, DEFAULT_OPEN_MINUTES),
    [settings?.openTime],
  )
  const closeMinutes = useMemo(
    () => parseTimeToMinutes(settings?.closeTime, DEFAULT_CLOSE_MINUTES),
    [settings?.closeTime],
  )
  const workingHoursText = useMemo(
    () => `${formatMinutesToArabic12h(openMinutes)} – ${formatMinutesToArabic12h(closeMinutes)}`,
    [openMinutes, closeMinutes],
  )

  const [inHours, setInHours] = useState(() =>
    isWithinBusinessHours(openMinutes, closeMinutes),
  )

  useEffect(() => {
    const syncHours = () => setInHours(isWithinBusinessHours(openMinutes, closeMinutes))
    syncHours()
    const timer = window.setInterval(syncHours, 60000)
    window.addEventListener('focus', syncHours)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', syncHours)
    }
  }, [openMinutes, closeMinutes])

  const useSchedule = settings?.autoSchedule !== false
  const open = settings?.isOpen !== false && (!useSchedule || inHours)
  const closedText =
    settings?.closedMessage ||
    `مواعيد العمل اليومية من ${workingHoursText}. نعود لاستقبال طلباتكم في المواعيد المحددة.`

  const [isOwner, setIsOwner] = useState(() => {
    try { return Boolean(auth.isAppOwner?.()) } catch { return false }
  })

  useEffect(() => {
    const refreshOwner = () => {
      try { setIsOwner(Boolean(auth.isAppOwner?.())) } catch { setIsOwner(false) }
    }
    refreshOwner()
    const unsub = auth.onAuthChange?.(() => refreshOwner())
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [])

  const [query, setQuery] = useState('')
  const cleanQuery = query.trim().toLowerCase()

  const heroImageSrc = HERO_FACADE_IMAGE
  const logoUrl = normalizeAssetPath(customLogo(settings) || settings?.logo)

  const [active, setActive] = useState(CATEGORIES[0].key)
  const barRef = useRef(null)
  const rootRef = useRef(null)
  const stickyRef = useRef(null)
  const [showTop, setShowTop] = useState(false)

  useEffect(() => {
    let rafId = null
    const onScroll = () => {
      if (rafId !== null) return
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        const y = window.scrollY || document.documentElement.scrollTop || 0
        const next = y > 320
        setShowTop((prev) => (prev === next ? prev : next))
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const scrollToCat = useCallback((key) => {
    const run = () => {
      const el = document.getElementById(`cat-${key}`)
      if (!el) return
      setActive(key)
      const barH = (stickyRef.current?.getBoundingClientRect().height || 56) + 12
      const rect = el.getBoundingClientRect()
      const currentY = window.scrollY || document.documentElement.scrollTop || 0
      const targetY = Math.max(0, Math.round(currentY + rect.top - barH))
      window.scrollTo({ top: targetY, behavior: 'auto' })
    }
    if (cleanQuery) {
      setQuery('')
      setTimeout(run, 40)
      return
    }
    run()
  }, [cleanQuery])

  const scrollToPrevCat = useCallback((currentKey) => {
    const idx = CATEGORIES.findIndex((c) => c.key === currentKey)
    if (idx > 0) {
      scrollToCat(CATEGORIES[idx - 1].key)
    } else {
      scrollToTop()
    }
  }, [scrollToCat, scrollToTop])

  useEffect(() => {
    const onJump = (e) => { if (e?.detail) scrollToCat(e.detail) }
    window.addEventListener('fakhama-jump-cat', onJump)
    return () => window.removeEventListener('fakhama-jump-cat', onJump)
  }, [scrollToCat])

  const groupedCategories = useMemo(() => {
    const list = Array.isArray(menu) ? menu : []
    return CATEGORIES.map((c) => ({
      ...c,
      items: list.filter((m) => {
        if (m.category !== c.key) return false
        if (!cleanQuery) return true
        const name = String(m?.name || '').toLowerCase()
        const desc = String(m?.desc || '').toLowerCase()
        const badge = String(m?.badge || '').toLowerCase()
        return name.includes(cleanQuery) || desc.includes(cleanQuery) || badge.includes(cleanQuery)
      }),
    }))
  }, [menu, cleanQuery])

  const searchResultsCount = useMemo(() => {
    if (!cleanQuery) return null
    return groupedCategories.reduce((sum, c) => sum + c.items.length, 0)
  }, [groupedCategories, cleanQuery])

  const catImage = useCallback((key, idx = 0) => {
    const custom = settings?.categoryImages?.[key]
    if (custom) return custom
    const list = CATEGORY_IMAGES[key] || []
    if (list.length) return list[idx % list.length]
    return CATEGORIES.find((c) => c.key === key)?.image
  }, [settings?.categoryImages])

  return (
    <div
      ref={rootRef}
      style={{ overflowAnchor: 'none', overscrollBehaviorY: 'auto' }}
      className="max-w-6xl mx-auto w-full px-3 md:px-8 pt-2 md:pt-4 pb-32 md:pb-12"
    >
      {/* الشاشة الافتتاحية الملكية */}
      <RoyalSplash />

      {/* البطاقة الرئيسية */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-primary/30 bg-[#08080a] rise shadow-[0_24px_65px_-30px_rgba(212,164,23,0.32)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat brightness-[1.04] saturate-[1.06]"
          style={{
            backgroundImage: `url(${heroImageSrc})`,
            backgroundSize: '100% auto',
            backgroundPosition: 'center 18%',
          }}
        />
        <img
          src={heroImageSrc}
          alt={settings?.restaurantName || BRAND.name}
          loading="eager"
          decoding="sync"
          className="sr-only"
        />

        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,8,10,0.08) 0%, rgba(8,8,10,0.25) 28%, rgba(8,8,10,0.72) 48%, rgba(8,8,10,0.94) 68%, rgba(8,8,10,0.99) 100%)',
          }}
        />

        <div className="relative z-[2] flex items-center justify-start px-3 pt-2.5 md:px-6 md:pt-4">
          <button
            type="button"
            onClick={() => navigate('/buffets')}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] px-3 py-1 text-[10.5px] sm:text-[11px] font-extrabold text-[#17130a] shadow-[0_8px_22px_-8px_rgba(212,164,23,0.9)] active:scale-95"
          >
            <Sparkles size={12} />
            حجز بوفيهات
          </button>
        </div>

        <div className="relative z-[2] pt-14 sm:pt-16 md:pt-20 px-3 pb-3.5 md:px-8 md:pb-5">
          <div className="mx-auto w-full max-w-xl rounded-3xl px-3 pt-0.5 pb-1.5 md:px-6 md:pb-3">
            <div className="flex flex-col items-center text-center">
              {logoUrl ? (
                <SmartImage
                  src={logoUrl}
                  alt={settings?.restaurantName || BRAND.name}
                  className="h-16 w-16 sm:h-18 sm:w-18 md:h-24 md:w-24 rounded-full object-cover ring-2 ring-primary/50 shadow-[0_0_46px_-10px_rgba(212,164,23,0.85)]"
                />
              ) : (
                <LogoMark className="h-16 w-16 sm:h-18 sm:w-18 md:h-24 md:w-24" />
              )}

              <h1 className="font-display gold-text text-[24px] sm:text-[27px] md:text-5xl mt-1.5 leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.98)]">
                {settings?.restaurantName || BRAND.name}
              </h1>
              <p className="text-[11px] sm:text-[12px] md:text-sm text-white/80 mt-0.5 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)]">
                {settings?.tagline || BRAND.tagline}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold ${
                  open
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                    : 'border-rose-400/40 bg-rose-400/10 text-rose-300'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-400 pulse-dot' : 'bg-rose-400'}`} />
                  {open ? `مفتوح الآن (${workingHoursText})` : `مغلق حاليًا • ${workingHoursText}`}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[10.5px] text-white/75">
                  <Bike size={12} /> توصيل {settings?.deliveryTime}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-0.5 text-[10.5px] text-white/75">
                  <Wallet size={12} /> دفع عند الاستلام
                </span>
              </div>

              {!open && (
                <p className="mt-2 text-[12px] text-rose-300/90 bg-rose-500/12 border border-rose-400/25 rounded-xl px-3 py-1">
                  {closedText}
                </p>
              )}

              <div className="flex items-center gap-2 mt-3 w-full max-w-sm">
                <button
                  type="button"
                  onClick={() => scrollToCat('chicken')}
                  className="btn-gold flex-1 py-2.5 text-[13px] sm:text-[13.5px] active:scale-[0.98]"
                >
                  تصفح المنيو
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/buffets')}
                  className="btn-ghost flex-1 py-2.5 text-[13px] sm:text-[13.5px] font-bold flex items-center justify-center gap-1.5 bg-[#08080a]/80 border-primary/35 text-amber-300 active:scale-[0.98]"
                >
                  <Sparkles size={14} /> بوفيه وسفر ملكية
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* سلايدر العروض */}
      <div className="mt-2.5 md:mt-4">
        <PromoSlider banners={activeBanners} />
      </div>

      {/* شريط الأقسام */}
      <div
        ref={stickyRef}
        style={{ overflowAnchor: 'none' }}
        className="sticky top-0 z-30 mt-3 md:mt-5 border-y border-primary/25 bg-[#08080a] shadow-[0_16px_32px_-26px_rgba(0,0,0,1)]"
      >
        <div className="relative">
          <div
            ref={barRef}
            style={{ overscrollBehaviorX: 'contain', touchAction: 'pan-x pan-y' }}
            className="flex gap-2 overflow-x-auto no-scrollbar px-3 md:px-6 py-2.5"
          >
            {CATEGORIES.map((c) => {
              const Icon = ICONS[c.icon] || Drumstick
              const isActive = !cleanQuery && active === c.key
              return (
                <button
                  key={c.key}
                  type="button"
                  data-cat={c.key}
                  onClick={() => scrollToCat(c.key)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`shrink-0 inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] text-[#17130a] ring-1 ring-[#f8e7b0]/60 shadow-[0_8px_22px_-10px_rgba(212,164,23,0.95)]'
                      : 'border border-white/12 bg-[#141418] text-white/75 hover:text-primary hover:border-primary/45'
                  }`}
                >
                  <Icon size={14} strokeWidth={2.5} />
                  {c.name}
                </button>
              )
            })}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#08080a] to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-[#08080a] to-transparent" />
        </div>
        <div className="h-[2px] w-full gold-line opacity-70" />
      </div>

      {/* بحث سريع داخل المنيو */}
      <div className="mt-4 flex items-center gap-2">
        <div className="relative flex-1">
          <Search size={15} className="absolute top-1/2 -translate-y-1/2 right-3 text-primary/70 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث عن طبق... مندي، مظبي، حنيذ، إيدام، مشويات"
            className="field pr-9 pl-9 py-2 text-[12.5px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="مسح البحث"
              className="absolute top-1/2 -translate-y-1/2 left-2.5 h-6 w-6 grid place-items-center rounded-full text-white/50 hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>
        {cleanQuery && (
          <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary">
            {searchResultsCount} نتيجة
          </span>
        )}
      </div>

      {loading && !menu.length && (
        <div className="mt-6 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white/[0.04] animate-pulse" />
          ))}
        </div>
      )}

      {cleanQuery && searchResultsCount === 0 && (
        <div className="panel p-6 mt-6 text-center">
          <p className="text-[13.5px] font-bold text-white/75">لا توجد أطباق مطابقة لبحثك «{query.trim()}»</p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="btn-ghost px-4 py-2 mt-3 text-[12px] font-bold"
          >
            عرض كامل المنيو
          </button>
        </div>
      )}

      {/* الأقسام */}
      {groupedCategories.map((c, idxCat) => {
        const items = c.items
        if (!items.length) return null
        const Icon = ICONS[c.icon] || Drumstick
        const prevCat = idxCat > 0 ? CATEGORIES[idxCat - 1] : null
        return (
          <section
            key={c.key}
            id={`cat-${c.key}`}
            style={{ overflowAnchor: 'none' }}
            className="mt-10 md:mt-14 scroll-mt-[72px]"
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="h-9 w-9 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary">
                <Icon size={17} />
              </span>
              <div className="flex-1 min-w-0">
                <h2 className="font-display text-xl md:text-2xl gold-text leading-tight">{c.name}</h2>
                <p className="text-[11px] text-white/45">{c.hint}</p>
              </div>
              {prevCat && (
                <button
                  type="button"
                  onClick={() => scrollToPrevCat(c.key)}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-[#141418] px-2.5 py-1 text-[11px] font-bold text-primary whitespace-nowrap active:scale-95"
                >
                  <ChevronUp size={13} />
                  {prevCat.name}
                </button>
              )}
              {c.key === 'chicken' && (
                <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary whitespace-nowrap">
                  {CHICKEN_BASE_SIZES.map((s) => `${s.label.replace('دجاج ', '').replace(' سادة', '')} ${s.price}`).join(' • ')}
                </span>
              )}
            </div>
            {c.note && (
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-400/45 bg-amber-400/10 px-3 py-2">
                <Info size={16} className="text-amber-300 mt-[3px] shrink-0" strokeWidth={2.6} />
                <span className="text-[13px] md:text-[14.5px] font-extrabold text-amber-300 leading-relaxed">
                  {c.note}
                </span>
              </div>
            )}
            <div className="mb-4 flex items-center gap-2.5">
              <span className="h-px flex-1 gold-line opacity-80" />
              <span className="h-1.5 w-1.5 rotate-45 bg-primary/70 shadow-[0_0_10px_rgba(212,164,23,0.7)]" />
              <span className="h-px flex-1 gold-line opacity-80" />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {items.map((item, idx) => (
                <ItemCard key={item.id} item={item} image={item.image || catImage(c.key, idx)} />
              ))}
            </div>
          </section>
        )
      })}

      {/* مقاطع فيديو البوفيهات المفتوحة — أسفل آخر قسم في المنيو */}
      <VideoShowcase />

      {/* الزر السريع للعودة للأعلى */}
      {showTop && typeof document !== 'undefined' && createPortal(
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="العودة إلى الأعلى"
          className="fixed left-4 md:left-6 bottom-24 md:bottom-8 z-50 grid h-12 w-12 place-items-center rounded-full border border-primary/45 bg-[#0d0d10] text-primary shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] active:scale-95 hover:border-primary/70"
        >
          <ArrowUp size={20} strokeWidth={2.6} />
        </button>,
        document.body,
      )}

      {/* تذييل */}
      <footer className="mt-14 md:mt-20">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="h-px flex-1 gold-line opacity-80" />
          <span className="h-1.5 w-1.5 rotate-45 bg-primary/70" />
          <span className="h-px flex-1 gold-line opacity-80" />
        </div>

        <div className="rounded-3xl border border-primary/20 bg-[linear-gradient(160deg,rgba(255,255,255,0.045)_0%,rgba(255,255,255,0.01)_55%,rgba(212,164,23,0.05)_100%)] px-4 py-6 md:px-8 md:py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            <div>
              <div className="font-display gold-text text-xl md:text-2xl mb-2">{settings?.restaurantName || BRAND.name}</div>
              <p className="text-[11.5px] text-primary/80 mb-3">{settings?.tagline || BRAND.tagline}</p>
              {settings?.address && (
                <p className="flex items-start gap-1.5 text-[12.5px] leading-relaxed text-white/70">
                  <MapPin size={14} className="text-primary mt-[3px] shrink-0" />
                  <span>{settings.address}</span>
                </p>
              )}
              <p className="flex items-start gap-1.5 text-[12px] leading-relaxed text-white/60 mt-2">
                <CreditCard size={14} className="text-primary mt-[3px] shrink-0" />
                <span>الأسعار بالريال السعودي (ر.س) وتشمل الضريبة إن وجدت.</span>
              </p>
            </div>

            <div>
              <div className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-extrabold text-primary">
                <Phone size={14} /> أرقام التواصل
              </div>
              <div className="space-y-1">
                {(settings?.phones || []).map((p) => (
                  <a
                    key={p}
                    href={`tel:${p}`}
                    dir="ltr"
                    className="inline-flex w-full items-center rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-[12.5px] font-bold text-white/85 transition-colors hover:border-primary/45 hover:text-primary"
                  >
                    {p}
                  </a>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2.5 flex items-center gap-1.5 text-[12.5px] font-extrabold text-primary">
                <UtensilsCrossed size={14} /> خدماتنا
              </div>
              <ul className="space-y-1.5 text-[12.5px] leading-relaxed text-white/70">
                <li className="flex gap-2"><span className="text-primary/70">•</span> مندي • مظبي • مدفون • على الفحم</li>
                <li className="flex gap-2"><span className="text-primary/70">•</span> البوفيهات المفتوحة لمناسباتك</li>
                <li className="flex gap-2"><span className="text-primary/70">•</span> السفر الملكية للولائم والأعراس</li>
                <li className="flex gap-2"><span className="text-primary/70">•</span> توصيل للمنزل أو استلام من المطعم</li>
              </ul>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
            <div className="text-[10.5px] leading-relaxed text-white/40">
              الصور: {IMAGE_CREDITS.join(' • ')} — Unsplash
            </div>
            {isOwner && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/12 px-3 py-1.5 text-[11.5px] text-white/65 transition-colors hover:border-primary/45 hover:text-primary"
              >
                <ShieldCheck size={13} /> لوحة تحكم المطعم
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
    }
