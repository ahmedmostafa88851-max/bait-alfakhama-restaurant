import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import {
  Bike, Drumstick, Beef, Soup, Salad, CakeSlice, CupSoda, Wallet, ShieldCheck, Sparkles, Flame, Info,
  ArrowUp, Phone, MapPin, UtensilsCrossed, CreditCard, Search, X,
} from 'lucide-react'
import { BRAND, CATEGORIES, CATEGORY_IMAGES, IMAGE_CREDITS, customLogo, CHICKEN_BASE_SIZES } from '../constants'
import { useSettings, useMenu, useBanners } from '../hooks/useSite'
import { auth } from '../lib/auth'
import PromoSlider from '../components/PromoSlider'
import VideoShowcase from '../components/VideoShowcase'
import ItemCard from '../components/ItemCard'
import LogoMark from '../components/LogoMark'
import SmartImage from '../components/SmartImage'

const ICONS = {
  drumstick: Drumstick, beef: Beef, flame: Flame, soup: Soup,
  salad: Salad, cake: CakeSlice, cup: CupSoda,
}

const LOCAL_MENU_KEY = 'fakhama_local_menu_v1'

function readLocalMenu() {
  try {
    const raw = localStorage.getItem(LOCAL_MENU_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function normalizeAssetPath(val) {
  if (!val || typeof val !== 'string') return ''
  return val.trim()
}

export default function Home() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const { menu: remoteMenu, loading } = useMenu()
  const { banners } = useBanners()
  const open = settings?.isOpen !== false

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

  const [localMenu, setLocalMenu] = useState(() => readLocalMenu())

  useEffect(() => {
    const syncLocal = () => setLocalMenu(readLocalMenu())
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LOCAL_MENU_KEY) syncLocal()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', syncLocal)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', syncLocal)
    }
  }, [])

  const menu = useMemo(() => {
    const baseList = Array.isArray(remoteMenu) ? remoteMenu.filter(Boolean) : []
    const currentLocal = localMenu.length ? localMenu : readLocalMenu()
    const map = new Map()

    for (const item of baseList) {
      if (item?.id != null) {
        map.set(String(item.id), item)
      }
    }
    for (const loc of currentLocal) {
      if (loc?.id != null) {
        const key = String(loc.id)
        const prev = map.get(key)
        const resolvedImg = normalizeAssetPath(loc.image) || normalizeAssetPath(prev?.image)
        map.set(key, prev ? { ...prev, ...loc, image: resolvedImg } : loc)
      }
    }

    return Array.from(map.values())
  }, [remoteMenu, localMenu])

  const [query, setQuery] = useState('')
  const cleanQuery = query.trim().toLowerCase()

  // خلفية الواجهة: تعتيم قابل للضبط من الإعدادات (0 = مكشوفة تمامًا)
  const coverRaw = Number(settings?.coverOpacity)
  const coverOpacity = Number.isFinite(coverRaw) ? Math.min(100, Math.max(0, coverRaw)) : 32
  const covA = coverOpacity / 100
  // تدرج التعتيم من الأعلى إلى الأسفل (قابل للتشغيل/الإيقاف من الإعدادات)
  const coverGradient = settings?.coverGradient !== false
  const coverPos =
    settings?.coverPosition === 'top' ? 'center top'
      : settings?.coverPosition === 'bottom' ? 'center bottom'
        : 'center center'
  const coverScrim = coverGradient
    ? `linear-gradient(180deg, rgba(8,8,10,0) 0%, rgba(8,8,10,${(covA * 0.03).toFixed(3)}) 15%, rgba(8,8,10,${(covA * 0.18).toFixed(3)}) 35%, rgba(8,8,10,${(covA * 0.45).toFixed(3)}) 60%, rgba(8,8,10,${(covA * 0.75).toFixed(3)}) 82%, rgba(8,8,10,${covA.toFixed(3)}) 100%)`
    : `linear-gradient(to top, rgba(8,8,10,${(0.22 + covA * 0.72).toFixed(3)}) 0%, rgba(8,8,10,${(0.08 + covA * 0.30).toFixed(3)}) 52%, rgba(8,8,10,${(covA * 0.14).toFixed(3)}) 100%)`
  const nameCardBg = coverGradient
    ? `linear-gradient(180deg, rgba(8,8,10,${(0.30 + covA * 0.10).toFixed(3)}) 0%, rgba(8,8,10,${(0.58 + covA * 0.22).toFixed(3)}) 100%)`
    : `linear-gradient(180deg, rgba(8,8,10,${(0.06 + covA * 0.22).toFixed(3)}) 0%, rgba(8,8,10,${(0.16 + covA * 0.34).toFixed(3)}) 100%)`

  const coverUrl = normalizeAssetPath(settings?.coverImage)
  const logoUrl = normalizeAssetPath(customLogo(settings) || settings?.logo)

  const [active, setActive] = useState(CATEGORIES[0].key)
  const barRef = useRef(null)
  const rootRef = useRef(null)

  const [scroller, setScroller] = useState(null)
  const [showTop, setShowTop] = useState(false)

  const stickyRef = useRef(null)
  const lockRef = useRef(0)
  const fixTimer = useRef(null)

  useEffect(() => {
    const el = rootRef.current
    if (!el) return
    let p = el.parentElement
    while (p && p !== document.body) {
      const s = getComputedStyle(p)
      if (/(auto|scroll|overlay)/.test(s.overflowY)) break
      p = p.parentElement
    }
    const sc = p && p !== document.body ? p : null
    setScroller(sc)
    const target = sc || window
    const onScroll = () => {
      const y = sc ? sc.scrollTop : window.scrollY
      setShowTop(y > 480)
    }
    onScroll()
    target.addEventListener('scroll', onScroll, { passive: true })
    return () => target.removeEventListener('scroll', onScroll)
  }, [])

  const scrollToTop = () => {
    const target = scroller || window
    target.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const jumpToCat = (key, smooth = true) => {
    const el = document.getElementById(`cat-${key}`)
    if (!el) return
    const sc = scroller
    const barH = (stickyRef.current?.getBoundingClientRect().height || 54) + 10
    const viewTop = sc ? sc.getBoundingClientRect().top : 0
    const base = sc ? sc.scrollTop : window.scrollY
    const top = Math.max(0, Math.round(base + el.getBoundingClientRect().top - viewTop - barH))
    const behavior = smooth ? 'smooth' : 'auto'
    if (sc) sc.scrollTo({ top, behavior })
    else window.scrollTo({ top, behavior })
  }

  const scrollToCat = (key) => {
    if (cleanQuery) {
      setQuery('')
      setTimeout(() => {
        if (!document.getElementById(`cat-${key}`)) return
        setActive(key)
        jumpToCat(key, true)
      }, 60)
      return
    }
    if (!document.getElementById(`cat-${key}`)) return
    setActive(key)
    lockRef.current = Date.now() + 820
    jumpToCat(key, true)
    clearTimeout(fixTimer.current)
    fixTimer.current = setTimeout(() => {
      jumpToCat(key, false)
      lockRef.current = Date.now() + 240
    }, 720)
  }

  useEffect(() => () => clearTimeout(fixTimer.current), [])

  useEffect(() => {
    const onJump = (e) => { if (e?.detail) scrollToCat(e.detail) }
    window.addEventListener('fakhama-jump-cat', onJump)
    return () => window.removeEventListener('fakhama-jump-cat', onJump)
  }, [scroller, cleanQuery])

  // إظهار جميع الأقسام في شريط التنقل دائماً
  const liveCats = CATEGORIES

  useEffect(() => {
    const sections = liveCats
      .map((c) => document.getElementById(`cat-${c.key}`))
      .filter(Boolean)
    if (!sections.length) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (Date.now() < lockRef.current) return
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id.replace('cat-', ''))
      },
      { rootMargin: '-84px 0px -62% 0px', threshold: 0 },
    )
    sections.forEach((s) => obs.observe(s))
    return () => obs.disconnect()
  }, [menu.length, liveCats.length, cleanQuery])

  useEffect(() => {
    const btn = barRef.current?.querySelector(`[data-cat="${active}"]`)
    if (btn && btn.scrollIntoView) btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [active])

  const matchesSearch = (m) => {
    if (!cleanQuery) return true
    const name = String(m?.name || '').toLowerCase()
    const desc = String(m?.desc || '').toLowerCase()
    const badge = String(m?.badge || '').toLowerCase()
    return name.includes(cleanQuery) || desc.includes(cleanQuery) || badge.includes(cleanQuery)
  }

  // إبقاء الأصناف غير المتاحة ظاهرة في كامل المنيو بختم "غير متاح حالياً" بدلاً من إخفائها
  const byCat = (key) => menu.filter((m) => m.category === key && matchesSearch(m))

  const searchResultsCount = useMemo(() => {
    if (!cleanQuery) return null
    return menu.filter((m) => matchesSearch(m)).length
  }, [menu, cleanQuery])

  const catImage = (key, idx = 0) => {
    const custom = settings?.categoryImages?.[key]
    if (custom) return custom
    const list = CATEGORY_IMAGES[key] || []
    if (list.length) return list[idx % list.length]
    return CATEGORIES.find((c) => c.key === key)?.image
  }

  return (
    <div ref={rootRef} className="max-w-6xl mx-auto w-full px-3 md:px-8 pt-3 md:pt-6 pb-28 md:pb-12">

      {/* البطاقة الرئيسية */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-primary/25 bg-[#0d0d10] px-3 py-5 md:px-8 md:py-8 rise">
        {coverUrl ? (
          <>
            <SmartImage
              src={coverUrl}
              alt=""
              className="absolute inset-0 z-0 h-full w-full object-cover brightness-[1.12] saturate-[1.08]"
              style={{ objectPosition: coverPos }}
            />
            <div className="absolute inset-0 z-[1] pointer-events-none" style={{ background: coverScrim }} />
          </>
        ) : (
          <div className="absolute inset-0 z-0 bg-[radial-gradient(120%_100%_at_50%_0%,#221d10_0%,#0d0d10_55%,#08080a_100%)]" />
        )}
        <div className="absolute -top-16 right-1/2 z-[1] translate-x-1/2 h-48 w-48 rounded-full bg-primary/20 blur-3xl pointer-events-none" />

        <div
          className="relative z-[2] mx-auto w-full max-w-xl rounded-3xl border border-primary/20 backdrop-blur-[2px] px-4 py-5 md:px-6 md:py-7 shadow-[0_24px_60px_-42px_rgba(0,0,0,0.95)]"
          style={{ background: coverUrl ? nameCardBg : 'rgba(8,8,10,0.55)' }}
        >
          <div className="flex flex-col items-center text-center">
            {logoUrl ? (
              <SmartImage
                src={logoUrl}
                alt={settings?.restaurantName || BRAND.name}
                className="h-20 w-20 md:h-24 md:w-24 rounded-full object-cover ring-1 ring-primary/45 shadow-[0_0_46px_-12px_rgba(212,164,23,0.8)]"
              />
            ) : (
              <LogoMark className="h-20 w-20 md:h-24 md:w-24" />
            )}
            <h1 className="font-display gold-text text-[28px] md:text-5xl mt-2.5 leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.98)]">
              {settings?.restaurantName || BRAND.name}
            </h1>
            <p className="text-[12px] md:text-sm text-white/75 mt-1 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)]">
              {settings?.tagline || BRAND.tagline}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                open
                  ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                  : 'border-rose-400/40 bg-rose-400/10 text-rose-300'
              }`}>
                <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-400 pulse-dot' : 'bg-rose-400'}`} />
                {open ? 'مفتوح الآن لاستقبال الطلبات' : 'مغلق حاليًا'}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/70">
                <Bike size={12} /> توصيل {settings?.deliveryTime}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/70">
                <Wallet size={12} /> دفع عند الاستلام
              </span>
            </div>

            {!open && (
              <p className="mt-3 text-[12px] text-rose-300/90 bg-rose-500/12 border border-rose-400/25 rounded-xl px-3 py-1.5">
                {settings?.closedMessage}
              </p>
            )}

            <div className="flex items-center gap-2 mt-5 w-full max-w-sm">
              <button
                type="button"
                onClick={() => scrollToCat('chicken')}
                className="btn-gold flex-1 py-3 text-[14px] active:scale-[0.98] transition-transform"
              >
                تصفح المنيو
              </button>
              <button
                type="button"
                onClick={() => navigate('/booking?type=buffet')}
                className="btn-ghost flex-1 py-3 text-[14px] font-bold flex items-center justify-center gap-1.5 bg-[#08080a]/70 active:scale-[0.98] transition-transform"
              >
                <Sparkles size={15} /> بوفيه وسفر ملكية
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* سلايدر العروض */}
      <div className="mt-3 md:mt-5">
        <PromoSlider banners={banners} />
      </div>

      {/* شريط الأقسام — ثابت أثناء التمرير، ويُبرز القسم النشط */}
      <div ref={stickyRef} className="sticky top-0 z-30 -mx-3 md:-mx-8 mt-3 md:mt-5 border-y border-primary/25 bg-[#08080a]/96 backdrop-blur-md shadow-[0_16px_32px_-26px_rgba(0,0,0,1)]">
        <div className="relative">
          <div ref={barRef} className="flex gap-2 overflow-x-auto no-scrollbar px-3 md:px-8 py-2.5">
            {liveCats.map((c) => {
              const Icon = ICONS[c.icon] || Drumstick
              const isActive = !cleanQuery && active === c.key
              return (
                <button
                  key={c.key}
                  type="button"
                  data-cat={c.key}
                  onClick={() => scrollToCat(c.key)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`shrink-0 inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 text-[12px] font-bold whitespace-nowrap transition-all duration-200 ${
                    isActive
                      ? 'bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] text-[#17130a] ring-1 ring-[#f8e7b0]/60 shadow-[0_8px_22px_-10px_rgba(212,164,23,0.95)]'
                      : 'border border-white/12 bg-white/[0.045] text-white/70 hover:text-primary hover:border-primary/45 hover:bg-primary/10'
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
      <div className="mt-3 flex items-center gap-2">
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
      {CATEGORIES.map((c) => {
        const items = byCat(c.key)
        if (!items.length) return null
        const Icon = ICONS[c.icon] || Drumstick
        return (
          <section key={c.key} id={`cat-${c.key}`} className="mt-10 md:mt-14 scroll-mt-[68px]">
            <div className="flex items-center gap-2 mb-3">
              <span className="h-9 w-9 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary">
                <Icon size={17} />
              </span>
              <div className="flex-1 min-w-0">
                <h2 className="font-display text-xl md:text-2xl gold-text leading-tight">{c.name}</h2>
                <p className="text-[11px] text-white/45">{c.hint}</p>
              </div>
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
          className="fixed left-4 md:left-6 bottom-[calc(env(safe-area-inset-bottom,0px)+5.4rem)] md:bottom-8 z-30 grid h-12 w-12 place-items-center rounded-full border border-primary/45 bg-[#0d0d10]/92 text-primary backdrop-blur-md shadow-[0_14px_34px_-14px_rgba(0,0,0,0.95)] transition-transform active:scale-95 hover:border-primary/70 hover:bg-primary/12"
        >
          <ArrowUp size={20} strokeWidth={2.6} />
        </button>,
        document.getElementById('app-shell') || document.body,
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
