// Buffets.jsx
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Phone,
  MessageCircle,
  Sparkles,
  Utensils,
  Crown,
  CalendarCheck,
  ArrowRight,
  MapPin,
  Users,
  Calculator,
  Copy,
  Check,
  Tag,
  ListChecks,
  Receipt,
  TrendingDown,
  Flame,
  ClockAlert,
  ShieldCheck,
  Award,
  RotateCcw,
} from 'lucide-react'
import { BRAND, money } from '../constants'
import { useSettings } from '../hooks/useSite'
import VideoShowcase from '../components/VideoShowcase'

const DIRECT_PHONE = '0558507929'
const DIRECT_WHATSAPP = '966558507929'
const BUFFET_STORAGE_KEY = 'bait_alfakhama_buffet_config_v1'
const MOST_POPULAR_GUESTS = 100

// أرقام أيام في الشهر تُعامل كأيام ذروة وحجوزات نشطة (مثال: 5, 11, 14, 18, 22, 25, 28)
const PEAK_MONTH_DAYS = new Set([5, 11, 14, 18, 22, 25, 28])

function checkPeakOrWeekendDate(dateStr) {
  if (!dateStr) return { isPeak: false, reason: '', isUrgentSoon: false }
  const parts = String(dateStr).split('-')
  if (parts.length !== 3) return { isPeak: false, reason: '', isUrgentSoon: false }
  const year = Number(parts[0])
  const month = Number(parts[1])
  const day = Number(parts[2])
  if (!year || !month || !day) return { isPeak: false, reason: '', isUrgentSoon: false }

  const dt = new Date(year, month - 1, day)
  const weekday = dt.getDay() // 4 = الخميس، 5 = الجمعة
  const isWeekend = weekday === 4 || weekday === 5
  const isPeakDay = PEAK_MONTH_DAYS.has(day)

  const today = new Date()
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const chosenStart = new Date(year, month - 1, day)
  const diffDays = Math.round((chosenStart - todayStart) / (1000 * 60 * 60 * 24))
  const isUrgentSoon = diffDays >= 0 && diffDays <= 3

  let reason = ''
  let isPeak = false

  if (isWeekend && isPeakDay) {
    isPeak = true
    reason = 'نهاية أسبوع ويوم ذروة وحجوزات مسبقة'
  } else if (isWeekend) {
    isPeak = true
    reason = 'نهاية أسبوع — إقبال مرتفع وحجوزات مسبقة'
  } else if (isPeakDay) {
    isPeak = true
    reason = 'يوم ذروة — ضغط حجوزات في المطبخ'
  }

  return { isPeak, reason, isUrgentSoon }
}

const DEFAULT_BUFFET_TIERS = [
  { guests: 20, label: '20 ضيف', regularPerGuest: 100, marketOfferPerGuest: 90 },
  { guests: 50, label: '50 ضيف', regularPerGuest: 90, marketOfferPerGuest: 75 },
  { guests: 100, label: '100 ضيف', regularPerGuest: 80, marketOfferPerGuest: 65 },
  { guests: 150, label: '150 ضيف', regularPerGuest: 75, marketOfferPerGuest: 60 },
  { guests: 200, label: '200 ضيف', regularPerGuest: 70, marketOfferPerGuest: 55 },
  { guests: 250, label: '250 ضيف', regularPerGuest: 65, marketOfferPerGuest: 52 },
  { guests: 300, label: '300 ضيف', regularPerGuest: 60, marketOfferPerGuest: 50 },
]

const DEFAULT_OPEN_BUFFET_NOTES =
  'أطباق رئيسية متنوعة من اللحوم والدجاج مع رز مندي/بشاور/عسيري/مثلوثة، مقبلات وسلطات وإيدامات وحلى وسخانات، وتُعتمد التفاصيل النهائية بالاتفاق.'

function readLocalBuffetConfig() {
  try {
    const raw = localStorage.getItem(BUFFET_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function resolveBuffetConfig(rawFromSettings) {
  const localRaw = readLocalBuffetConfig()
  const src =
    rawFromSettings && typeof rawFromSettings === 'object'
      ? rawFromSettings
      : localRaw && typeof localRaw === 'object'
        ? localRaw
        : {}

  const incomingTiers = Array.isArray(src.tiers) ? src.tiers : []

  const tiers = DEFAULT_BUFFET_TIERS.map((defTier) => {
    const found = incomingTiers.find((t) => Number(t?.guests) === defTier.guests)
    const reg = Number(found?.regularPerGuest)
    const offer = Number(found?.marketOfferPerGuest)
    return {
      guests: defTier.guests,
      label: defTier.label,
      regularPerGuest: Number.isFinite(reg) && reg >= 0 ? reg : defTier.regularPerGuest,
      marketOfferPerGuest:
        Number.isFinite(offer) && offer >= 0 ? offer : defTier.marketOfferPerGuest,
    }
  })

  return {
    marketPromoEnabled:
      src.marketPromoEnabled !== undefined ? Boolean(src.marketPromoEnabled) : true,
    marketPromoLabel:
      typeof src.marketPromoLabel === 'string' && src.marketPromoLabel.trim()
        ? src.marketPromoLabel.trim()
        : 'عرض حصري وتنافسي',
    tiers,
    openBuffetNotes:
      typeof src.openBuffetNotes === 'string' && src.openBuffetNotes.trim()
        ? src.openBuffetNotes.trim()
        : DEFAULT_OPEN_BUFFET_NOTES,
  }
}

function buildPackageHighlights(guests, cfg) {
  const isLarge = guests >= 150
  const isMedium = guests >= 50 && guests < 150

  return [
    cfg.openBuffetNotes,
    isLarge
      ? 'بوفيه مفتوح متكامل للأعداد الكبيرة يشمل أطباقاً رئيسية متعددة من اللحوم والدجاج'
      : isMedium
        ? 'بوفيه مفتوح متنوع يجمع بين اللحوم والدجاج والأصناف الرئيسية'
        : 'بوفيه مفتوح متوازن يضم أطباقاً رئيسية ومقبلات مناسبة للتجمعات',
    'تجهيز بسخانات تحافظ على حرارة الطعام وجودته طوال فترة الضيافة',
    'تصور مبدئي مرن — يمكن تعديل أو تبديل الأصناف بالاتفاق مع الإدارة',
  ]
}

export default function Buffets() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const [logoOk, setLogoOk] = useState(true)

  const buffetCfg = useMemo(
    () => resolveBuffetConfig(settings?.buffetConfig),
    [settings?.buffetConfig]
  )

  const [selectedGuests, setSelectedGuests] = useState(100)
  const [eventDate, setEventDate] = useState('')
  const [locationNote, setLocationNote] = useState('')
  const [notes, setNotes] = useState('')
  const [copied, setCopied] = useState(false)

  const isPromoActive = buffetCfg.marketPromoEnabled
  const promoBadgeText = buffetCfg.marketPromoLabel || 'عرض حصري وتنافسي'

  const dateStatus = useMemo(() => checkPeakOrWeekendDate(eventDate), [eventDate])

  const activeIndex = useMemo(() => {
    const idx = buffetCfg.tiers.findIndex((p) => p.guests === selectedGuests)
    return idx >= 0 ? idx : 2
  }, [buffetCfg.tiers, selectedGuests])

  const activePackage = buffetCfg.tiers[activeIndex]
  const nextPackage =
    activeIndex < buffetCfg.tiers.length - 1 ? buffetCfg.tiers[activeIndex + 1] : null

  const highlights = useMemo(
    () => buildPackageHighlights(activePackage.guests, buffetCfg),
    [activePackage.guests, buffetCfg]
  )

  const regularUnitPrice = activePackage.regularPerGuest
  const offerUnitPrice = activePackage.marketOfferPerGuest
  const hasDiscount = isPromoActive && offerUnitPrice < regularUnitPrice

  const unitPrice = hasDiscount ? offerUnitPrice : regularUnitPrice
  const estimatedTotal = activePackage.guests * unitPrice
  const regularTotal = activePackage.guests * regularUnitPrice
  const savedAmount = Math.max(0, regularTotal - estimatedTotal)
  const savingsPercent =
    hasDiscount && regularTotal > 0 ? Math.round((savedAmount / regularTotal) * 100) : 0
  const activeModeLabel = hasDiscount ? promoBadgeText : 'التسعير الأساسي'

  const nextUnitPrice = nextPackage
    ? isPromoActive && nextPackage.marketOfferPerGuest < nextPackage.regularPerGuest
      ? nextPackage.marketOfferPerGuest
      : nextPackage.regularPerGuest
    : null
  const perGuestDropToNext =
    nextUnitPrice !== null && nextUnitPrice < unitPrice ? unitPrice - nextUnitPrice : 0

  const hasExtraInputs = Boolean(eventDate || locationNote.trim() || notes.trim())

  const handleResetDetails = () => {
    setEventDate('')
    setLocationNote('')
    setNotes('')
  }

  const summaryText = useMemo(() => {
    const lines = [
      `السلام عليكم، طلب استفسار بوفيه من ${settings?.restaurantName || BRAND?.name || 'مطاعم ومطابخ بيت الفخامة'}:`,
      `• باقة البوفيه: ${activePackage.label}`,
      `• نظام التسعير: ${activeModeLabel}`,
      `• سعر الفرد: ${money(unitPrice)}${hasDiscount ? ` (بدلاً من ${money(regularUnitPrice)})` : ''}`,
      `• الإجمالي التقديري: ${money(estimatedTotal)}${hasDiscount ? ` (بدلاً من ${money(regularTotal)})` : ''}`,
    ]
    if (hasDiscount && savedAmount > 0) {
      lines.push(
        `• قيمة التوفير التقديرية: ${money(savedAmount)}${savingsPercent > 0 ? ` (${savingsPercent}%)` : ''}`
      )
    }
    if (eventDate) {
      const dateNotes = []
      if (dateStatus.isPeak) dateNotes.push(dateStatus.reason)
      if (dateStatus.isUrgentSoon) dateNotes.push('موعد قريب — يتطلب تنسيق سريع مع المطبخ')
      lines.push(
        `• التاريخ: ${eventDate}${dateNotes.length ? ` (${dateNotes.join(' • ')} — بانتظار تأكيد الإدارة)` : ''}`
      )
    }
    if (locationNote.trim()) {
      lines.push(`• الموقع / الاستراحة: ${locationNote.trim()}`)
    }
    if (notes.trim()) {
      lines.push(`• ملاحظات: ${notes.trim()}`)
    }
    lines.push(
      `• حالة الطلب: ${hasDiscount ? 'استفادة من العرض التنافسي' : 'تسعير أساسي'} — نرجو تأكيد التوافر وتثبيت الحجز.`
    )
    lines.push('ملاحظة: المحتوى والكميات تقديرية وتُعتمد نهائياً بعد الاتفاق مع المطعم.')
    return lines.join('\n')
  }, [
    settings?.restaurantName,
    activePackage.label,
    activeModeLabel,
    unitPrice,
    regularUnitPrice,
    estimatedTotal,
    regularTotal,
    hasDiscount,
    savedAmount,
    savingsPercent,
    eventDate,
    dateStatus,
    locationNote,
    notes,
  ])

  const whatsappUrl = `https://wa.me/${DIRECT_WHATSAPP}?text=${encodeURIComponent(summaryText)}`

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summaryText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }

  const packages = [
    {
      title: 'البوفيهات المفتوحة',
      subtitle: 'للشركات، المناسبات، والتجمعات العائلية',
      desc: 'تشكيلة متكاملة من المقبلات الساخنة والباردة، الأطباق الرئيسية (مندي، مظبي، مدفون، مشويات)، والحلويات مع تجهيز وسخانات فاخرة.',
      icon: Utensils,
    },
    {
      title: 'السفر الملكية والولائم',
      subtitle: 'للأعراس والمناسبات الكبرى والضيافة الخاصة',
      desc: 'تقديم ملكي يليق بضيوفك مع عناية دقيقة بالتفاصيل والكميات والطعم الأصيل من مطبخ بيت الفخامة.',
      icon: Crown,
    },
  ]

  return (
    <div className="max-w-5xl mx-auto w-full px-3 md:px-8 pt-3 md:pt-6 pb-44 md:pb-16">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#121216] px-3.5 py-1.5 text-[12px] font-bold text-white/85 hover:border-primary/45 hover:text-primary active:scale-95"
        >
          <ArrowRight size={15} />
          <span>رجوع</span>
        </button>

        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-300">
          <Sparkles size={13} />
          قسم البوفيهات والولائم
        </span>
      </div>

      <section className="relative overflow-hidden rounded-3xl border border-primary/35 bg-gradient-to-b from-[#171309] via-[#0c0c0f] to-[#08080a] p-5 md:p-8 shadow-[0_24px_60px_-25px_rgba(212,164,23,0.35)]">
        <div className="flex flex-col items-center text-center">
          <div className="h-20 w-20 md:h-24 md:w-24 rounded-full overflow-hidden border-2 border-primary/60 bg-[#0d0d10] shadow-[0_0_30px_rgba(212,164,23,0.4)] flex items-center justify-center">
            {logoOk ? (
              <img
                src="/log.jpg"
                alt={settings?.restaurantName || BRAND?.name || 'مطاعم ومطابخ بيت الفخامة'}
                onError={() => setLogoOk(false)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="font-display text-2xl font-black text-amber-300">
                {(settings?.restaurantName || BRAND?.name || 'ب').slice(0, 1)}
              </span>
            )}
          </div>

          <h1 className="font-display gold-text mt-3 text-2xl md:text-4xl">
            بوفيهات وسفر ملكية
          </h1>
          <p className="mt-1.5 max-w-xl text-[12.5px] md:text-sm text-white/75 leading-relaxed">
            نرتّب مناسباتك وولائمك بأعلى مستوى من الفخامة والجودة — اختر باقة البوفيه المناسبة وتواصل لإتمام الحجز.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 w-full max-w-lg">
            <a
              href={`tel:${DIRECT_PHONE}`}
              aria-label="اتصال"
              title="اتصال"
              className="btn-gold inline-flex items-center justify-center gap-2 py-2.5 px-5 text-[13px] font-extrabold active:scale-95"
            >
              <Phone size={17} />
              <span>اتصال</span>
            </a>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="واتساب"
              title="واتساب"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2.5 px-5 text-[13px] font-extrabold text-emerald-300 hover:bg-emerald-500/25 active:scale-95"
            >
              <MessageCircle size={17} />
              <span>واتساب</span>
            </a>

            <button
              type="button"
              onClick={() => navigate('/booking?type=buffet')}
              className="btn-ghost inline-flex items-center justify-center gap-2 py-2.5 px-4 text-[13px] font-bold border-primary/40 text-amber-200 hover:border-primary active:scale-95"
            >
              <CalendarCheck size={16} />
              <span>نموذج الحجز</span>
            </button>
          </div>

          {(settings?.address || BRAND?.address) && (
            <p className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] text-white/55">
              <MapPin size={13} className="text-primary shrink-0" />
              <span>{settings?.address || BRAND.address}</span>
            </p>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-primary/30 bg-[#101015] p-4 md:p-6 shadow-[0_20px_50px_-28px_rgba(220,174,46,0.3)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-primary/35 bg-primary/12 text-primary">
              <Calculator size={19} />
            </span>
            <div>
              <h2 className="font-display text-lg md:text-xl gold-text">
                حاسبة باقات البوفيهات
              </h2>
              <p className="text-[11px] text-white/50">
                باقات محددة ومقفولة حسب عدد الضيوف وحالة العروض
              </p>
            </div>
          </div>

          {hasDiscount && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-3.5 py-1.5 text-[12px] font-black text-emerald-300 shadow-[0_0_20px_-6px_rgba(52,211,153,0.45)]">
              <Tag size={14} />
              <span>{promoBadgeText}</span>
            </span>
          )}
        </div>

        {/* شريط رحلة الحجز السريعة في 3 خطوات */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-[#14141b] p-2 text-[10.5px] sm:text-[11.5px]">
          <div className="rounded-xl border border-primary/35 bg-primary/10 px-2.5 py-1.5 text-center font-extrabold text-amber-200">
            1. اختر الباقة
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-center font-bold text-white/75">
            2. حدد التاريخ والمكان
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-center font-bold text-white/75">
            3. أرسل وأكّد مع الإدارة
          </div>
        </div>

        {/* شريط حالة حيّ يتفاعل مع الباقة المختارة والعرض والتاريخ */}
        <div
          className={`rounded-2xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] ${
            dateStatus.isPeak
              ? 'border-amber-400/55 bg-amber-500/12 text-amber-200'
              : hasDiscount
                ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
                : 'border-primary/30 bg-[#16140e] text-amber-200'
          }`}
        >
          <div className="flex items-center gap-2 font-extrabold">
            {dateStatus.isPeak ? (
              <Flame size={15} className="text-amber-300 shrink-0" />
            ) : (
              <Crown size={15} className="text-primary shrink-0" />
            )}
            <span>
              {dateStatus.isPeak
                ? 'التاريخ المختار يوم ذروة — مراجعة الإدارة مطلوبة لتأكيد التوافر'
                : hasDiscount
                  ? `${activePackage.label} • العرض التنافسي مفعّل وتوفر ${money(savedAmount)}`
                  : `${activePackage.label} • جاهز للتجهيز والتنسيق مع الإدارة`}
            </span>
          </div>
          <span className="text-[11px] font-black tabular-nums opacity-90">
            الإجمالي: {money(estimatedTotal)}
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <label className="text-[13px] font-extrabold text-white flex items-center gap-1.5">
              <Users size={15} className="text-primary" />
              <span>اختر باقة البوفيه</span>
            </label>
            <span className="text-[12px] font-extrabold text-amber-300">
              {activePackage.label}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {buffetCfg.tiers.map((pkg) => {
              const active = pkg.guests === selectedGuests
              const isPopular = pkg.guests === MOST_POPULAR_GUESTS
              const pkgHasDiscount =
                isPromoActive && pkg.marketOfferPerGuest < pkg.regularPerGuest
              const shownPerGuest = pkgHasDiscount
                ? pkg.marketOfferPerGuest
                : pkg.regularPerGuest
              const shownTotal = shownPerGuest * pkg.guests

              return (
                <button
                  key={pkg.guests}
                  type="button"
                  onClick={() => setSelectedGuests(pkg.guests)}
                  className={`min-h-[104px] rounded-2xl border p-3.5 text-center flex flex-col justify-between transition tabular-nums active:scale-[0.98] ${
                    active
                      ? 'border-[#f7e5ab] bg-gradient-to-b from-[#f6e3a6] via-[#dcae2e] to-[#c49212] text-[#17130a] shadow-[0_10px_24px_-8px_rgba(220,174,46,0.75)] ring-2 ring-amber-300/35'
                      : isPopular
                        ? 'border-amber-400/45 bg-[#191711] text-white hover:border-amber-300/75'
                        : 'border-white/15 bg-[#16161d] text-white hover:border-primary/50 hover:bg-[#1b1b24]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="text-[15.5px] font-black">{pkg.label}</span>
                    {pkgHasDiscount ? (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                          active
                            ? 'bg-emerald-950 text-emerald-200'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                        }`}
                      >
                        عرض
                      </span>
                    ) : isPopular ? (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-black ${
                          active
                            ? 'bg-black/20 text-[#17130a]'
                            : 'bg-amber-400/15 text-amber-300 border border-amber-400/35'
                        }`}
                      >
                        <Award size={10} />
                        <span>الأكثر طلباً</span>
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-2 w-full text-right">
                    <div className="flex items-baseline justify-end gap-2">
                      {pkgHasDiscount && (
                        <span
                          className={`text-[13.5px] font-extrabold line-through decoration-2 ${
                            active
                              ? 'text-rose-950/85 decoration-rose-900'
                              : 'text-rose-300/85 decoration-rose-400'
                          }`}
                        >
                          {pkg.regularPerGuest}
                        </span>
                      )}
                      <span
                        className={`text-[17px] font-black ${
                          active
                            ? 'text-[#17130a]'
                            : pkgHasDiscount
                              ? 'text-emerald-300'
                              : 'text-amber-300'
                        }`}
                      >
                        {shownPerGuest} ر.س
                      </span>
                      <span
                        className={`text-[11px] font-bold ${
                          active ? 'text-[#17130a]/75' : 'text-white/55'
                        }`}
                      >
                        / فرد
                      </span>
                    </div>

                    <div
                      className={`mt-1 text-[11.5px] font-extrabold ${
                        active ? 'text-[#17130a]/85' : 'text-white/70'
                      }`}
                    >
                      الإجمالي: {money(shownTotal)}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {nextPackage && perGuestDropToNext > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-2 text-[11.5px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-cyan-200">
                <TrendingDown size={15} className="text-cyan-300 shrink-0" />
                <span>
                  في باقة <strong>{nextPackage.label}</strong> ينزل سعر الفرد{' '}
                  <strong className="text-emerald-300">{perGuestDropToNext} ر.س</strong> ليصبح{' '}
                  <strong className="text-amber-300">{money(nextUnitPrice)}</strong> / فرد
                </span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedGuests(nextPackage.guests)}
                className="rounded-lg border border-cyan-300/45 bg-cyan-400/15 px-2.5 py-1 text-[11px] font-black text-cyan-200 hover:bg-cyan-400/25 active:scale-95"
              >
                جرّب {nextPackage.label}
              </button>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-primary/20 bg-[#141310] p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-amber-300">
              <ListChecks size={16} />
              <span>التصور المبدئي لباقة {activePackage.label}</span>
            </span>
            <span className="text-[11px] text-white/45">قابل للتخصيص</span>
          </div>
          <ul className="space-y-1.5 text-[12px] text-white/75 leading-relaxed">
            {highlights.map((line) => (
              <li key={line} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-primary/35 bg-[#16140f] p-3.5 md:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-black text-white">
              <Receipt size={16} className="text-primary" />
              <span>سعر باقة {activePackage.label}</span>
            </span>

            <div className="flex items-center gap-2 text-[15px] font-black tabular-nums">
              {hasDiscount && (
                <span className="line-through decoration-2 decoration-rose-400 text-rose-300/85">
                  {money(regularUnitPrice)}
                </span>
              )}
              <span
                className={
                  hasDiscount
                    ? 'text-emerald-300 text-[17px]'
                    : 'text-amber-300 text-[17px]'
                }
              >
                {money(unitPrice)} / فرد
              </span>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-stretch">
            <div className="rounded-xl border border-white/12 bg-black/45 px-3 py-2 flex items-center justify-between sm:flex-col sm:items-start sm:justify-center">
              <span className="text-[11px] font-bold text-white/55">الباقة المختارة</span>
              <span className="text-[15.5px] font-black text-white tabular-nums">
                {activePackage.label}
              </span>
            </div>

            <div className="rounded-xl border border-white/12 bg-black/45 px-3 py-2 flex flex-col justify-center gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-white/55">حالة التسعير</span>
                <span className="text-[12px] font-black text-amber-300">
                  {hasDiscount ? promoBadgeText : 'التسعير الأساسي'}
                </span>
              </div>
              {hasDiscount && savedAmount > 0 && (
                <div className="inline-flex items-center justify-between gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2 py-1 text-[12px] font-black text-emerald-300 tabular-nums">
                  <span>قيمة التوفير</span>
                  <span>
                    {money(savedAmount)}
                    {savingsPercent > 0 ? ` (${savingsPercent}%)` : ''}
                  </span>
                </div>
              )}
            </div>

            <div
              className={`rounded-xl border px-3 py-2 flex items-center justify-between sm:flex-col sm:items-start sm:justify-center ${
                hasDiscount
                  ? 'border-emerald-400/45 bg-emerald-500/10'
                  : 'border-amber-400/45 bg-amber-400/10'
              }`}
            >
              <span
                className={`text-[11px] font-bold ${
                  hasDiscount ? 'text-emerald-200/85' : 'text-amber-200/85'
                }`}
              >
                الإجمالي التقديري
              </span>
              <div className="flex items-baseline gap-2 tabular-nums">
                {hasDiscount && (
                  <span className="text-[16px] font-extrabold line-through decoration-2 decoration-rose-400 text-rose-300/85">
                    {money(regularTotal)}
                  </span>
                )}
                <span
                  className={`text-2xl font-black leading-none ${
                    hasDiscount ? 'text-emerald-300' : 'text-amber-300'
                  }`}
                >
                  {money(estimatedTotal)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/12 bg-[#131318] p-4 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-white">
              <CalendarCheck size={16} className="text-primary" />
              <span>تفاصيل الحجز وإرسال الملخّص</span>
            </span>

            {hasExtraInputs ? (
              <button
                type="button"
                onClick={handleResetDetails}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:border-amber-300/50 active:scale-95"
              >
                <RotateCcw size={12} />
                <span>إعادة ضبط</span>
              </button>
            ) : (
              <span className="text-[11px] text-white/45">اختياري قبل الإرسال</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-bold text-white/75 mb-1.5">
                تاريخ المناسبة
              </label>
              <input
                type="date"
                className="field"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />

              {eventDate ? (
                dateStatus.isPeak ? (
                  <div className="mt-2.5 rounded-2xl border-2 border-amber-400/75 bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-rose-500/10 p-3.5 shadow-[0_12px_30px_-12px_rgba(251,191,36,0.45)]">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1.5 text-[12.5px] font-black text-amber-300">
                        <Flame size={17} className="text-amber-300 shrink-0" />
                        <span>تنبيه ذروة وحجوزات مسبقة</span>
                      </span>
                      <span className="rounded-full border border-amber-300/45 bg-amber-400/20 px-2.5 py-0.5 text-[10.5px] font-black text-amber-200">
                        مراجعة الإدارة مطلوبة
                      </span>
                    </div>
                    <p className="text-[12px] font-bold leading-relaxed text-amber-100">
                      <strong>{dateStatus.reason}:</strong> هذا اليوم يشهد طلباً مرتفعاً وحجوزات نشطة في
                      المطبخ — يُرجى مراجعة الإدارة عبر الواتساب أو الاتصال لتأكيد إمكانية الحجز أو
                      ترتيب موعد بديل مناسب.
                    </p>
                  </div>
                ) : (
                  <div className="mt-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[11.5px] font-bold text-emerald-200">
                    التاريخ متاح للاستفسار — راجع الإدارة لتأكيد الحجز وتجهيز المطبخ في موعدك.
                  </div>
                )
              ) : (
                <div className="mt-2 space-y-1.5">
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11.5px] text-white/65">
                    بعض أيام الشهر ونهايات الأسبوع تكون ذروة وحجوزات نشطة؛ راجع الإدارة للتأكيد.
                  </div>
                  <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-bold text-cyan-200">
                    <ClockAlert size={14} className="text-cyan-300 shrink-0" />
                    <span>للمناسبات خلال أيام قليلة: راجع المطبخ سريعاً لتأكيد الجاهزية والأصناف.</span>
                  </div>
                </div>
              )}

              {eventDate && dateStatus.isUrgentSoon && (
                <div className="mt-2 flex items-start gap-2 rounded-xl border border-cyan-400/45 bg-cyan-500/15 px-3 py-2 text-[11.5px] font-extrabold text-cyan-200">
                  <ClockAlert size={15} className="text-cyan-300 shrink-0 mt-0.5" />
                  <span>
                    موعد قريب خلال أيام قليلة: يُفضّل التواصل السريع مع المطبخ لتأكيد توفر الأصناف والجاهزية.
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11.5px] text-white/60 mb-1">الحي أو الاستراحة</label>
              <input
                type="text"
                className="field"
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                placeholder="مثال: حي الورود / استراحة..."
              />
            </div>
          </div>

          <div>
            <label className="block text-[11.5px] text-white/60 mb-1">
              ملاحظات إضافية (أصناف مفضلة أو ترتيبات خاصة)
            </label>
            <input
              type="text"
              className="field"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: زيادة مندي لحم، سخانات ذهبية..."
            />
          </div>

          <pre className="whitespace-pre-wrap rounded-xl border border-white/10 bg-black/55 p-3 text-[11.5px] leading-relaxed text-white/80 font-sans">
            {summaryText}
          </pre>

          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/70">
            <ShieldCheck size={15} className="text-amber-300 shrink-0" />
            <span>
              <strong>احجز بثقة:</strong> التسعير تقديري ويُعتمد نهائياً بالاتفاق مع الإدارة، وتثبيت الموعد يتم بتأكيد الحجز عبر الواتساب أو الاتصال.
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-gold flex-1 py-2.5 px-4 rounded-xl text-[13px] font-extrabold inline-flex items-center justify-center gap-2 active:scale-95"
            >
              <MessageCircle size={17} />
              <span>إرسال الملخّص واتساب</span>
            </a>

            <button
              type="button"
              onClick={handleCopySummary}
              className="rounded-xl border border-white/15 bg-white/[0.04] py-2.5 px-4 text-[12.5px] font-bold text-white/85 hover:border-primary/40 inline-flex items-center justify-center gap-1.5 active:scale-95"
            >
              {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
              <span>{copied ? 'تم النسخ' : 'نسخ الملخّص'}</span>
            </button>
          </div>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {packages.map((pkg) => {
          const Icon = pkg.icon
          return (
            <div
              key={pkg.title}
              className="rounded-2xl border border-primary/20 bg-[#101014] p-4 md:p-5"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-primary/35 bg-primary/10 text-primary">
                  <Icon size={18} />
                </span>
                <div>
                  <h2 className="font-display text-lg gold-text leading-tight">
                    {pkg.title}
                  </h2>
                  <p className="text-[11px] text-white/50">{pkg.subtitle}</p>
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-white/75">
                {pkg.desc}
              </p>
            </div>
          )
        })}
      </section>

      <section id="buffet-videos" className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl md:text-2xl gold-text">
              مقاطع فيديو للمناسبات والسفر الملكية
            </h2>
            <p className="text-[11.5px] text-white/50">
              تغطيات ولقطات حقيقية لتجهيز المناسبات والولائم والسفر الملكية
            </p>
          </div>
        </div>
        <VideoShowcase />
      </section>

      {/* شريط سفلي عائم ذكي على الجوال للوصول السريع للإجمالي وزر الواتساب */}
      <div className="md:hidden fixed bottom-16 inset-x-3 z-30 rounded-2xl border border-primary/45 bg-[#0e0e13]/95 backdrop-blur-md px-3.5 py-2.5 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85)] flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <div className="text-[10.5px] font-bold text-white/60 truncate">
            {activePackage.label} • {hasDiscount ? promoBadgeText : 'التسعير الأساسي'}
          </div>
          <div
            className={`text-[15px] font-black tabular-nums leading-tight ${
              hasDiscount ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {money(estimatedTotal)}
          </div>
        </div>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-gold shrink-0 py-2 px-4 rounded-xl text-[12.5px] font-black inline-flex items-center gap-1.5 active:scale-95"
        >
          <MessageCircle size={16} />
          <span>واتساب</span>
        </a>
      </div>
    </div>
  )
                }
