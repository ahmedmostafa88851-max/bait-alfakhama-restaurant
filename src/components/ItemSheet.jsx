// ItemSheet.jsx
import { useEffect, useMemo, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { X, Plus, Minus, StickyNote, Sparkles, UtensilsCrossed, Flame } from 'lucide-react'
import { BRAND, money } from '../constants'
import { useCart } from '../hooks/useCart'
import { useSettings } from '../hooks/useSite'
import { db } from '../lib/db'
import { calculateSheetCalories, formatCalories } from '../lib/calories'
import SmartImage from './SmartImage'

const LOCAL_EXTRAS_KEY = 'fakhama_side_extras_v1'
const DELETED_EXTRAS_KEY = 'fakhama_deleted_side_extras_v1'

const SIDE_EXTRA_FONT_STYLE = {
  fontFamily: "'Aref Ruqaa', 'El Messiri', 'Cairo', sans-serif",
}

const BANQUET_TAG_CLASS =
  'not-italic font-bold tracking-normal text-[#f27d52] bg-[#f27d52]/12 border-[#f27d52]'

function buildGoldFallbackSvg(label = 'إضافة') {
  const safeLabel = String(label || 'إضافة').replace(/[<>&"]/g, '').slice(0, 24)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="260" viewBox="0 0 400 260">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#241c0a"/>
        <stop offset="55%" stop-color="#141418"/>
        <stop offset="100%" stop-color="#0b0b0e"/>
      </linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#f6e3a6"/>
        <stop offset="50%" stop-color="#dcae2e"/>
        <stop offset="100%" stop-color="#b88412"/>
      </linearGradient>
    </defs>
    <rect width="400" height="260" fill="url(#bg)"/>
    <rect x="14" y="14" width="372" height="232" rx="20" fill="none" stroke="url(#gold)" stroke-opacity="0.45" stroke-width="2"/>
    <circle cx="200" cy="102" r="34" fill="#dcae2e" fill-opacity="0.14" stroke="url(#gold)" stroke-opacity="0.6" stroke-width="1.5"/>
    <path d="M184 106h32M187 106c0-9 6-15 13-15s13 6 13 15" fill="none" stroke="url(#gold)" stroke-width="2.5" stroke-linecap="round"/>
    <text x="200" y="166" text-anchor="middle" fill="#f5deb3" font-family="Cairo, Arial, sans-serif" font-size="22" font-weight="700">${safeLabel}</text>
    <text x="200" y="194" text-anchor="middle" fill="#dcae2e" fill-opacity="0.75" font-family="Cairo, Arial, sans-serif" font-size="13">بيت الفخامة</text>
  </svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const FIXED_EXTRA_IMAGES_BY_ID = {
  'kashna-onion': '',
  'daqqah-hot': '',
  'salad-spicy': '',
  'cucumber-yogurt': '',
  'edam-sm': '',
  'edam-lg': '',
  'dessert-sm': '',
  'dessert-lg': '',
}

const FIXED_EXTRA_IMAGES_BY_NAME = {
  'كشنة بصل': '',
  'دقة / صوص حار': '',
  'سلطة حار': '',
  'خيار باللبن': '',
  'إيدام – صغير': '',
  'إيدام – كبير': '',
  'حلى صغير': '',
  'حلى كبير': '',
}

function readList(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function normalizeText(val) {
  return typeof val === 'string' ? val.trim() : ''
}

function canonicalName(val = '') {
  return String(val || '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

function fixRiceLabel(rawLabel = '') {
  const txt = normalizeText(rawLabel)
  if (!txt) return ''
  return txt
    .replace(/رز\s*متلوكة/gi, 'رز مثلوثة')
    .replace(/متلوكة/gi, 'مثلوثة')
    .replace(/رز\s*بخاري/gi, 'رز عسيري')
    .replace(/بخاري/gi, 'عسيري')
}

function sanitizePathOrUrl(raw) {
  let clean = normalizeText(raw)
  if (!clean) return ''
  if (clean.startsWith('blob:')) return ''
  if (/^(https?:\/\/|data:image\/)/i.test(clean)) return clean
  clean = clean.replace(/^\.\/+/, '').replace(/^public\/+/i, '')
  if (!clean.startsWith('/')) clean = `/${clean}`
  return clean
}

function isValidImageUrl(url) {
  const clean = normalizeText(url)
  if (!clean) return false
  if (clean.startsWith('blob:')) return false
  return /^https?:\/\//i.test(clean) || clean.startsWith('/') || clean.startsWith('data:image/')
}

function extractFromAnySource(val) {
  if (!val) return ''
  if (typeof val === 'string') {
    const trimmed = val.trim()
    if (!trimmed) return ''
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        return extractFromAnySource(JSON.parse(trimmed))
      } catch {
        return ''
      }
    }
    const normalized = sanitizePathOrUrl(trimmed)
    return isValidImageUrl(normalized) ? normalized : ''
  }
  if (Array.isArray(val)) {
    for (const item of val) {
      const found = extractFromAnySource(item)
      if (found) return found
    }
    return ''
  }
  if (typeof val === 'object') {
    const fields = [
      val.image,
      val.imageUrl,
      val.image_url,
      val.url,
      val.src,
      val.img,
      val.photo,
      val.photoUrl,
      val.photo_url,
      val.thumb,
      val.thumbnail,
      val.pic,
      val.picture,
      val.media,
      val.path,
      val.data?.image,
      val.data?.imageUrl,
      val.data?.image_url,
      val.data?.url,
    ]
    for (const f of fields) {
      const found = extractFromAnySource(f)
      if (found) return found
    }
  }
  return ''
}

function resolveImageUrl(...candidates) {
  for (const c of candidates) {
    const found = extractFromAnySource(c)
    if (found) return found
  }
  return ''
}

function resolveExtraFallbackImage(id, label) {
  const idKey = id != null ? String(id).trim() : ''
  const nameKey = normalizeText(label)
  return (
    resolveImageUrl(
      idKey ? FIXED_EXTRA_IMAGES_BY_ID[idKey] : '',
      nameKey ? FIXED_EXTRA_IMAGES_BY_NAME[nameKey] : '',
    ) || buildGoldFallbackSvg(nameKey || 'إضافة')
  )
}

function toNumber(val, fallback = 0) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^\d.-]/g, '')
    const n = Number(cleaned)
    return Number.isFinite(n) ? n : fallback
  }
  return fallback
}

function isHalfLabel(label = '') {
  const txt = String(label).trim()
  return txt.includes('نصف') || txt.includes('نص') || txt.includes('0.5')
}

function extractRiceLimitFromRow(row, count = 1) {
  const safeCount = Math.max(1, toNumber(count, 1))
  const label = canonicalName(row?.label || row?.name || '')

  if (/ربع/.test(label)) return 4 * safeCount
  if (isHalfLabel(label)) return 8 * safeCount
  if (/(تيس|ذبيح|كامل|وليم)/.test(label)) return 16 * safeCount
  if (/نفر/.test(label) && !/\d+\s*نفر/.test(label)) return 1 * safeCount

  const directLimit = toNumber(row?.riceLimit ?? row?.maxRice ?? row?.riceCount, 0)
  if (directLimit > 0) return directLimit * safeCount

  const rawLabel = String(row?.label || row?.name || '').trim()
  const numMatch = rawLabel.match(/(\d+)\s*(?:نفر|انفار|أنفار|حصص|حصة|صحن|صحون)/i)
  if (numMatch) {
    return toNumber(numMatch[1], 1) * safeCount
  }

  const mult = toNumber(row?.mult, 1)
  return Math.max(1, Math.round(mult * safeCount))
}

function isSamosaItem(item) {
  if (!item) return false
  const text = `${item?.name || ''} ${item?.title || ''} ${item?.category || ''}`
  return /سمبوسة|سمبوسه|samosa/i.test(text)
}

function isAppetizerCategoryItem(item) {
  if (!item || isSamosaItem(item)) return false
  const cat = String(item?.category || '').toLowerCase()
  if (/appetizer|appetizers|starter|starters|مقبلات/i.test(cat)) {
    return true
  }
  const nameOrTitle = `${item?.name || ''} ${item?.title || ''}`
  return /مقبلات/i.test(nameOrTitle)
}

function isSamosaOrAppetizerItem(item) {
  return isSamosaItem(item) || isAppetizerCategoryItem(item)
}

function isGrillOnlyItem(item) {
  if (!item || isSamosaOrAppetizerItem(item)) return false
  const cat = String(item?.category || '').toLowerCase()
  if (/grill|grills|bbq|مشاوي|مشويات|كباب/.test(cat)) return true
  const nameAndCat = `${item?.name || ''} ${item?.category || ''}`
  if (/مشويات|مشوي|مشاوي|كباب|أوصال|اوصال|شيش|ريش|طرب/i.test(nameAndCat)) {
    return true
  }
  const descOnly = String(item?.desc || '')
  if (/مشويات|كباب|شيش طاووق|أوصال|اوصال/i.test(descOnly) && !/دجاج|فروج/i.test(nameAndCat)) {
    return true
  }
  return false
}

function isChickenItem(item) {
  if (!item || isSamosaOrAppetizerItem(item) || isGrillOnlyItem(item)) return false
  const cat = String(item?.category || '').toLowerCase()
  if (cat === 'chicken' || /chicken|دجاج|فروج|شواية|شوايه/i.test(cat)) return true
  if (item?.isChicken === true) return true
  const text = `${item?.name || ''} ${item?.desc || ''} ${item?.title || ''}`
  if (/دجاج|فروج|شواية|شوايه|فحم|ع الفحم|على الفحم/i.test(text)) {
    return true
  }
  return false
}

function isEdamOrSideItem(item) {
  if (isSamosaOrAppetizerItem(item) || isChickenItem(item) || isGrillOnlyItem(item)) {
    return false
  }
  const cat = String(item?.category || '').toLowerCase()
  if (
    /edam|edams|side|sides|salad|salads|soup|soups|dessert|desserts|drink|drinks|إيدام|ايدام|إيدامات|ايدامات|سلطات|شوربة|حلى|مشروبات/i.test(
      cat,
    )
  ) {
    return true
  }
  const combined = `${item?.name || ''} ${item?.category || ''}`
  return /إيدام|ايدام|إيدامات|ايدامات|مرق|سلطة|سلطه|شوربة|شوربه|حلى|مشروب|عصير/i.test(
    combined,
  )
}

function isMeatDishItem(item) {
  if (
    isSamosaOrAppetizerItem(item) ||
    isChickenItem(item) ||
    isGrillOnlyItem(item) ||
    isEdamOrSideItem(item)
  ) {
    return false
  }
  const cat = String(item?.category || '').toLowerCase()
  if (/meat|لحم|لحوم|ذبايح|ذبائح/.test(cat)) return true
  const combined = `${item?.name || ''} ${item?.category || ''} ${item?.desc || ''}`
  return /لحم|لحوم|تيس|حاشي|نعيمي|هرفي|ذبيحة|ذبايح|مندي|مظبي|مضغوط|حنيذ|وليمة|وليمه|بوفيه/i.test(
    combined,
  )
}

function getSmartExtraRank(item, extraLabel = '') {
  const dishText = canonicalName(`${item?.name || ''} ${item?.category || ''} ${item?.desc || ''}`)
  const extraText = canonicalName(extraLabel)

  const wantsMeatPairings = /(لحم|حاشي|نعيمي|هرفي|تيس|ذبيح|مندي|مظبي|مضغوط|حنيذ|وليم|بوفيه)/.test(
    dishText,
  )
  const wantsGrillPairings = /(مشو|كباب|اوصال|شيش|ريش|طرب|دجاج|فحم|شواي)/.test(dishText)

  if (wantsMeatPairings) {
    if (/(لبن|زبادي|رايب|خيار باللبن)/.test(extraText)) return { priority: 1, tag: 'مناسب للحوم' }
    if (/(سلط|حار|دقوس)/.test(extraText)) return { priority: 2, tag: 'مناسب للحوم' }
    if (/(كشن|ايدام|مرق)/.test(extraText)) return { priority: 3, tag: 'مناسب للحوم' }
    return { priority: 10, tag: '' }
  }

  if (wantsGrillPairings) {
    if (/(سلط|حار|دقوس|خيار باللبن)/.test(extraText)) return { priority: 1, tag: 'مناسب للمشويات' }
    if (/(كشن|ايدام|مرق)/.test(extraText)) return { priority: 2, tag: 'مناسب للمشويات' }
    return { priority: 10, tag: '' }
  }

  return { priority: 5, tag: '' }
}

function resolveItemPrice(item) {
  const direct = toNumber(item?.price ?? item?.basePrice ?? item?.cost ?? item?.amount, 0)
  if (direct > 0) return direct

  if (Array.isArray(item?.options) && item.options.length) {
    const sizeOpts = item.options.filter((o) => (o.group || 'size') === 'size')
    for (const opt of sizeOpts) {
      const p = toNumber(opt?.price, 0)
      if (p > 0) return p
    }
  }

  if (Array.isArray(item?.sizes) && item.sizes.length) {
    for (const sz of item.sizes) {
      const p = toNumber(sz?.price ?? sz?.amount ?? sz?.cost, 0)
      if (p > 0) {
        const mult = toNumber(sz?.mult, isHalfLabel(sz?.label || sz?.name) ? 0.5 : 1)
        return mult > 0 ? Math.round(p / mult) : p
      }
    }
  }

  if (isChickenItem(item)) {
    return 30
  }

  return 0
}

const CHICKEN_TILE_PORTIONS = [
  { id: 'chicken-0.5', label: 'نصف حبة سادة', mult: 0.5 },
  { id: 'chicken-1', label: 'حبة سادة', mult: 1 },
  { id: 'chicken-1.5', label: 'حبة ونصف سادة', mult: 1.5 },
  { id: 'chicken-2', label: 'حبتين سادة', mult: 2 },
  { id: 'chicken-2.5', label: 'حبتين ونص سادة', mult: 2.5 },
  { id: 'chicken-3', label: '3 حبات سادة', mult: 3 },
]

const SAMOSA_THREE_TILES = [
  { id: 'samosa-meat', label: 'لحم' },
  { id: 'samosa-chicken', label: 'دجاج' },
  { id: 'samosa-cheese', label: 'جبن' },
]

const DEFAULT_RICE_OPTIONS = [
  { id: 'rice-peshawar', label: 'رز بشاور', price: 7 },
  { id: 'rice-mandi', label: 'رز مندي', price: 7 },
  { id: 'rice-asiri', label: 'رز عسيري', price: 7 },
  { id: 'rice-mathlootha-peshawar', label: 'رز مثلوثة بشاور', price: 9 },
  { id: 'rice-mathlootha-mandi', label: 'رز مثلوثة مندي', price: 9 },
]

const DEFAULT_SIDE_EXTRAS = [
  { id: 'kashna-onion', label: 'كشنة بصل', price: 3, promoTag: 'مناسبة للولائم', image: '', sort: 1 },
  { id: 'daqqah-hot', label: 'دقة / صوص حار', price: 3, promoTag: 'مناسبة للولائم', image: '', sort: 2 },
  { id: 'salad-spicy', label: 'سلطة حار', price: 4, promoTag: 'مناسبة للولائم', image: '', sort: 3 },
  { id: 'cucumber-yogurt', label: 'خيار باللبن', price: 5, promoTag: 'مناسبة للولائم', image: '', sort: 4 },
  { id: 'edam-sm', label: 'إيدام – صغير', price: 4, promoTag: '', image: '', sort: 5 },
  { id: 'edam-lg', label: 'إيدام – كبير', price: 6, promoTag: 'مناسبة للولائم', image: '', sort: 6 },
  { id: 'dessert-sm', label: 'حلى صغير', price: 3, promoTag: '', image: '', sort: 7 },
  { id: 'dessert-lg', label: 'حلى كبير', price: 6, promoTag: 'مناسبة للولائم', image: '', sort: 8 },
]

function ExtraCardImage({ src, fallbackSrc, alt }) {
  const resolved = resolveImageUrl(src)
  const initialSrc = resolved || fallbackSrc
  const [currentSrc, setCurrentSrc] = useState(initialSrc)

  useEffect(() => {
    const nextResolved = resolveImageUrl(src)
    setCurrentSrc(nextResolved || fallbackSrc)
  }, [src, fallbackSrc])

  const handleError = () => {
    if (currentSrc !== fallbackSrc) {
      setCurrentSrc(fallbackSrc)
    }
  }

  return (
    <div className="relative h-24 w-full overflow-hidden rounded-xl bg-[#111116] mb-2.5 border border-primary/15">
      <SmartImage
        src={currentSrc}
        fallbackSrc={fallbackSrc}
        onError={handleError}
        alt={alt}
        className="h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/65 to-transparent" />
    </div>
  )
}

function QuantityStepper({ value, min = 0, max = 99, onChange, size = 'md' }) {
  const current = toNumber(value, 0)
  const isSmall = size === 'sm'
  const btnCls = isSmall
    ? 'h-7 w-7 rounded-lg text-white/80 hover:text-primary hover:bg-primary/10'
    : 'h-8 w-8 rounded-lg text-[#17130a] bg-gradient-to-b from-[#f7e5ab] to-[#d9aa28] hover:brightness-105 shadow-sm'

  return (
    <div
      className={`inline-flex items-center shrink-0 ${
        isSmall
          ? 'rounded-xl border border-white/15 bg-white/[0.04] p-0.5 gap-1'
          : 'rounded-xl border border-primary/35 bg-white/[0.03] p-1 gap-1.5'
      }`}
    >
      <button
        type="button"
        disabled={current <= min}
        onClick={() => onChange(Math.max(min, current - 1))}
        aria-label="تقليل الكمية"
        className={`grid place-items-center transition active:scale-95 disabled:opacity-35 disabled:pointer-events-none ${btnCls}`}
      >
        <Minus size={isSmall ? 13 : 15} strokeWidth={2.5} />
      </button>

      <span
        className={`${
          isSmall ? 'min-w-5 text-[12px]' : 'min-w-6 text-[13.5px]'
        } text-center font-extrabold text-white tabular-nums`}
      >
        {current}
      </span>

      <button
        type="button"
        disabled={current >= max}
        onClick={() => onChange(Math.min(max, current + 1))}
        aria-label="زيادة الكمية"
        className={`grid place-items-center transition active:scale-95 disabled:opacity-35 disabled:pointer-events-none ${btnCls}`}
      >
        <Plus size={isSmall ? 13 : 15} strokeWidth={2.5} />
      </button>
    </div>
  )
}

function SectionCard({ icon: Icon, title, hint, children }) {
  return (
    <section className="rounded-2xl border border-primary/20 bg-[#121216]/90 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
      <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          {Icon && (
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-primary/30 bg-primary/12 text-primary shrink-0">
              <Icon size={14} />
            </span>
          )}
          <h4 className="text-[14px] font-extrabold text-white truncate">{title}</h4>
        </div>
        {hint && (
          <span className="shrink-0 text-[11px] font-medium text-white/45">{hint}</span>
        )}
      </div>
      {children}
    </section>
  )
}

export default function ItemSheet({ item, image, onClose }) {
  const { add } = useCart()
  const { settings } = useSettings()

  const [remoteExtras, setRemoteExtras] = useState([])
  const [localExtras, setLocalExtras] = useState(() => readList(LOCAL_EXTRAS_KEY))
  const [deletedExtraIds, setDeletedExtraIds] = useState(() =>
    readList(DELETED_EXTRAS_KEY).map(String),
  )

  const loadRemoteExtras = useCallback(async () => {
    try {
      const fetchFn =
        typeof db?.selectShared === 'function'
          ? db.selectShared.bind(db)
          : db?.listShared?.bind(db)
      if (!fetchFn) return
      const rows = await fetchFn('side_extras')
      if (Array.isArray(rows)) {
        setRemoteExtras(rows.filter(Boolean))
      }
    } catch {
      // الاعتماد على النسخة المحلية في حال تعذر الجلب
    }
  }, [])

  useEffect(() => {
    if (!item) return
    setLocalExtras(readList(LOCAL_EXTRAS_KEY))
    setDeletedExtraIds(readList(DELETED_EXTRAS_KEY).map(String))
    loadRemoteExtras()

    let unsub = null
    if (typeof db?.subscribeShared === 'function') {
      try {
        unsub = db.subscribeShared('side_extras', (ev) => {
          if (Array.isArray(ev?.rows)) {
            setRemoteExtras(ev.rows.filter(Boolean))
          } else {
            loadRemoteExtras()
          }
        })
      } catch {
        // تجاهل خطأ الاشتراك اللحظي
      }
    }
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [item, loadRemoteExtras])

  useEffect(() => {
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LOCAL_EXTRAS_KEY) {
        setLocalExtras(readList(LOCAL_EXTRAS_KEY))
      }
      if (!e || !e.key || e.key === DELETED_EXTRAS_KEY) {
        setDeletedExtraIds(readList(DELETED_EXTRAS_KEY).map(String))
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const isSamosa = useMemo(() => isSamosaItem(item), [item])
  const isAppetizer = useMemo(() => isAppetizerCategoryItem(item), [item])
  const isSamosaOrAppetizer = isSamosa || isAppetizer
  const isChicken = useMemo(() => isChickenItem(item), [item])
  const isMeatDish = useMemo(() => isMeatDishItem(item), [item])
  const isGrillOnly = useMemo(() => isGrillOnlyItem(item), [item])
  const isEdamOrSide = useMemo(() => isEdamOrSideItem(item), [item])
  const supportsRice =
    !isSamosaOrAppetizer && !isGrillOnly && !isEdamOrSide && (isChicken || isMeatDish)

  const managedSideExtras = useMemo(() => {
    const deletedSet = new Set(deletedExtraIds.map(String))
    const hasCustomData = remoteExtras.length > 0 || localExtras.length > 0
    const sourceList = hasCustomData
      ? [...remoteExtras, ...localExtras]
      : DEFAULT_SIDE_EXTRAS

    const map = new Map()
    const nameIndex = new Map()

    for (const rawRow of sourceList) {
      if (!rawRow || typeof rawRow !== 'object') continue
      const row =
        rawRow.data && typeof rawRow.data === 'object' ? { ...rawRow.data, ...rawRow } : rawRow
      const label = normalizeText(row.label || row.name || '')
      const canon = canonicalName(label)
      const idKey = row.id != null ? String(row.id).trim() : canon
      const existingKey =
        map.has(idKey) ? idKey : canon && nameIndex.has(canon) ? nameIndex.get(canon) : idKey

      if (deletedSet.has(idKey) || deletedSet.has(existingKey)) continue
      if (row.available === false) continue
      if (!label && !existingKey) continue

      const prev = map.get(existingKey)
      const finalLabel = label || prev?.label || 'إضافة'
      const price = toNumber(row.price ?? row.amount, prev ? prev.price : 0)
      const fallbackImg = resolveExtraFallbackImage(existingKey, finalLabel)
      const img = resolveImageUrl(row, prev?.image) || fallbackImg
      const sort = toNumber(row.sort, prev ? prev.sort : 99)
      const defaultPromo =
        DEFAULT_SIDE_EXTRAS.find((d) => canonicalName(d.label) === canonicalName(finalLabel))
          ?.promoTag || ''
      const promoTag =
        row.promoTag !== undefined
          ? normalizeText(row.promoTag)
          : prev?.promoTag ?? defaultPromo

      const smart = getSmartExtraRank(item, finalLabel)

      const entry = {
        id: existingKey,
        label: finalLabel,
        price,
        promoTag,
        smartTag: smart.tag,
        smartPriority: smart.priority,
        image: img,
        fallbackImage: fallbackImg,
        sort,
      }

      map.set(existingKey, entry)
      if (canon) nameIndex.set(canon, existingKey)
    }

    const list = Array.from(map.values())
    return list.sort((a, b) => {
      if (a.smartPriority !== b.smartPriority) return a.smartPriority - b.smartPriority
      return (a.sort || 0) - (b.sort || 0)
    })
  }, [remoteExtras, localExtras, deletedExtraIds, item])

  const basePrice = useMemo(() => resolveItemPrice(item), [item])

  const itemOptions = useMemo(() => {
    return Array.isArray(item?.options)
      ? item.options.filter((o) => String(o?.label || '').trim())
      : []
  }, [item?.options])

  const sizeRows = useMemo(() => {
    if (isChicken) {
      const unitFullPrice = basePrice > 0 ? basePrice : 30
      return CHICKEN_TILE_PORTIONS.map((p) => ({
        id: p.id,
        label: p.label,
        price: Math.round(unitFullPrice * p.mult),
        mult: p.mult,
        maxQty: 10,
      }))
    }

    if (isSamosa) {
      const unitPrice = basePrice > 0 ? basePrice : 12
      const optionSizes = itemOptions.filter((o) => (o.group || 'size') === 'size')
      const pickPriceByType = (typeKey) => {
        const matched = optionSizes.find((o) => {
          const lbl = String(o.label || '')
          if (typeKey === 'meat') return /لحم/i.test(lbl)
          if (typeKey === 'chicken') return /دجاج|فروج/i.test(lbl)
          if (typeKey === 'cheese') return /جبن|جبنة|جبنه/i.test(lbl)
          return false
        })
        const p = toNumber(matched?.price, 0)
        return p > 0 ? p : unitPrice
      }

      return SAMOSA_THREE_TILES.map((t) => ({
        id: t.id,
        label: t.label,
        price:
          t.id === 'samosa-meat'
            ? pickPriceByType('meat')
            : t.id === 'samosa-chicken'
              ? pickPriceByType('chicken')
              : pickPriceByType('cheese'),
        mult: 1,
        maxQty: 50,
      }))
    }

    const optionSizes = itemOptions.filter((o) => (o.group || 'size') === 'size')
    if (optionSizes.length > 0) {
      return optionSizes.map((o, idx) => {
        const rawLabel = o.label.trim()
        const price = toNumber(o.price, 0)
        const mult = isHalfLabel(rawLabel) ? 0.5 : 1
        return {
          id: o.id || `opt-size-${idx}`,
          label: rawLabel,
          price,
          mult,
          maxQty: 50,
          note: o.note || '',
        }
      })
    }

    if (Array.isArray(item?.sizes) && item.sizes.length) {
      return item.sizes.map((sz, idx) => {
        const rawLabel = sz?.label || sz?.name || 'حجم'
        const rawP = toNumber(sz?.price ?? sz?.amount ?? sz?.cost, 0)
        const mult = toNumber(sz?.mult, isHalfLabel(rawLabel) ? 0.5 : 1)
        const computedPrice = rawP > 0 ? rawP : Math.round(basePrice * mult)
        return {
          id: sz?.id || rawLabel || `size-${idx}`,
          label: rawLabel,
          price: computedPrice,
          mult,
          maxQty: 50,
        }
      })
    }

    if (basePrice > 0) {
      if (isGrillOnly || isMeatDish) {
        return [
          { id: 'nafar', label: 'نفر', price: basePrice, mult: 1, maxQty: 50 },
          { id: 'half-kg', label: 'نص كيلو', price: Math.round(basePrice * 2), mult: 2, maxQty: 50 },
          { id: 'one-kg', label: 'كيلو', price: Math.round(basePrice * 4), mult: 4, maxQty: 50 },
          {
            id: 'one-half-kg',
            label: 'كيلو ونص',
            price: Math.round(basePrice * 6),
            mult: 6,
            maxQty: 50,
          },
        ]
      }
      return [{ id: 'std', label: 'طلب', price: basePrice, mult: 1, maxQty: 50 }]
    }

    return []
  }, [itemOptions, item?.sizes, basePrice, isChicken, isSamosa, isMeatDish, isGrillOnly])

  const useThreeColGrid = useMemo(() => {
    return isChicken || isSamosa
  }, [isChicken, isSamosa])

  const useFourColGrid = useMemo(() => {
    return !useThreeColGrid && !isAppetizer && sizeRows.length > 1
  }, [useThreeColGrid, isAppetizer, sizeRows.length])

  const useAppetizerGrid = useMemo(() => {
    return !useThreeColGrid && isAppetizer && sizeRows.length > 0
  }, [useThreeColGrid, isAppetizer, sizeRows.length])

  const riceOptions = useMemo(() => {
    if (!supportsRice) return []

    const optionChoices = itemOptions.filter((o) => o.group === 'choice')
    if (optionChoices.length > 0) {
      return optionChoices
        .filter((o) => !/سادة|ساده|بدون رز/i.test(o.label))
        .map((o, idx) => ({
          id: o.id || `choice-${idx}`,
          label: fixRiceLabel(o.label.trim()),
          price: toNumber(o.price, 0),
          image: resolveImageUrl(o, o.image, o.imageUrl),
        }))
    }

    if (Array.isArray(item?.riceOptions) && item.riceOptions.length) {
      return item.riceOptions
        .filter((r) => !/سادة|ساده|بدون رز/i.test(r?.label || r?.name || ''))
        .map((r, idx) => ({
          id: r?.id || r?.label || `rice-${idx}`,
          label: fixRiceLabel(r?.label || r?.name || 'رز'),
          price: toNumber(r?.price ?? r?.amount, 0),
          image: resolveImageUrl(r, r?.image, r?.imageUrl),
        }))
    }

    if (isChicken) return DEFAULT_RICE_OPTIONS
    if (isMeatDish) {
      return DEFAULT_RICE_OPTIONS.map((r) => ({ ...r, price: 0 }))
    }
    return []
  }, [supportsRice, itemOptions, item?.riceOptions, isMeatDish, isChicken])

  const sideExtras = useMemo(() => {
    const findManagedMatch = (id, label) => {
      const canon = canonicalName(label)
      return managedSideExtras.find(
        (m) =>
          (id && String(m.id) === String(id)) ||
          (canon && canonicalName(m.label) === canon),
      )
    }

    const optionExtras = itemOptions.filter((o) => o.group === 'extra')
    if (optionExtras.length > 0) {
      return optionExtras
        .map((o, idx) => {
          const label = o.label.trim()
          const matched = findManagedMatch(o.id, label)
          const fallbackImg = matched?.fallbackImage || resolveExtraFallbackImage(o.id, label)
          const resolvedImg =
            resolveImageUrl(matched?.image, o, o.image, o.imageUrl) || fallbackImg
          const smart = getSmartExtraRank(item, matched?.label || label)
          return {
            id: matched?.id || o.id || `extra-${idx}`,
            label: matched?.label || label,
            price: matched ? matched.price : toNumber(o.price, 0),
            promoTag: matched ? matched.promoTag : '',
            smartTag: matched?.smartTag || smart.tag,
            smartPriority: matched?.smartPriority ?? smart.priority,
            image: resolvedImg,
            fallbackImage: fallbackImg,
          }
        })
        .sort((a, b) => a.smartPriority - b.smartPriority)
    }

    if (Array.isArray(item?.extras) && item.extras.length) {
      return item.extras
        .map((ex, idx) => {
          const label = ex?.label || ex?.name || 'إضافة'
          const matched = findManagedMatch(ex?.id, label)
          const fallbackImg = matched?.fallbackImage || resolveExtraFallbackImage(ex?.id, label)
          const resolvedImg =
            resolveImageUrl(matched?.image, ex, ex?.image, ex?.imageUrl) || fallbackImg
          const smart = getSmartExtraRank(item, matched?.label || label)
          return {
            id: matched?.id || ex?.id || label || `extra-${idx}`,
            label: matched?.label || label,
            price: matched ? matched.price : toNumber(ex?.price ?? ex?.amount, 0),
            promoTag: matched ? matched.promoTag : normalizeText(ex?.promoTag),
            smartTag: matched?.smartTag || smart.tag,
            smartPriority: matched?.smartPriority ?? smart.priority,
            image: resolvedImg,
            fallbackImage: fallbackImg,
          }
        })
        .sort((a, b) => a.smartPriority - b.smartPriority)
    }

    return managedSideExtras
  }, [itemOptions, item?.extras, managedSideExtras, item])

  const [sizeCounts, setSizeCounts] = useState({})
  const [riceCounts, setRiceCounts] = useState({})
  const [lastRiceId, setLastRiceId] = useState('')
  const [extraCounts, setExtraCounts] = useState({})
  const [orderQty, setOrderQty] = useState(1)
  const [notes, setNotes] = useState('')

  const meatRiceLimit = useMemo(() => {
    if (!isMeatDish) return 0
    let totalLimit = 0
    for (const row of sizeRows) {
      const c = toNumber(sizeCounts[row.id], 0)
      if (c > 0) {
        totalLimit += extractRiceLimitFromRow(row, c)
      }
    }
    return totalLimit > 0 ? totalLimit : 1
  }, [isMeatDish, sizeRows, sizeCounts])

  const selectedRiceTotal = useMemo(() => {
    return riceOptions.reduce((sum, r) => sum + toNumber(riceCounts[r.id], 0), 0)
  }, [riceOptions, riceCounts])

  useEffect(() => {
    if (!isMeatDish || meatRiceLimit <= 0) return
    if (selectedRiceTotal <= meatRiceLimit) return

    let excess = selectedRiceTotal - meatRiceLimit
    setRiceCounts((prev) => {
      const next = { ...prev }
      for (const r of riceOptions) {
        if (excess <= 0) break
        const current = toNumber(next[r.id], 0)
        if (current > 0) {
          const take = Math.min(current, excess)
          const left = current - take
          excess -= take
          if (left <= 0) delete next[r.id]
          else next[r.id] = left
        }
      }
      return next
    })
  }, [isMeatDish, meatRiceLimit, selectedRiceTotal, riceOptions])

  useEffect(() => {
    if (!item) return
    const initialSizes = {}
    if (isChicken) {
      initialSizes['chicken-1'] = 1
    } else if (isSamosa) {
      initialSizes['samosa-meat'] = 1
    } else if (sizeRows.length > 0) {
      initialSizes[sizeRows[0].id] = 1
    }
    setSizeCounts(initialSizes)
    setRiceCounts({})
    setLastRiceId('')
    setExtraCounts({})
    setOrderQty(1)
    setNotes('')
  }, [item?.id, sizeRows, isChicken, isSamosa])

  useEffect(() => {
    if (!item) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, onClose])

  if (!item) return null

  const setMapCount = (setter, id, nextVal, maxLimit = 99) => {
    const clean = Math.max(0, Math.min(maxLimit, toNumber(nextVal, 0)))
    setter((prev) => {
      const copy = { ...prev }
      if (clean <= 0) delete copy[id]
      else copy[id] = clean
      return copy
    })
  }

  const selectExclusiveChickenSize = (rowId, rowMax = 10) => {
    setSizeCounts((prev) => {
      const currentCount = toNumber(prev[rowId], 0)
      const isAlreadyOnlySelected = currentCount > 0 && Object.keys(prev).length === 1
      const nextCount = isAlreadyOnlySelected ? Math.min(rowMax, currentCount + 1) : 1
      return { [rowId]: nextCount }
    })
  }

  const stepExclusiveChickenSize = (rowId, delta, rowMax = 10) => {
    setSizeCounts((prev) => {
      const currentCount = toNumber(prev[rowId], 0)
      const nextCount = currentCount + delta
      if (nextCount <= 0) {
        const fallbackRow = sizeRows.find((r) => r.id !== rowId) || sizeRows[0]
        return fallbackRow ? { [fallbackRow.id]: 1 } : {}
      }
      return { [rowId]: Math.min(rowMax, nextCount) }
    })
  }

  const handleRiceChange = (riceId, nextVal) => {
    const currentVal = toNumber(riceCounts[riceId], 0)
    let clean = Math.max(0, Math.min(99, toNumber(nextVal, 0)))

    if (isMeatDish && meatRiceLimit > 0 && clean > currentVal) {
      const otherRiceTotal = Math.max(0, selectedRiceTotal - currentVal)
      const maxAllowedForThisRice = Math.max(0, meatRiceLimit - otherRiceTotal)
      clean = Math.min(clean, maxAllowedForThisRice)
    }

    setRiceCounts((prev) => {
      const copy = { ...prev }
      if (clean <= 0) delete copy[riceId]
      else copy[riceId] = clean
      return copy
    })
    if (clean > 0) {
      setLastRiceId(riceId)
    } else if (lastRiceId === riceId) {
      setLastRiceId('')
    }
  }

  const sizesSubtotal = useMemo(() => {
    return sizeRows.reduce((sum, row) => {
      const c = toNumber(sizeCounts[row.id], 0)
      return sum + row.price * c
    }, 0)
  }, [sizeRows, sizeCounts])

  const totalPortionsCount = useMemo(() => {
    if (isChicken) {
      const totalChickens = sizeRows.reduce((acc, row) => {
        const c = toNumber(sizeCounts[row.id], 0)
        return acc + toNumber(row.mult, 1) * c
      }, 0)
      return totalChickens > 0 ? totalChickens : 1
    }
    const sum = Object.values(sizeCounts).reduce((acc, v) => acc + toNumber(v, 0), 0)
    return sum > 0 ? sum : 1
  }, [sizeRows, sizeCounts, isChicken])

  const riceSubtotal = useMemo(() => {
    return riceOptions.reduce((sum, r) => {
      const c = toNumber(riceCounts[r.id], 0)
      return sum + r.price * c
    }, 0)
  }, [riceOptions, riceCounts])

  const extrasSubtotal = useMemo(() => {
    return sideExtras.reduce((sum, ex) => {
      const c = toNumber(extraCounts[ex.id], 0)
      return sum + ex.price * c
    }, 0)
  }, [sideExtras, extraCounts])

  const singleItemPrice = useMemo(() => {
    const hasAnySizeSelected = Object.values(sizeCounts).some((v) => toNumber(v, 0) > 0)
    const base = hasAnySizeSelected ? sizesSubtotal : basePrice
    return Math.max(0, base + riceSubtotal + extrasSubtotal)
  }, [sizeCounts, sizesSubtotal, basePrice, riceSubtotal, extrasSubtotal])

  const finalQty = Math.max(1, toNumber(orderQty, 1))
  const totalPrice = singleItemPrice * finalQty

  const totalCalories = useMemo(
    () =>
      calculateSheetCalories({
        item,
        sizeRows,
        sizeCounts,
        riceOptions,
        riceCounts,
        sideExtras,
        extraCounts,
        orderQty: finalQty,
      }),
    [
      item,
      sizeRows,
      sizeCounts,
      riceOptions,
      riceCounts,
      sideExtras,
      extraCounts,
      finalQty,
    ],
  )

  const requiresCompleteMeatRice =
    isMeatDish && supportsRice && riceOptions.length > 0 && meatRiceLimit > 0
  const isMeatRiceIncomplete =
    requiresCompleteMeatRice && selectedRiceTotal !== meatRiceLimit
  const remainingMeatRice = Math.max(0, meatRiceLimit - selectedRiceTotal)

  const isOpen = settings?.isOpen !== false
  const closedText = settings?.closedMessage || 'المطعم مغلق حاليًا لاستقبال الطلبات'

  const activeRiceObj = useMemo(() => {
    if (!supportsRice) return null
    if (lastRiceId && toNumber(riceCounts[lastRiceId], 0) > 0) {
      return riceOptions.find((r) => r.id === lastRiceId) || null
    }
    const firstSelected = riceOptions.find((r) => toNumber(riceCounts[r.id], 0) > 0)
    return firstSelected || null
  }, [supportsRice, lastRiceId, riceCounts, riceOptions])

  const heroImg = resolveImageUrl(activeRiceObj?.image, item, image)

  const handleAdd = () => {
    if (isMeatRiceIncomplete) return

    const chosenSizes = sizeRows
      .filter((r) => toNumber(sizeCounts[r.id], 0) > 0)
      .map((r) => ({
        id: r.id,
        label: isSamosa ? `سمبوسة ${r.label}` : r.label,
        qty: toNumber(sizeCounts[r.id], 0),
        price: r.price,
      }))

    const chosenRice = supportsRice
      ? riceOptions
          .filter((r) => toNumber(riceCounts[r.id], 0) > 0)
          .map((r) => ({
            id: r.id,
            label: fixRiceLabel(r.label),
            qty: toNumber(riceCounts[r.id], 0),
            price: r.price,
          }))
      : []

    const chosenExtras = sideExtras
      .filter((ex) => toNumber(extraCounts[ex.id], 0) > 0)
      .map((ex) => ({
        id: ex.id,
        label: ex.label,
        qty: toNumber(extraCounts[ex.id], 0),
        price: ex.price,
      }))

    const sizeSummary = chosenSizes
      .map((s) => (s.qty > 1 ? `${s.label} ×${s.qty}` : s.label))
      .join(' + ')

    const riceSummary = chosenRice
      .map((r) => (r.qty > 1 ? `${r.label} ×${r.qty}` : r.label))
      .join(' + ')

    const finalNotes = isSamosa
      ? [normalizeText(notes), 'الصحن 6 حبات'].filter(Boolean).join(' – ')
      : normalizeText(notes)

    add({
      id: item.id,
      itemId: item.id,
      name: item.name,
      category: item.category,
      image: heroImg || '',
      unitPrice: singleItemPrice,
      price: singleItemPrice,
      priceOnRequest: !!item.priceOnRequest && singleItemPrice === 0,
      qty: finalQty,
      portionsCount: totalPortionsCount,
      size: sizeSummary,
      sizes: chosenSizes,
      rice: riceSummary,
      riceOptions: chosenRice,
      extras: chosenExtras,
      notes: finalNotes,
    })

    onClose?.()
  }

  const content = (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/80 backdrop-blur-sm p-0 md:p-6"
      onClick={() => onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-label={item.name || 'تفاصيل الصنف'}
    >
      <div
        className="relative flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl md:rounded-3xl border border-primary/30 bg-[#0b0b0e] shadow-[0_30px_90px_-25px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => onClose?.()}
          aria-label="إغلاق"
          className="absolute top-3 left-3 z-20 grid h-9 w-9 place-items-center rounded-full border border-primary/40 bg-[#08080a]/85 text-primary backdrop-blur-md hover:bg-primary/15 active:scale-95 transition"
        >
          <X size={17} />
        </button>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <div className="relative flex flex-col w-full border-b border-primary/20 bg-gradient-to-b from-[#17140b] via-[#101014] to-[#0b0b0e]">
            <div className="h-64 md:h-72 w-full overflow-hidden">
              {heroImg ? (
                <SmartImage
                  src={heroImg}
                  alt={item.name || BRAND.name}
                  className="h-full w-full object-cover object-center"
                />
              ) : (
                <div className="h-full w-full bg-[radial-gradient(120%_100%_at_50%_0%,#2a220e_0%,#121216_65%,#09090b_100%)]" />
              )}
            </div>

            <div className="px-4 pb-3 pt-2.5">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                {item.badge && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#f8e7b0]/60 bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#17130a] shadow">
                    <Sparkles size={11} />
                    {item.badge}
                  </span>
                )}
                {basePrice > 0 && (
                  <span className="inline-flex items-center rounded-full border border-white/15 bg-black/65 px-2.5 py-0.5 text-[10.5px] font-bold text-white/85 backdrop-blur-sm">
                    يبدأ من {money(basePrice)}
                  </span>
                )}
                {activeRiceObj && (
                  <span className="inline-flex items-center rounded-full border border-primary/40 bg-primary/15 px-2.5 py-0.5 text-[10.5px] font-extrabold text-primary">
                    {activeRiceObj.label}
                  </span>
                )}
              </div>

              <h3 className="font-display gold-text text-xl md:text-2xl leading-tight">
                {item.name}
              </h3>

              {item.desc && (
                <p className="mt-1 text-[11.5px] text-white/75 line-clamp-2 leading-relaxed">
                  {item.desc}
                </p>
              )}

              {totalCalories > 0 && (
                <div className="mt-1.5 flex items-center">
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/[0.1] px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200 tabular-nums">
                    <Flame size={12} className="text-amber-300 shrink-0" />
                    <span>{formatCalories(totalCalories)}</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="px-3.5 py-3 space-y-3">
            {sizeRows.length > 0 && (
              <SectionCard
                icon={UtensilsCrossed}
                title={isSamosa ? 'اختر نوع السمبوسة' : 'الحجم والكمية'}
                hint={
                  isChicken
                    ? 'دجاج سادة – اختر رزاً بالأسفل حسب رغبتك'
                    : isSamosa
                      ? 'لحم / دجاج / جبن'
                      : isAppetizer
                        ? 'مربعات المقبلات'
                        : useFourColGrid
                          ? 'أحجام مستقلة بالأسعار والعدد'
                          : 'اختر الحجم والكمية'
                }
              >
                {isChicken ? (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      {sizeRows.map((row) => {
                        const count = toNumber(sizeCounts[row.id], 0)
                        const active = count > 0
                        const rowMax = toNumber(row.maxQty, 10)
                        return (
                          <div
                            key={row.id}
                            onClick={() => selectExclusiveChickenSize(row.id, rowMax)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                selectExclusiveChickenSize(row.id, rowMax)
                              }
                            }}
                            className={`relative rounded-2xl border px-2.5 py-3 flex flex-col items-center justify-center text-center transition cursor-pointer select-none active:scale-[0.97] ${
                              active
                                ? 'border-emerald-300 bg-gradient-to-b from-[#114838] via-[#0b3126] to-[#071f18] shadow-[0_10px_24px_-6px_rgba(16,185,129,0.55)] ring-2 ring-emerald-400/60'
                                : 'border-[#e6be4a]/50 bg-gradient-to-b from-[#2b2009] via-[#1c1507] to-[#120e06] shadow-[0_6px_18px_-8px_rgba(220,174,46,0.35)] hover:border-[#f7e5ab] hover:brightness-110'
                            }`}
                          >
                            {active && (
                              <span className="absolute -top-2 right-2 rounded-full bg-gradient-to-l from-emerald-300 to-emerald-500 px-2 py-0.5 text-[10px] font-black text-[#062119] shadow tabular-nums">
                                ×{count}
                              </span>
                            )}

                            <span
                              className={`text-[12.5px] font-extrabold leading-snug ${
                                active ? 'text-emerald-100' : 'text-[#f8e6ae]'
                              }`}
                            >
                              {row.label}
                            </span>

                            <span
                              className={`mt-1 text-[12px] font-bold tabular-nums ${
                                active ? 'text-emerald-300' : 'text-amber-300'
                              }`}
                            >
                              {money(row.price)}
                            </span>

                            {active && (
                              <div
                                className="mt-2 inline-flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-label={`تقليل ${row.label}`}
                                  onClick={() =>
                                    stepExclusiveChickenSize(row.id, -1, rowMax)
                                  }
                                  className="grid h-6 w-6 place-items-center rounded-lg border border-emerald-300/40 bg-black/45 text-emerald-100 hover:bg-emerald-500/25 active:scale-95 transition"
                                >
                                  <Minus size={11} strokeWidth={2.6} />
                                </button>
                                <span className="min-w-4 text-[11.5px] font-extrabold text-emerald-200 tabular-nums">
                                  {count}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`زيادة ${row.label}`}
                                  onClick={() =>
                                    stepExclusiveChickenSize(row.id, 1, rowMax)
                                  }
                                  className="grid h-6 w-6 place-items-center rounded-lg bg-gradient-to-b from-emerald-200 to-emerald-400 text-[#062119] active:scale-95 transition"
                                >
                                  <Plus size={11} strokeWidth={2.6} />
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-xl border border-primary/25 bg-primary/[0.07] px-3.5 py-2">
                      <span className="text-[12px] font-bold text-primary">
                        إجمالي الكمية: {totalPortionsCount}{' '}
                        {totalPortionsCount === 1 ? 'دجاجة سادة' : 'دجاجات سادة'}
                      </span>
                      <span className="text-[13.5px] font-extrabold text-primary tabular-nums">
                        {money(sizesSubtotal)}
                      </span>
                    </div>
                  </>
                ) : isSamosa ? (
                  <>
                    <div className="grid grid-cols-3 gap-2">
                      {sizeRows.map((row) => {
                        const count = toNumber(sizeCounts[row.id], 0)
                        const active = count > 0
                        const rowMax = toNumber(row.maxQty, 50)
                        return (
                          <div
                            key={row.id}
                            onClick={() =>
                              setMapCount(setSizeCounts, row.id, count + 1, rowMax)
                            }
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setMapCount(setSizeCounts, row.id, count + 1, rowMax)
                              }
                            }}
                            className={`relative rounded-2xl border px-2.5 py-3 flex flex-col items-center justify-center text-center transition cursor-pointer select-none active:scale-[0.97] ${
                              active
                                ? 'border-emerald-300 bg-gradient-to-b from-[#114838] via-[#0b3126] to-[#071f18] shadow-[0_10px_24px_-6px_rgba(16,185,129,0.55)] ring-2 ring-emerald-400/60'
                                : 'border-[#e6be4a]/50 bg-gradient-to-b from-[#2b2009] via-[#1c1507] to-[#120e06] shadow-[0_6px_18px_-8px_rgba(220,174,46,0.35)] hover:border-[#f7e5ab] hover:brightness-110'
                            }`}
                          >
                            {active && (
                              <span className="absolute -top-2 right-2 rounded-full bg-gradient-to-l from-emerald-300 to-emerald-500 px-2 py-0.5 text-[10px] font-black text-[#062119] shadow tabular-nums">
                                ×{count}
                              </span>
                            )}

                            <span
                              className={`text-[13.5px] font-extrabold leading-snug ${
                                active ? 'text-emerald-100' : 'text-[#f8e6ae]'
                              }`}
                            >
                              {row.label}
                            </span>

                            <span
                              className={`mt-1 text-[12px] font-bold tabular-nums ${
                                active ? 'text-emerald-300' : 'text-amber-300'
                              }`}
                            >
                              {money(row.price)}
                            </span>

                            {active && (
                              <div
                                className="mt-2 inline-flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-label={`تقليل ${row.label}`}
                                  onClick={() =>
                                    setMapCount(setSizeCounts, row.id, count - 1, rowMax)
                                  }
                                  className="grid h-6 w-6 place-items-center rounded-lg border border-emerald-300/40 bg-black/45 text-emerald-100 hover:bg-emerald-500/25 active:scale-95 transition"
                                >
                                  <Minus size={11} strokeWidth={2.6} />
                                </button>
                                <span className="min-w-4 text-[11.5px] font-extrabold text-emerald-200 tabular-nums">
                                  {count}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`زيادة ${row.label}`}
                                  onClick={() =>
                                    setMapCount(setSizeCounts, row.id, count + 1, rowMax)
                                  }
                                  className="grid h-6 w-6 place-items-center rounded-lg bg-gradient-to-b from-emerald-200 to-emerald-400 text-[#062119] active:scale-95 transition"
                                >
                                  <Plus size={11} strokeWidth={2.6} />
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="mt-2.5 rounded-xl border border-amber-400/30 bg-amber-400/[0.08] px-3 py-2 text-center text-[12px] font-bold text-amber-200">
                      ملحوظة: الصحن 6 حبات
                    </div>

                    <div className="mt-2.5 flex items-center justify-between rounded-xl border border-primary/25 bg-primary/[0.07] px-3.5 py-2">
                      <span className="text-[12px] font-bold text-primary">
                        {totalPortionsCount}{' '}
                        {totalPortionsCount === 1 ? 'صحن مختار' : 'صحون مختارة'}
                      </span>
                      <span className="text-[13.5px] font-extrabold text-primary tabular-nums">
                        {money(sizesSubtotal)}
                      </span>
                    </div>
                  </>
                ) : useFourColGrid || useAppetizerGrid ? (
                  <>
                    <div
                      className={`grid gap-2 ${
                        useAppetizerGrid ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
                      }`}
                    >
                      {sizeRows.map((row) => {
                        const count = toNumber(sizeCounts[row.id], 0)
                        const active = count > 0
                        const rowMax = toNumber(row.maxQty, 50)
                        return (
                          <div
                            key={row.id}
                            onClick={() =>
                              setMapCount(setSizeCounts, row.id, count + 1, rowMax)
                            }
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault()
                                setMapCount(setSizeCounts, row.id, count + 1, rowMax)
                              }
                            }}
                            className={`relative rounded-2xl border px-2.5 py-2.5 flex flex-col items-center justify-center text-center transition cursor-pointer select-none active:scale-[0.97] ${
                              active
                                ? 'border-emerald-300 bg-gradient-to-b from-[#114838] via-[#0b3126] to-[#071f18] shadow-[0_10px_24px_-6px_rgba(16,185,129,0.55)] ring-2 ring-emerald-400/60'
                                : 'border-[#e6be4a]/50 bg-gradient-to-b from-[#2b2009] via-[#1c1507] to-[#120e06] shadow-[0_6px_18px_-8px_rgba(220,174,46,0.35)] hover:border-[#f7e5ab] hover:brightness-110'
                            }`}
                          >
                            {active && (
                              <span className="absolute -top-2 right-2 rounded-full bg-gradient-to-l from-emerald-300 to-emerald-500 px-2 py-0.5 text-[10px] font-black text-[#062119] shadow tabular-nums">
                                ×{count}
                              </span>
                            )}

                            <span
                              className={`text-[12.5px] font-extrabold leading-snug ${
                                active ? 'text-emerald-100' : 'text-[#f8e6ae]'
                              }`}
                            >
                              {row.label}
                            </span>

                            <span
                              className={`mt-1 text-[11.5px] font-bold tabular-nums ${
                                active ? 'text-emerald-300' : 'text-amber-300'
                              }`}
                            >
                              {money(row.price)}
                            </span>

                            {active && (
                              <div
                                className="mt-2 inline-flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-label={`تقليل ${row.label}`}
                                  onClick={() =>
                                    setMapCount(setSizeCounts, row.id, count - 1, rowMax)
                                  }
                                  className="grid h-6 w-6 place-items-center rounded-lg border border-emerald-300/40 bg-black/45 text-emerald-100 hover:bg-emerald-500/25 active:scale-95 transition"
                                >
                                  <Minus size={11} strokeWidth={2.6} />
                                </button>
                                <span className="min-w-4 text-[11.5px] font-extrabold text-emerald-200 tabular-nums">
                                  {count}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`زيادة ${row.label}`}
                                  onClick={() =>
                                    setMapCount(setSizeCounts, row.id, count + 1, rowMax)
                                  }
                                  className="grid h-6 w-6 place-items-center rounded-lg bg-gradient-to-b from-emerald-200 to-emerald-400 text-[#062119] active:scale-95 transition"
                                >
                                  <Plus size={11} strokeWidth={2.6} />
                                </button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-xl border border-primary/25 bg-primary/[0.07] px-3.5 py-2">
                      <span className="text-[12px] font-bold text-primary">
                        {totalPortionsCount}{' '}
                        {totalPortionsCount === 1 ? 'وجبة مختارة' : 'وجبات مختارة'}
                      </span>
                      <span className="text-[13px] font-extrabold text-primary tabular-nums">
                        {money(sizesSubtotal)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="space-y-2">
                    {sizeRows.map((row) => {
                      const count = toNumber(sizeCounts[row.id], 0)
                      const active = count > 0
                      const rowMax = toNumber(row.maxQty, 50)
                      return (
                        <div
                          key={row.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                            active
                              ? 'border-emerald-400/80 bg-emerald-950/35'
                              : 'border-white/10 bg-white/[0.025]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[13px] font-extrabold text-white truncate">
                              {row.label}
                            </span>
                            <span className="shrink-0 text-[12.5px] font-bold text-primary">
                              {money(row.price)}
                            </span>
                          </div>

                          <QuantityStepper
                            value={count}
                            min={0}
                            max={rowMax}
                            onChange={(val) =>
                              setMapCount(setSizeCounts, row.id, val, rowMax)
                            }
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </SectionCard>
            )}

            {supportsRice && riceOptions.length > 0 && (
              <SectionCard
                title="الرز"
                hint={
                  isChicken
                    ? 'اختياري – اختر النوع والكمية حسب رغبتك'
                    : isMeatDish
                      ? `مطلوب ${meatRiceLimit} ${meatRiceLimit === 1 ? 'نفر' : 'أنفار'} – اختر أي مزيج`
                      : 'اختياري – دمج أنواع وكميات'
                }
              >
                {isMeatDish && meatRiceLimit > 0 && (
                  <div className="mb-2.5 flex items-center justify-between gap-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-[11.5px]">
                    <span className="font-bold text-sky-200">
                      {selectedRiceTotal === meatRiceLimit
                        ? `اكتمل اختيار الرز (${meatRiceLimit} ${meatRiceLimit === 1 ? 'نفر' : 'أنفار'})`
                        : `اختر ${meatRiceLimit} ${meatRiceLimit === 1 ? 'نفر' : 'أنفار'} رز (متبقي ${remainingMeatRice})`}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-extrabold tabular-nums ${
                        selectedRiceTotal === meatRiceLimit
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                      }`}
                    >
                      المختار: {selectedRiceTotal} / {meatRiceLimit}
                    </span>
                  </div>
                )}

                {isChicken ? (
                  <div className="grid grid-cols-3 gap-2">
                    {riceOptions.map((rice) => {
                      const count = toNumber(riceCounts[rice.id], 0)
                      const active = count > 0
                      return (
                        <div
                          key={rice.id}
                          onClick={() => handleRiceChange(rice.id, count + 1)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              handleRiceChange(rice.id, count + 1)
                            }
                          }}
                          className={`relative rounded-2xl border px-2.5 py-2.5 flex flex-col items-center justify-center text-center transition cursor-pointer select-none active:scale-[0.97] ${
                            active
                              ? 'border-sky-300 bg-gradient-to-b from-[#133b63] via-[#0c2742] to-[#08192b] shadow-[0_10px_24px_-6px_rgba(56,189,248,0.5)] ring-2 ring-sky-400/60'
                              : 'border-indigo-400/35 bg-gradient-to-b from-[#172038] via-[#101729] to-[#0b0f1c] hover:border-sky-400/60'
                          }`}
                        >
                          {active && (
                            <span className="absolute -top-2 right-2 rounded-full bg-gradient-to-l from-sky-300 to-sky-500 px-2 py-0.5 text-[10px] font-black text-[#061829] shadow tabular-nums">
                              ×{count}
                            </span>
                          )}

                          <span
                            className={`text-[12.5px] font-extrabold leading-snug ${
                              active ? 'text-sky-100' : 'text-slate-100'
                            }`}
                          >
                            {rice.label}
                          </span>

                          <span
                            className={`mt-1 text-[11.5px] font-bold tabular-nums ${
                              active ? 'text-sky-300' : 'text-sky-300/90'
                            }`}
                          >
                            +{money(rice.price)}
                          </span>

                          {active && (
                            <div
                              className="mt-2 inline-flex items-center gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label={`تقليل ${rice.label}`}
                                onClick={() => handleRiceChange(rice.id, count - 1)}
                                className="grid h-6 w-6 place-items-center rounded-lg border border-sky-300/40 bg-black/45 text-sky-100 hover:bg-sky-500/25 active:scale-95 transition"
                              >
                                <Minus size={11} strokeWidth={2.6} />
                              </button>
                              <span className="min-w-4 text-[11.5px] font-extrabold text-sky-200 tabular-nums">
                                {count}
                              </span>
                              <button
                                type="button"
                                aria-label={`زيادة ${rice.label}`}
                                onClick={() => handleRiceChange(rice.id, count + 1)}
                                className="grid h-6 w-6 place-items-center rounded-lg bg-gradient-to-b from-sky-200 to-sky-400 text-[#061829] active:scale-95 transition"
                              >
                                <Plus size={11} strokeWidth={2.6} />
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {riceOptions.map((rice) => {
                      const count = toNumber(riceCounts[rice.id], 0)
                      const active = count > 0
                      const rowMax =
                        isMeatDish && meatRiceLimit > 0
                          ? Math.max(count, count + Math.max(0, meatRiceLimit - selectedRiceTotal))
                          : 50
                      return (
                        <div
                          key={rice.id}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                            active
                              ? 'border-primary/65 bg-primary/10'
                              : 'border-white/10 bg-white/[0.025]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-[13px] font-extrabold text-white truncate">
                              {rice.label}
                            </span>
                            {rice.price > 0 && (
                              <span className="shrink-0 text-[12px] font-bold text-primary">
                                +{money(rice.price)}
                              </span>
                            )}
                          </div>

                          <QuantityStepper
                            value={count}
                            min={0}
                            max={rowMax}
                            onChange={(val) => handleRiceChange(rice.id, val)}
                          />
                        </div>
                      )
                    })}
                  </div>
                )}
              </SectionCard>
            )}

            {sideExtras.length > 0 && (
              <SectionCard
                title="إضافات جانبية"
                hint="اختيار ذكي حسب الطبق – صور وإضافة سريعة"
              >
                <div className="flex gap-2.5 overflow-x-auto pb-1.5 -mx-1 px-1 snap-x">
                  {sideExtras.map((ex) => {
                    const count = toNumber(extraCounts[ex.id], 0)
                    const active = count > 0
                    const tagToShow = ex.smartTag || ex.promoTag

                    const incrementExtra = (e) => {
                      if (e) e.stopPropagation()
                      setMapCount(setExtraCounts, ex.id, count + 1)
                    }

                    const decrementExtra = (e) => {
                      if (e) e.stopPropagation()
                      setMapCount(setExtraCounts, ex.id, count - 1)
                    }

                    return (
                      <div
                        key={ex.id}
                        onClick={incrementExtra}
                        className={`w-44 shrink-0 snap-start rounded-2xl border p-2.5 flex flex-col justify-between transition cursor-pointer select-none ${
                          active
                            ? 'border-amber-400 bg-gradient-to-b from-[#231c0b] to-[#14120c] shadow-[0_10px_24px_-10px_rgba(220,174,46,0.55)]'
                            : 'border-white/12 bg-gradient-to-b from-[#17171d] to-[#111115] hover:border-primary/45'
                        }`}
                      >
                        <div>
                          <div className="relative">
                            <ExtraCardImage
                              src={ex.image}
                              fallbackSrc={ex.fallbackImage}
                              alt={ex.label}
                            />

                            {count === 0 ? (
                              <button
                                type="button"
                                aria-label={`إضافة ${ex.label}`}
                                onClick={incrementExtra}
                                className="absolute bottom-1.5 left-1.5 grid h-7 w-7 place-items-center rounded-full border border-[#f7e5ab]/70 bg-gradient-to-b from-[#f6e3a6] via-[#dcae2e] to-[#c49212] text-[#17130a] shadow active:scale-90 transition"
                              >
                                <Plus size={15} strokeWidth={2.6} />
                              </button>
                            ) : (
                              <span className="absolute top-1.5 right-1.5 rounded-full bg-gradient-to-l from-[#f6e3a6] to-[#dcae2e] px-2 py-0.5 text-[10.5px] font-extrabold text-[#17130a] shadow tabular-nums">
                                ×{count}
                              </span>
                            )}
                          </div>

                          <div
                            style={SIDE_EXTRA_FONT_STYLE}
                            className="text-[18px] font-bold text-white leading-snug break-words"
                          >
                            {ex.label}
                          </div>

                          {tagToShow && (
                            <div
                              style={SIDE_EXTRA_FONT_STYLE}
                              className={`mt-1 inline-block rounded border-r-2 px-2 py-0.5 text-[13px] leading-snug break-words ${
                                ex.smartTag
                                  ? 'not-italic font-bold text-amber-300 bg-amber-400/12 border-amber-400'
                                  : BANQUET_TAG_CLASS
                              }`}
                            >
                              {tagToShow}
                            </div>
                          )}
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-1">
                          <span className="text-[12px] font-extrabold text-primary">
                            {money(ex.price)}
                          </span>

                          {count > 0 && (
                            <div
                              className="inline-flex items-center gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label="تقليل"
                                onClick={decrementExtra}
                                className="grid h-7 w-7 place-items-center rounded-lg border border-white/15 bg-white/5 text-white hover:border-primary/40 active:scale-95 transition"
                              >
                                <Minus size={12} strokeWidth={2.5} />
                              </button>
                              <span className="min-w-4 text-center text-[12px] font-extrabold text-amber-300 tabular-nums">
                                {count}
                              </span>
                              <button
                                type="button"
                                aria-label="زيادة"
                                onClick={incrementExtra}
                                className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-b from-[#f6e3a6] to-[#dcae2e] text-[#17130a] active:scale-95 transition"
                              >
                                <Plus size={12} strokeWidth={2.6} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </SectionCard>
            )}

            <SectionCard icon={StickyNote} title="ملاحظات على الصنف" hint="اختياري">
              <textarea
                className="field"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: بدون دقة، إيدام إضافي، سفرة عائلية..."
              />
            </SectionCard>
          </div>
        </div>

        <div className="shrink-0 border-t border-white/10 bg-[#0b0b0e]/98 px-3.5 py-2.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.6rem)]">
          {!isOpen && (
            <p className="text-[11px] text-amber-300/90 mb-2 text-center">
              {closedText} — يمكنك إضافة الأصناف للسلة وتجهيز طلبك
            </p>
          )}

          <div className="flex items-center gap-2.5">
            <QuantityStepper
              value={finalQty}
              min={1}
              max={99}
              onChange={(val) => setOrderQty(val)}
            />

            <button
              type="button"
              onClick={handleAdd}
              disabled={isMeatRiceIncomplete}
              className="btn-gold flex-1 h-11 px-4 rounded-xl text-[13.5px] font-extrabold flex items-center justify-between active:scale-[0.99] transition disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <span>
                {isMeatRiceIncomplete
                  ? `اختر ${remainingMeatRice} ${remainingMeatRice === 1 ? 'نفر' : 'أنفار'} رز متبقية`
                  : 'أضف للسلة'}
              </span>
              <span className="text-[14px]">• {money(totalPrice)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  if (typeof document === 'undefined') return null
  return createPortal(content, document.getElementById('app-shell') || document.body)
      }
