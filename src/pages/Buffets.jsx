// Buffets.jsx
import { useEffect, useMemo, useState } from 'react'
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
} from 'lucide-react'
import { BRAND, money } from '../constants'
import { useSettings } from '../hooks/useSite'
import VideoShowcase from '../components/VideoShowcase'

const DIRECT_PHONE = '0558507929'
const DIRECT_WHATSAPP = '966558507929'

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

const DEFAULT_ROYAL_BANQUET_NOTES =
  'سفر ملكية وولائم بتقديم منسّق وأرز متنوع وإضافات السفرة الأساسية حسب حجم الباقة، وتُعتمد الكميات والأصناف النهائية عند تأكيد الحجز.'

function resolveBuffetConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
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
        : 'عرض السوق التنافسي',
    tiers,
    openBuffetNotes:
      typeof src.openBuffetNotes === 'string' && src.openBuffetNotes.trim()
        ? src.openBuffetNotes.trim()
        : DEFAULT_OPEN_BUFFET_NOTES,
    royalBanquetNotes:
      typeof src.royalBanquetNotes === 'string' && src.royalBanquetNotes.trim()
        ? src.royalBanquetNotes.trim()
        : DEFAULT_ROYAL_BANQUET_NOTES,
  }
}

function buildPackageHighlights(guests, serviceType, cfg) {
  const isRoyal = serviceType === 'سفرة ملكية'
  const isLarge = guests >= 150
  const isMedium = guests >= 50 && guests < 150
  const customNote = isRoyal ? cfg.royalBanquetNotes : cfg.openBuffetNotes

  if (isRoyal) {
    return [
      customNote,
      isLarge
        ? 'ذبائح وسفر ملكية متعددة بتقديم منسّق يليق بالأعداد الكبيرة'
        : isMedium
          ? 'تشكيلة سفر ملكية ولحوم وأطباق رئيسية مناسبة للعزائم والولائم'
          : 'سفرة ملكية متكاملة مناسبة للضيافة الخاصة والعزائم العائلية',
      'أرز مندي / بشاور / عسيري / مثلوثة حسب الاتفاق والتجهيز',
      'إضافات السفرة الأساسية وتُعتمد الكميات والأصناف النهائية عند تأكيد الحجز',
    ]
  }

  return [
    customNote,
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

  const [serviceType, setServiceType] = useState('بوفيه مفتوح')
  const [selectedGuests, setSelectedGuests] = useState(100)
  const [marketPromo, setMarketPromo] = useState(buffetCfg.marketPromoEnabled)
  const [eventDate, setEventDate] = useState('')
  const [locationNote, setLocationNote] = useState('')
  const [notes, setNotes] = useState('')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setMarketPromo(buffetCfg.marketPromoEnabled)
  }, [buffetCfg.marketPromoEnabled])

  const activePackage = useMemo(
    () =>
      buffetCfg.tiers.find((p) => p.guests === selectedGuests) || buffetCfg.tiers[2],
    [buffetCfg.tiers, selectedGuests]
  )

  const highlights = useMemo(
    () => buildPackageHighlights(activePackage.guests, serviceType, buffetCfg),
    [activePackage.guests, serviceType, buffetCfg]
  )

  const unitPrice = marketPromo
    ? activePackage.marketOfferPerGuest
    : activePackage.regularPerGuest

  const estimatedTotal = activePackage.guests * unitPrice
  const regularTotal = activePackage.guests * activePackage.regularPerGuest
  const savedAmount = Math.max(0, regularTotal - estimatedTotal)
  const activeModeLabel = marketPromo ? buffetCfg.marketPromoLabel : 'التسعير الأساسي'

  const summaryText = useMemo(() => {
    const lines = [
      `السلام عليكم، طلب استفسار بوفيه من ${settings?.restaurantName || BRAND?.name || 'مطاعم ومطابخ بيت الفخامة'}:`,
      `• نوع الخدمة: ${serviceType}`,
      `• باقة العدد: ${activePackage.label}`,
      `• نظام التسعير: ${activeModeLabel}`,
      `• سعر الفرد التقديري: ${money(unitPrice)}`,
      `• الإجمالي التقديري: ${money(estimatedTotal)}`,
    ]
    if (marketPromo && savedAmount > 0) {
      lines.push(`• قيمة التوفير التقديرية: ${money(savedAmount)}`)
    }
    if (eventDate) {
      lines.push(`• التاريخ: ${eventDate}`)
    }
    if (locationNote.trim()) {
      lines.push(`• الموقع / الاستراحة: ${locationNote.trim()}`)
    }
    if (notes.trim()) {
      lines.push(`• ملاحظات: ${notes.trim()}`)
    }
    lines.push('ملاحظة: المحتوى والكميات تقديرية وتُعتمد نهائياً بعد الاتفاق مع المطعم.')
    return lines.join('\n')
  }, [
    settings?.restaurantName,
    serviceType,
    activePackage.label,
    activeModeLabel,
    unitPrice,
    estimatedTotal,
    marketPromo,
    savedAmount,
    eventDate,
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
    <div className="max-w-5xl mx-auto w-full px-3 md:px-8 pt-3 md:pt-6 pb-32 md:pb-14">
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
            نرتّب مناسباتك وولائمك بأعلى مستوى من الفخامة والجودة — اختر عدد الضيوف المناسب وتواصل لإتمام الحجز.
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
                حاسبة باقات البوفيهات والولائم
              </h2>
              <p className="text-[11px] text-white/50">
                باقات محددة ومقفولة تناسب حجم المناسبة وحركة السوق
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMarketPromo((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[11.5px] font-extrabold transition active:scale-95 ${
              marketPromo
                ? 'border-amber-400/60 bg-amber-400/15 text-amber-300'
                : 'border-white/15 bg-white/[0.04] text-white/70 hover:text-white'
            }`}
          >
            <Tag size={13} />
            <span>{marketPromo ? `مفعّل: ${buffetCfg.marketPromoLabel}` : 'الوضع: التسعير الأساسي'}</span>
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[12px] font-bold text-white/80 mb-2">
              نوع الضيافة
            </label>
            <div className="grid grid-cols-2 gap-2">
              {['بوفيه مفتوح', 'سفرة ملكية'].map((type) => {
                const active = serviceType === type
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setServiceType(type)}
                    className={`rounded-xl border py-2.5 px-3 text-[12.5px] font-extrabold transition ${
                      active
                        ? 'border-[#f7e5ab] bg-gradient-to-b from-[#f6e3a6] via-[#dcae2e] to-[#c49212] text-[#17130a]'
                        : 'border-white/12 bg-white/[0.03] text-white/75 hover:border-primary/40'
                    }`}
                  >
                    {type}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-[12px] font-bold text-white/80 flex items-center gap-1.5">
                <Users size={14} className="text-primary" />
                <span>اختر باقة عدد الضيوف</span>
              </label>
              <span className="text-[11px] font-bold text-amber-300/90">
                {activePackage.label}
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {buffetCfg.tiers.map((pkg) => {
                const active = pkg.guests === selectedGuests
                return (
                  <button
                    key={pkg.guests}
                    type="button"
                    onClick={() => setSelectedGuests(pkg.guests)}
                    className={`rounded-xl border py-2.5 px-2 text-[12.5px] font-extrabold transition tabular-nums ${
                      active
                        ? 'border-[#f7e5ab] bg-gradient-to-b from-[#f6e3a6] via-[#dcae2e] to-[#c49212] text-[#17130a] shadow-[0_6px_18px_-6px_rgba(220,174,46,0.65)]'
                        : 'border-white/10 bg-white/[0.03] text-white/80 hover:border-primary/40'
                    }`}
                  >
                    {pkg.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-primary/20 bg-[#141310] p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-amber-300">
              <ListChecks size={16} />
              <span>التصور المبدئي لباقة {activePackage.label} ({serviceType})</span>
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

        <div className="rounded-2xl border border-primary/30 bg-[#16140f] p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-extrabold text-white">
              <Receipt size={16} className="text-primary" />
              <span>التقدير المالي للباقة</span>
            </span>
            <span className="text-[11.5px] font-bold text-primary">
              سعر الفرد: {money(unitPrice)}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5">
              <div className="text-[11px] text-white/55">الباقة المختارة</div>
              <div className="mt-0.5 text-[13.5px] font-extrabold text-white tabular-nums">
                {activePackage.label}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/40 px-3.5 py-2.5">
              <div className="text-[11px] text-white/55">نظام التسعير</div>
              <div className="mt-0.5 text-[12.5px] font-extrabold text-amber-300">
                {marketPromo ? (
                  <>
                    {buffetCfg.marketPromoLabel}
                    {savedAmount > 0 && (
                      <span className="text-emerald-300 mr-1.5">
                        (توفير {money(savedAmount)})
                      </span>
                    )}
                  </>
                ) : (
                  'التسعير الأساسي'
                )}
              </div>
            </div>

            <div className="rounded-xl border border-primary/35 bg-primary/10 px-3.5 py-2.5">
              <div className="text-[11px] text-amber-200/80">الإجمالي التقديري</div>
              <div className="mt-0.5 text-xl font-black text-amber-300 tabular-nums">
                {money(estimatedTotal)}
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
            <span className="text-[11px] text-white/45">اختياري قبل الإرسال</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] text-white/60 mb-1">تاريخ المناسبة</label>
              <input
                type="date"
                className="field"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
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
    </div>
  )
}
