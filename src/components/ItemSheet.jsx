import { useEffect, useMemo, useState, useCallback } from 'react'
import { createPortal } from 'react-dom'
import { X, Plus, Minus, StickyNote, Sparkles, UtensilsCrossed } from 'lucide-react'
import { BRAND, money } from '../constants'
import { useCart } from '../hooks/useCart'
import { useSettings } from '../hooks/useSite'
import { db } from '../lib/db'
import SmartImage from './SmartImage'

const LOCAL_EXTRAS_KEY = 'fakhama_side_extras_v1'
const DELETED_EXTRAS_KEY = 'fakhama_deleted_side_extras_v1'

const SIDE_EXTRA_FONT_STYLE = {
  fontFamily: "'Aref Ruqaa', 'El Messiri', 'Cairo', sans-serif",
}

const BANQUET_TAG_CLASS =
  'not-italic font-bold tracking-normal text-[#f27d52] bg-[#f27d52]/12 border-[#f27d52]'

// صور ثابتة احتياطية لكل إضافة جانبية لضمان عدم ظهور مربع فارغ أبداً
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

function isValidImageUrl(url) {
  const clean = normalizeText(url)
  if (!clean) return false
  if (clean.startsWith('blob:')) return false
  return /^https?:\/\//i.test(clean) || clean.startsWith('/') || clean.startsWith('data:image/')
}

function resolveImageUrl(...candidates) {
  for (const c of candidates) {
    if (!c) continue
    if (typeof c === 'string') {
      if (isValidImageUrl(c)) return c.trim()
    } else if (typeof c === 'object') {
      const nested = normalizeText(c.url || c.src || c.image || c.imageUrl)
      if (isValidImageUrl(nested)) return nested
    }
  }
  return ''
}

function resolveExtraFallbackImage(id, label) {
  const idKey = id != null ? String(id).trim() : ''
  const nameKey = normalizeText(label)
  return resolveImageUrl(
    idKey ? FIXED_EXTRA_IMAGES_BY_ID[idKey] : '',
    nameKey ? FIXED_EXTRA_IMAGES_BY_NAME[nameKey] : '',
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

function compactMeatQuickLabel(label = '') {
  const txt = String(label).trim()
  if (!txt) return 'حجم'
  if (/ربع/.test(txt)) return 'ربع'
  if (/نصف|نص/.test(txt)) return 'نص'
  if (/كامل|تيس|ذبيحة|ذبايح/.test(txt)) return 'تيس كامل'
  if (/نفر/.test(txt)) return 'نفر'
  if (/كيلو/.test(txt)) return txt.length > 14 ? 'كيلو' : txt
  return txt.length > 14 ? `${txt.slice(0, 13)}…` : txt
}

function isNonMainCourseItem(item) {
  const cat = String(item?.category || '').toLowerCase()
  if (/appetizer|appetizers|starter|starters|side|sides|salad|salads|soup|soups|dessert|desserts|drink|drinks|beverage|pastry|pastries|مقبلات|معجنات|سلطات|سلطة|شوربة|حلى|حلويات|مشروبات|عصائر/.test(cat)) {
    return true
  }
  const nameAndCat = `${item?.name || ''} ${item?.category || ''}`
  return /سمبوسة|سمبوسه|كبة|كبه|ورق عنب|سبرنج|سبرنغ|بطاطس|مقبلات|معجنات|فطائر|فطاير|سلطة|سلطه|شوربة|شوربه|حلى|كنافة|كنافه|بسبوسة|بسبوسه|مشروب|عصير|بيبسي|ماء|مويه/i.test(nameAndCat)
}

function isGrillOrMeatItem(item) {
  if (isNonMainCourseItem(item)) return false
  const cat = String(item?.category || '').toLowerCase()
  if (/grill|grills|bbq|meat|مشاوي|مشويات|لحم|لحوم|كباب|ذبايح|ذبائح/.test(cat)) return true
  const combined = `${item?.name || ''} ${item?.category || ''} ${item?.desc || ''}`
  return /لحم|لحوم|تيس|حاشي|ريش|طرب|ذبيحة|ذبايح|كباب|أوصال|اوصال|شيش|مشاوي|مشويات/i.test(combined)
}

function isChickenItem(item) {
  if (isNonMainCourseItem(item)) return false
  if (isGrillOrMeatItem(item)) return false
  if (item?.category === 'chicken') return true
  const combined = `${item?.name || ''} ${item?.category || ''} ${item?.desc || ''}`
  return /دجاج|شواية|مندي|مظبي|مدفون|فحم/i.test(combined)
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

const CHICKEN_QUICK_PORTIONS = [
  { id: '0.5', label: 'نصف حبة', mult: 0.5 },
  { id: '1', label: 'حبة', mult: 1 },
  { id: '1.5', label: 'حبة ونصف', mult: 1.5 },
  { id: '2', label: 'حبتين', mult: 2 },
  { id: '2.5', label: 'حبتين ونص', mult: 2.5 },
  { id: '3', label: '3 حبات', mult: 3 },
]

const DEFAULT_RICE_OPTIONS = [
  { id: 'rice-peshawar', label: 'رز بشاور', price: 7 },
  { id: 'rice-mandi', label: 'رز مندي', price: 7 },
  { id: 'rice-bukhari', label: 'رز بخاري', price: 7 },
  { id: 'rice-matlouka-peshawar', label: 'رز متلوكة بشاور', price: 9 },
  { id: 'rice-matlouka-mandi', label: 'رز متلوكة مندي', price: 9 },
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
    if (typeof db?.listShared !== 'function') return
    try {
      const rows = await db.listShared('side_extras')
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

  const isChicken = useMemo(() => isChickenItem(item), [item])
  const isGrillOrMeat = useMemo(() => isGrillOrMeatItem(item), [item])
  const supportsRice = isChicken || isGrillOrMeat

  const managedSideExtras = useMemo(() => {
    const deletedSet = new Set(deletedExtraIds.map(String))
    const hasCustomData = remoteExtras.length > 0 || localExtras.length > 0
    const sourceList = hasCustomData
      ? [...remoteExtras, ...localExtras]
      : DEFAULT_SIDE_EXTRAS

    const map = new Map()
    for (const row of sourceList) {
      if (!row || row.id == null) continue
      const key = String(row.id)
      if (deletedSet.has(key)) continue
      if (row.available === false) continue

      const prev = map.get(key)
      const label = normalizeText(row.label || row.name || prev?.label || '')
      if (!label) continue
      const price = toNumber(row.price ?? row.amount, prev ? prev.price : 0)
      const img = resolveImageUrl(
        row.image,
        row.imageUrl,
        row.url,
        prev?.image,
        resolveExtraFallbackImage(key, label),
      )
      const sort = toNumber(row.sort, prev ? prev.sort : 99)
      const defaultPromo = DEFAULT_SIDE_EXTRAS.find((d) => d.label === label)?.promoTag || ''
      const promoTag = normalizeText(row.promoTag ?? prev?.promoTag ?? defaultPromo)

      map.set(key, {
        id: key,
        label,
        price,
        promoTag,
        image: img,
        sort,
      })
    }

    if (isGrillOrMeat) {
      const pairingDefaults = [
        {
          id: 'salad-spicy',
          label: 'سلطة حار',
          price: 4,
          promoTag: 'مناسبة للولائم',
          image: resolveExtraFallbackImage('salad-spicy', 'سلطة حار'),
          sort: 3,
        },
        {
          id: 'cucumber-yogurt',
          label: 'خيار باللبن',
          price: 5,
          promoTag: 'مناسبة للولائم',
          image: resolveExtraFallbackImage('cucumber-yogurt', 'خيار باللبن'),
          sort: 4,
        },
      ]
      for (const pair of pairingDefaults) {
        const alreadyExists = Array.from(map.values()).some(
          (x) => x.id === pair.id || x.label === pair.label,
        )
        const removedById = deletedSet.has(pair.id)
        const removedByLabel = Array.from(map.values()).length === 0 && hasCustomData
        if (!alreadyExists && !removedById && !removedByLabel) {
          map.set(pair.id, pair)
        }
      }
    }

    const list = Array.from(map.values())
    return list.sort((a, b) => {
      if (isGrillOrMeat) {
        const aPair = /سلطة حار|خيار باللبن|كشنة|دقة/.test(a.label) ? 0 : 1
        const bPair = /سلطة حار|خيار باللبن|كشنة|دقة/.test(b.label) ? 0 : 1
        if (aPair !== bPair) return aPair - bPair
      }
      return (a.sort || 0) - (b.sort || 0)
    })
  }, [remoteExtras, localExtras, deletedExtraIds, isGrillOrMeat])

  const basePrice = useMemo(() => resolveItemPrice(item), [item])

  const itemOptions = useMemo(() => {
    return Array.isArray(item?.options)
      ? item.options.filter((o) => String(o?.label || '').trim())
      : []
  }, [item?.options])

  const sizeRows = useMemo(() => {
    const optionSizes = itemOptions.filter((o) => (o.group || 'size') === 'size')
    if (optionSizes.length > 0) {
      return optionSizes.map((o, idx) => {
        const label = o.label.trim()
        const price = toNumber(o.price, 0)
        const mult = isHalfLabel(label) ? 0.5 : 1
        return {
          id: o.id || `opt-size-${idx}`,
          label,
          price,
          mult,
          note: o.note || '',
        }
      })
    }

    if (Array.isArray(item?.sizes) && item.sizes.length) {
      return item.sizes.map((sz, idx) => {
        const label = sz?.label || sz?.name || 'حجم'
        const rawP = toNumber(sz?.price ?? sz?.amount ?? sz?.cost, 0)
        const mult = toNumber(sz?.mult, isHalfLabel(label) ? 0.5 : 1)
        const computedPrice = rawP > 0 ? rawP : Math.round(basePrice * mult)
        return {
          id: sz?.id || label || `size-${idx}`,
          label,
          price: computedPrice,
          mult,
        }
      })
    }

    if (basePrice > 0) {
      if (isGrillOrMeat) {
        return [
          { id: 'nafar', label: 'نفر', price: basePrice, mult: 1 },
          { id: 'half-kg', label: 'نص كيلو', price: Math.round(basePrice * 2), mult: 2 },
          { id: 'one-kg', label: 'كيلو', price: Math.round(basePrice * 4), mult: 4 },
        ]
      }
      if (isChicken) {
        return [
          { id: 'full-portion', label: 'حبة دجاج', price: basePrice, mult: 1 },
          { id: 'half-portion', label: 'نصف دجاج', price: Math.round(basePrice * 0.5), mult: 0.5 },
        ]
      }
      return [{ id: 'std', label: 'طلب', price: basePrice, mult: 1 }]
    }

    return []
  }, [itemOptions, item?.sizes, basePrice, isChicken, isGrillOrMeat])

  const quickPortions = useMemo(() => {
    if (sizeRows.length > 0 && !isChicken) {
      return sizeRows.map((r) => ({
        id: r.id,
        label: compactMeatQuickLabel(r.label),
        mult: r.mult,
      }))
    }
    if (isChicken) {
      return CHICKEN_QUICK_PORTIONS
    }
    return []
  }, [sizeRows, isChicken])

  const riceOptions = useMemo(() => {
    const optionChoices = itemOptions.filter((o) => o.group === 'choice')
    if (optionChoices.length > 0) {
      return optionChoices.map((o, idx) => ({
        id: o.id || `choice-${idx}`,
        label: o.label.trim(),
        price: toNumber(o.price, 0),
        image: resolveImageUrl(o.image, o.imageUrl),
      }))
    }
    if (Array.isArray(item?.riceOptions) && item.riceOptions.length) {
      return item.riceOptions.map((r, idx) => ({
        id: r?.id || r?.label || `rice-${idx}`,
        label: r?.label || r?.name || 'رز',
        price: toNumber(r?.price ?? r?.amount, 0),
        image: resolveImageUrl(r?.image, r?.imageUrl),
      }))
    }
    if (isGrillOrMeat) {
      return DEFAULT_RICE_OPTIONS.map((r) => ({ ...r, price: 0 }))
    }
    if (isChicken) return DEFAULT_RICE_OPTIONS
    return []
  }, [itemOptions, item?.riceOptions, isGrillOrMeat, isChicken])

  const sideExtras = useMemo(() => {
    const optionExtras = itemOptions.filter((o) => o.group === 'extra')
    if (optionExtras.length > 0) {
      return optionExtras.map((o, idx) => {
        const matched = managedSideExtras.find(
          (m) => m.label.trim() === o.label.trim(),
        )
        const label = o.label.trim()
        return {
          id: o.id || `extra-${idx}`,
          label,
          price: toNumber(o.price, matched ? matched.price : 0),
          promoTag: matched?.promoTag || '',
          image: resolveImageUrl(
            o.image,
            o.imageUrl,
            matched?.image,
            resolveExtraFallbackImage(o.id, label),
          ),
        }
      })
    }
    if (Array.isArray(item?.extras) && item.extras.length) {
      return item.extras.map((ex, idx) => {
        const label = ex?.label || ex?.name || 'إضافة'
        const matched = managedSideExtras.find((m) => m.label.trim() === label.trim())
        return {
          id: ex?.id || label || `extra-${idx}`,
          label,
          price: toNumber(ex?.price ?? ex?.amount, matched ? matched.price : 0),
          promoTag: normalizeText(ex?.promoTag) || matched?.promoTag || '',
          image: resolveImageUrl(
            ex?.image,
            ex?.imageUrl,
            matched?.image,
            resolveExtraFallbackImage(ex?.id, label),
          ),
        }
      })
    }
    return managedSideExtras
  }, [itemOptions, item?.extras, managedSideExtras])

  const [sizeCounts, setSizeCounts] = useState({})
  const [activeQuickId, setActiveQuickId] = useState('')
  const [riceCounts, setRiceCounts] = useState({})
  const [lastRiceId, setLastRiceId] = useState('')
  const [extraCounts, setExtraCounts] = useState({})
  const [orderQty, setOrderQty] = useState(1)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!item) return
    const initialSizes = {}
    if (sizeRows.length > 0) {
      initialSizes[sizeRows[0].id] = 1
    }
    setSizeCounts(initialSizes)
    setActiveQuickId(isChicken ? '1' : sizeRows[0]?.id || '')
    setRiceCounts({})
    setLastRiceId('')
    setExtraCounts({})
    setOrderQty(1)
    setNotes('')
  }, [item?.id, sizeRows, isChicken])

  useEffect(() => {
    if (!item) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, onClose])

  if (!item) return null

  const setMapCount = (setter, id, nextVal) => {
    const clean = Math.max(0, Math.min(99, toNumber(nextVal, 0)))
    setter((prev) => {
      const copy = { ...prev }
      if (clean <= 0) delete copy[id]
      else copy[id] = clean
      return copy
    })
  }

  const handleRiceChange = (riceId, nextVal) => {
    const clean = Math.max(0, Math.min(99, toNumber(nextVal, 0)))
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

  const handleQuickPortion = (qp) => {
    setActiveQuickId(qp.id)
    if (sizeRows.length === 0) return

    if (!isChicken) {
      const matched = sizeRows.find((r) => r.id === qp.id) || sizeRows[0]
      setSizeCounts(matched ? { [matched.id]: 1 } : {})
      return
    }

    const fullRow = sizeRows.find((r) => toNumber(r.mult, 1) >= 1) || sizeRows[0]
    const halfRow =
      sizeRows.find((r) => toNumber(r.mult, 0) > 0 && toNumber(r.mult, 0) < 1) ||
      sizeRows.find((r) => isHalfLabel(r.label)) ||
      null

    const next = {}
    if (qp.id === '0.5') {
      if (halfRow) next[halfRow.id] = 1
      else next[fullRow.id] = 1
    } else if (qp.id === '1') {
      next[fullRow.id] = 1
    } else if (qp.id === '1.5' && halfRow) {
      next[fullRow.id] = 1
      next[halfRow.id] = 1
    } else if (qp.id === '2') {
      next[fullRow.id] = 2
    } else if (qp.id === '2.5' && halfRow) {
      next[fullRow.id] = 2
      next[halfRow.id] = 1
    } else if (qp.id === '3') {
      next[fullRow.id] = 3
    } else {
      next[fullRow.id] = Math.max(1, Math.round(qp.mult))
    }
    setSizeCounts(next)
  }

  const sizesSubtotal = useMemo(() => {
    return sizeRows.reduce((sum, row) => {
      const c = toNumber(sizeCounts[row.id], 0)
      return sum + row.price * c
    }, 0)
  }, [sizeRows, sizeCounts])

  const totalPortionsCount = useMemo(() => {
    const sum = Object.values(sizeCounts).reduce((acc, v) => acc + toNumber(v, 0), 0)
    return sum > 0 ? sum : 1
  }, [sizeCounts])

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

  const isOpen = settings?.isOpen !== false
  const closedText = settings?.closedMessage || 'المطعم مغلق حاليًا لاستقبال الطلبات'

  const activeRiceObj = useMemo(() => {
    if (lastRiceId && toNumber(riceCounts[lastRiceId], 0) > 0) {
      return riceOptions.find((r) => r.id === lastRiceId) || null
    }
    const firstSelected = riceOptions.find((r) => toNumber(riceCounts[r.id], 0) > 0)
    return firstSelected || null
  }, [lastRiceId, riceCounts, riceOptions])

  const heroImg = resolveImageUrl(activeRiceObj?.image, item.image, image)

  const handleAdd = () => {
    const chosenSizes = sizeRows
      .filter((r) => toNumber(sizeCounts[r.id], 0) > 0)
      .map((r) => ({
        id: r.id,
        label: r.label,
        qty: toNumber(sizeCounts[r.id], 0),
        price: r.price,
      }))

    const chosenRice = riceOptions
      .filter((r) => toNumber(riceCounts[r.id], 0) > 0)
      .map((r) => ({
        id: r.id,
        label: r.label,
        qty: toNumber(riceCounts[r.id], 0),
        price: r.price,
      }))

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
      notes: normalizeText(notes),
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
            </div>
          </div>

          <div className="px-3.5 py-3 space-y-3">
            {sizeRows.length > 0 && (
              <SectionCard
                icon={UtensilsCrossed}
                title="الحجم والكمية"
                hint={isChicken ? 'يمكن دمج حبة + نصف' : 'اختر الحجم والكمية'}
              >
                {quickPortions.length > 1 && (
                  <div className="grid grid-cols-3 gap-1.5 mb-3">
                    {quickPortions.map((qp) => {
                      const active = activeQuickId === qp.id
                      return (
                        <button
                          key={qp.id}
                          type="button"
                          onClick={() => handleQuickPortion(qp)}
                          className={`rounded-xl border px-2 py-2 text-[11.5px] font-extrabold transition active:scale-95 ${
                            active
                              ? 'border-[#f7e5ab] bg-gradient-to-b from-[#f6e3a6] via-[#dcae2e] to-[#c49212] text-[#17130a] shadow-[0_6px_18px_-6px_rgba(220,174,46,0.75)]'
                              : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-primary/35 hover:text-white'
                          }`}
                        >
                          {qp.label}
                        </button>
                      )
                    })}
                  </div>
                )}

                <div className="space-y-2">
                  {sizeRows.map((row) => {
                    const count = toNumber(sizeCounts[row.id], 0)
                    const active = count > 0
                    return (
                      <div
                        key={row.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                          active
                            ? 'border-primary/65 bg-primary/10'
                            : 'border-white/10 bg-white/[0.025]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[13px] font-extrabold text-white truncate">
                            {row.label}
                          </span>
                          <span className="shrink-0 text-[12.5px] font-bold text-primary">
                            +{money(row.price)}
                          </span>
                        </div>

                        <QuantityStepper
                          value={count}
                          min={0}
                          max={50}
                          onChange={(val) => {
                            setActiveQuickId('')
                            setMapCount(setSizeCounts, row.id, val)
                          }}
                        />
                      </div>
                    )
                  })}
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl border border-primary/25 bg-primary/[0.07] px-3.5 py-2">
                  <span className="text-[12px] font-bold text-primary">
                    {totalPortionsCount} {totalPortionsCount === 1 ? 'وجبة مختارة' : 'وجبات مختارة'}
                  </span>
                  <span className="text-[13px] font-extrabold text-primary">
                    {money(sizesSubtotal)}
                  </span>
                </div>
              </SectionCard>
            )}

            {riceOptions.length > 0 && (
              <SectionCard
                title={supportsRice ? 'الرز' : 'الاختيارات'}
                hint={isGrillOrMeat ? 'مشمول مع اللحم – اختياري' : 'اختياري – دمج أنواع وكميات'}
              >
                <div className="space-y-2">
                  {riceOptions.map((rice) => {
                    const count = toNumber(riceCounts[rice.id], 0)
                    const active = count > 0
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
                          max={50}
                          onChange={(val) => handleRiceChange(rice.id, val)}
                        />
                      </div>
                    )
                  })}
                </div>
              </SectionCard>
            )}

            {sideExtras.length > 0 && (
              <SectionCard
                title="إضافات جانبية"
                hint={isGrillOrMeat ? 'تناسب الولائم واللحم' : 'اختياري – صور وإضافة سريعة'}
              >
                <div className="flex gap-2.5 overflow-x-auto pb-1.5 -mx-1 px-1 snap-x">
                  {sideExtras.map((ex) => {
                    const count = toNumber(extraCounts[ex.id], 0)
                    const active = count > 0
                    return (
                      <div
                        key={ex.id}
                        onClick={() => {
                          if (count === 0) setMapCount(setExtraCounts, ex.id, 1)
                        }}
                        className={`w-40 shrink-0 snap-start rounded-2xl border p-2.5 flex flex-col justify-between transition cursor-pointer ${
                          active
                            ? 'border-primary bg-primary/12 shadow-[0_6px_18px_-8px_rgba(220,174,46,0.5)]'
                            : 'border-white/12 bg-[#16161c] hover:border-primary/40'
                        }`}
                      >
                        <div className="relative h-24 w-full overflow-hidden rounded-xl bg-black/50 mb-2.5">
                          {ex.image ? (
                            <SmartImage
                              src={ex.image}
                              alt={ex.label}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full grid place-items-center text-primary/60 text-xs font-bold">
                              إضافة
                            </div>
                          )}

                          {count === 0 ? (
                            <button
                              type="button"
                              aria-label={`إضافة ${ex.label}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                setMapCount(setExtraCounts, ex.id, 1)
                              }}
                              className="absolute bottom-1.5 left-1.5 grid h-7 w-7 place-items-center rounded-full border border-[#f7e5ab]/70 bg-gradient-to-b from-[#f6e3a6] via-[#dcae2e] to-[#c49212] text-[#17130a] shadow active:scale-90 transition"
                            >
                              <Plus size={15} strokeWidth={2.6} />
                            </button>
                          ) : (
                            <span className="absolute top-1.5 right-1.5 rounded-full bg-primary px-2 py-0.5 text-[10px] font-extrabold text-[#17130a] shadow">
                              ×{count}
                            </span>
                          )}
                        </div>

                        <div>
                          <div
                            style={SIDE_EXTRA_FONT_STYLE}
                            className="text-[18px] font-bold text-white leading-snug break-words"
                          >
                            {ex.label}
                          </div>
                          {ex.promoTag && (
                            <div
                              style={SIDE_EXTRA_FONT_STYLE}
                              className={`mt-1 inline-block rounded border-r-2 px-2 py-0.5 text-[13.5px] leading-snug break-words ${BANQUET_TAG_CLASS}`}
                            >
                              {ex.promoTag}
                            </div>
                          )}
                          <div className="mt-2 flex items-center justify-between gap-1">
                            <span className="text-[12px] font-bold text-primary">
                              {money(ex.price)}
                            </span>
                            {count > 0 && (
                              <div
                                className="inline-flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  aria-label="تقليل"
                                  onClick={() => setMapCount(setExtraCounts, ex.id, count - 1)}
                                  className="grid h-6 w-6 place-items-center rounded-md border border-white/15 bg-white/5 text-white hover:border-primary/40"
                                >
                                  <Minus size={11} />
                                </button>
                                <button
                                  type="button"
                                  aria-label="زيادة"
                                  onClick={() => setMapCount(setExtraCounts, ex.id, count + 1)}
                                  className="grid h-6 w-6 place-items-center rounded-md bg-primary text-[#17130a]"
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                            )}
                          </div>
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
              className="btn-gold flex-1 h-11 px-4 rounded-xl text-[13.5px] font-extrabold flex items-center justify-between active:scale-[0.99] transition"
            >
              <span>أضف للسلة</span>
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
