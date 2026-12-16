// OrdersTab.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import {
  Phone,
  MessageCircle,
  MapPin,
  ChevronDown,
  RefreshCw,
  Loader2,
  Inbox,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Send,
  Trash2,
} from 'lucide-react'
import { useLiveShared } from '../../lib/useLive'
import { db } from '../../lib/db'
import { share } from '../../lib/share'
import MapView from '../MapView'
import {
  STATUSES,
  statusMeta,
  money,
  formatDate,
  ORDER_TYPE_LABEL,
  PAYMENT_LABEL,
  buildOrderMessage,
} from '../../constants'

const LOCAL_ORDERS_KEY = 'fakhama_local_orders_v1'
const SOUND_ENABLED_KEY = 'fakhama_orders_sound_enabled_v1'
const DELIVERY_SUPABASE_URL = 'https://hgvdfxwryrgiltjeojiw.supabase.co'
const DELIVERY_SUPABASE_KEY = 'sb_publishable_22uvtFKPYNze_6kRmn-ilg_CL5FlJt8'
const CASHIER_WHATSAPP_PHONE = '966539747778'
// نغمة التنبيه المخصصة المرفوعة في مجلد public
const CUSTOM_SOUND_URL = '/Old%20ring%20tone.mp3'

const FALLBACK_STATUSES = [
  { key: 'جديد', label: 'جديد' },
  { key: 'مقبول', label: 'مقبول' },
  { key: 'قيد التحضير', label: 'قيد التحضير' },
  { key: 'مع المندوب', label: 'مع المندوب' },
  { key: 'مكتمل', label: 'مكتمل' },
  { key: 'ملغي', label: 'ملغي' },
]

const deliverySupabase = createClient(DELIVERY_SUPABASE_URL, DELIVERY_SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

function readSavedSoundEnabled() {
  try {
    return localStorage.getItem(SOUND_ENABLED_KEY) === '1'
  } catch {
    return false
  }
}

function writeSavedSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_ENABLED_KEY, enabled ? '1' : '0')
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function clearLocalOrders() {
  try {
    localStorage.removeItem(LOCAL_ORDERS_KEY)
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

async function deleteSharedOrderRecord(orderObj) {
  const candidates = [orderObj?.id, orderObj?.orderNo, orderObj?.orderNumber]
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(String)

  if (!candidates.length) return

  const deleteFn =
    db?.deleteShared ||
    db?.removeShared ||
    db?.delete ||
    db?.remove ||
    null

  if (typeof deleteFn !== 'function') {
    throw new Error('دالة الحذف غير متوفرة في lib/db.js')
  }

  let lastErr = null
  for (const id of candidates) {
    try {
      await deleteFn.call(db, 'orders', id)
      return
    } catch (e) {
      lastErr = e
    }
  }
  if (lastErr) throw lastErr
}

function mapArabicStatusToDelivery(status) {
  const s = String(status || '').trim()
  const lower = s.toLowerCase()
  if (s.includes('مكتمل') || s.includes('تسليم') || lower === 'delivered' || lower === 'completed') {
    return 'delivered'
  }
  if (
    s.includes('مندوب') ||
    s.includes('توصيل') ||
    s.includes('طريق') ||
    lower === 'picked' ||
    lower === 'on_the_way'
  ) {
    return 'picked'
  }
  if (s.includes('تحضير') || s.includes('تجهيز') || lower === 'preparing') return 'preparing'
  if (s.includes('مقبول') || s.includes('قبول') || lower === 'accepted') return 'accepted'
  if (s.includes('ملغي') || rawIncludesCancel(s, lower)) return 'cancelled'
  return 'assigned'
}

function rawIncludesCancel(s, lower) {
  return s.includes('إلغاء') || s.includes('الغاء') || lower === 'cancelled' || lower === 'canceled'
}

function isNewOrderStatus(status) {
  const s = String(status || '').trim().toLowerCase()
  return s === 'جديد' || s.includes('جديد') || s === 'new'
}

function getOrderCode(orderObj) {
  const raw = String(
    orderObj?.orderNo || orderObj?.orderNumber || orderObj?.code || orderObj?.id || '',
  ).trim()
  if (!raw) return ''
  return raw.startsWith('#') ? raw : `#${raw}`
}

function getOrderDigits(orderObj) {
  const raw = String(
    orderObj?.orderNo || orderObj?.orderNumber || orderObj?.code || orderObj?.id || '',
  ).trim()
  return raw.replace(/^#?BF-?/i, '').trim()
}

function formatPriceNum(val) {
  const num = Number(val)
  if (!Number.isFinite(num)) return '0.00'
  return num.toFixed(2)
}

function splitItemDetails(rawText) {
  const str = String(rawText || '').trim()
  if (!str) return []
  return str
    .split(/\s*(?:\||\|\||،|,|\+|\/)\s*/g)
    .map((part) => part.trim())
    .filter(Boolean)
}

function formatQtyEntry(entry) {
  if (!entry) return ''
  if (typeof entry === 'string') return entry.trim()
  const label = String(entry.label || entry.name || entry.title || '').trim()
  if (!label) return ''
  const qty = Number(entry.qty) || 1
  return qty > 1 ? `${label} ×${qty}` : label
}

function extractSidePrice(entry) {
  if (!entry || typeof entry === 'string') return null
  const rawPrice =
    entry.price ??
    entry.unitPrice ??
    entry.amount ??
    entry.extraPrice ??
    entry.addonPrice ??
    null
  if (rawPrice === null || rawPrice === undefined || rawPrice === '') return null
  const num = Number(rawPrice)
  return Number.isFinite(num) && num > 0 ? num : null
}

function getStructuredItemBreakdown(item) {
  if (!item || typeof item !== 'object') {
    return { sizeStr: '', riceStr: '', extrasStr: '', notesStr: '' }
  }

  let sizeStr = typeof item.size === 'string' ? item.size.trim() : ''
  if (!sizeStr && Array.isArray(item.sizes) && item.sizes.length) {
    sizeStr = item.sizes.map(formatQtyEntry).filter(Boolean).join(' + ')
  }

  let riceStr = typeof item.rice === 'string' ? item.rice.trim() : ''
  if (!riceStr && Array.isArray(item.riceOptions) && item.riceOptions.length) {
    riceStr = item.riceOptions.map(formatQtyEntry).filter(Boolean).join(' + ')
  }

  const extrasArr = Array.isArray(item.extras)
    ? item.extras
    : Array.isArray(item.addOns)
      ? item.addOns
      : Array.isArray(item.addons)
        ? item.addons
        : []
  const extrasStr = extrasArr.map(formatQtyEntry).filter(Boolean).join(' + ')

  const notesStr = typeof item.notes === 'string' ? item.notes.trim() : ''

  return { sizeStr, riceStr, extrasStr, notesStr }
}

function getSideDetailsWithPrices(item) {
  const structuredLists = [
    item?.riceOptions,
    item?.addOns,
    item?.addons,
    item?.extras,
    item?.options,
    item?.sideItems,
    item?.sides,
  ].filter(Array.isArray)

  const structuredEntries = []
  for (const list of structuredLists) {
    for (const entry of list) {
      if (!entry) continue
      if (typeof entry === 'string') {
        for (const p of splitItemDetails(entry)) {
          structuredEntries.push({ label: p, price: null })
        }
      } else if (typeof entry === 'object') {
        const label = formatQtyEntry(entry)
        if (label) {
          structuredEntries.push({ label, price: extractSidePrice(entry) })
        }
      }
    }
  }

  const extraTextParts = [
    item?.optionLabel,
    typeof item?.size === 'string' ? item.size : '',
    typeof item?.rice === 'string' ? item.rice : '',
    item?.notes,
  ]
    .flatMap(splitItemDetails)
    .filter(Boolean)

  const seen = new Set(structuredEntries.map((e) => e.label))
  const combined = [...structuredEntries]

  for (const part of extraTextParts) {
    if (seen.has(part)) continue
    seen.add(part)
    const match = part.match(/^(.*?)\s*(?:—|-|:|\()\s*(\d+(?:\.\d+)?)\s*(?:ر\.?س|ريال)?\)?\s*$/)
    if (match) {
      const cleanLabel = match[1].trim()
      const num = Number(match[2])
      if (cleanLabel && Number.isFinite(num) && num > 0) {
        combined.push({ label: cleanLabel, price: num })
        continue
      }
    }
    combined.push({ label: part, price: null })
  }

  return combined
}

function buildDeliveryPayload(orderObj, status) {
  const customerName = orderObj?.customer?.name || orderObj?.customerName || 'عميل'
  const customerPhone = orderObj?.customer?.phone || orderObj?.customerPhone || ''
  const district = orderObj?.address?.district || orderObj?.district || orderObj?.neighborhood || ''
  const street = orderObj?.address?.street || orderObj?.street || ''
  const area = [district, street].filter(Boolean).join(' — ') || orderObj?.addressLine || ''
  const amount = Number(orderObj?.total ?? orderObj?.totalAmount) || 0
  const digits = getOrderDigits(orderObj)
  const code = getOrderCode(orderObj)
  const courierName = String(
    orderObj?.courierName || orderObj?.driverName || orderObj?.courier?.name || '',
  ).trim()
  const courierPhone = String(
    orderObj?.courierPhone || orderObj?.driverPhone || orderObj?.courier?.phone || '',
  ).trim()

  const fullPayload = {
    code: code || digits,
    order_no: digits || code,
    order_number: digits || code,
    status: mapArabicStatusToDelivery(status || orderObj?.status),
    customer: customerName,
    phone: customerPhone,
    area,
    amount,
    notes: orderObj?.notes || '',
    payment: PAYMENT_LABEL[orderObj?.payment] || orderObj?.payment || '',
    order_type: ORDER_TYPE_LABEL[orderObj?.orderType] || orderObj?.orderType || '',
    items: Array.isArray(orderObj?.items) ? orderObj.items : [],
    ...(courierName ? { courier_name: courierName } : {}),
    ...(courierPhone ? { courier_phone: courierPhone } : {}),
  }

  const corePayload = {
    code: code || digits,
    order_no: digits || code,
    order_number: digits || code,
    status: mapArabicStatusToDelivery(status || orderObj?.status),
    customer: customerName,
    phone: customerPhone,
    area,
    amount,
  }

  return { fullPayload, corePayload }
}

function findMatchingDeliveryRow(rows, orderObj) {
  if (!Array.isArray(rows) || !rows.length || !orderObj) return null
  const candidates = [
    orderObj?.id,
    orderObj?.orderNo,
    orderObj?.orderNumber,
    orderObj?.code,
    getOrderDigits(orderObj),
    getOrderCode(orderObj),
  ]
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
    .map((v) => String(v).trim())

  const keySet = new Set(candidates)

  return (
    rows.find((r) => {
      const rKeys = [
        r.id,
        r.code,
        r.order_no,
        r.order_number,
        String(r.code || '').replace(/^#?BF-?/i, '').trim(),
      ]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
        .map((v) => String(v).trim())

      return rKeys.some((k) => keySet.has(k))
    }) || null
  )
}

async function upsertDeliveryOrder(orderObj, status) {
  if (!orderObj) return
  const digits = getOrderDigits(orderObj)
  const code = getOrderCode(orderObj)
  if (!digits && !code && !orderObj?.id) return

  const { fullPayload, corePayload } = buildDeliveryPayload(orderObj, status ?? orderObj?.status)

  try {
    const { data: rows } = await deliverySupabase
      .from('orders')
      .select('id, code, order_no, order_number, status')
      .limit(200)

    const existing = findMatchingDeliveryRow(rows, orderObj)

    if (existing?.id != null) {
      const { error: updFullErr } = await deliverySupabase
        .from('orders')
        .update(fullPayload)
        .eq('id', existing.id)

      if (updFullErr) {
        await deliverySupabase
          .from('orders')
          .update(corePayload)
          .eq('id', existing.id)
      }
      return
    }

    const { error: insFullErr } = await deliverySupabase
      .from('orders')
      .insert([fullPayload])

    if (insFullErr) {
      await deliverySupabase
        .from('orders')
        .insert([corePayload])
    }
  } catch {
    // تجاهل خطأ الشبكة المؤقت وإعادة المحاولة لاحقاً
  }
}

function normalizeOrder(raw) {
  if (!raw || typeof raw !== 'object') return null
  const inner = raw.data && typeof raw.data === 'object' ? raw.data : {}
  const merged = {
    ...inner,
    ...raw,
    id: raw.id ?? inner.id,
    orderNo: raw.orderNo ?? inner.orderNo,
    orderNumber: raw.orderNumber ?? inner.orderNumber,
    status: raw.status ?? inner.status ?? 'جديد',
    createdAt: raw.createdAt ?? inner.createdAt,
  }
  return merged
}

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.map(normalizeOrder).filter(Boolean) : []
  } catch {
    return []
  }
}

function updateLocalOrderFields(orderObj, patch) {
  try {
    const ids = new Set(
      [orderObj?.id, orderObj?.orderNo, orderObj?.orderNumber]
        .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
        .map(String),
    )
    const list = readLocalOrders()
    const next = list.map((o) => {
      if (!o) return o
      const match =
        ids.has(String(o.id ?? '')) ||
        ids.has(String(o.orderNo ?? '')) ||
        ids.has(String(o.orderNumber ?? ''))
      return match ? { ...o, ...patch } : o
    })
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(next))
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function orderKey(o) {
  return String(o?.id || o?.orderNo || o?.orderNumber || '')
}

function orderTimestamp(o) {
  const t = o?.createdAt ? Date.parse(o.createdAt) : NaN
  return Number.isFinite(t) ? t : 0
}

function toIntl(phone) {
  const d = String(phone || '').replace(/\D/g, '')
  if (d.startsWith('966')) return d
  if (d.startsWith('0')) return `966${d.slice(1)}`
  if (d.length === 9) return `966${d}`
  return d
}

function isPickupOrder(order) {
  const rawType = String(
    order?.orderType || order?.type || order?.deliveryType || '',
  )
    .trim()
    .toLowerCase()

  return (
    rawType.includes('pickup') ||
    rawType.includes('takeaway') ||
    rawType.includes('self') ||
    rawType.includes('استلام')
  )
}

function isDriverStatus(step) {
  const key = String(step?.key || '').trim().toLowerCase()
  const label = String(step?.label || '').trim().toLowerCase()
  return (
    key.includes('مندوب') ||
    key.includes('توصيل') ||
    key.includes('driver') ||
    key.includes('courier') ||
    key.includes('delivery') ||
    label.includes('مندوب') ||
    label.includes('توصيل') ||
    label.includes('driver') ||
    label.includes('courier') ||
    label.includes('delivery')
  )
}

function buildCashierSummary(orderObj, settings) {
  const code = getOrderCode(orderObj) || (orderObj?.id ? `#${orderObj.id}` : '')
  const statusText = String(orderObj?.status || 'جديد').trim()
  const orderTypeText = ORDER_TYPE_LABEL[orderObj?.orderType] || orderObj?.orderType || 'توصيل'
  const paymentText = PAYMENT_LABEL[orderObj?.payment] || orderObj?.payment || ''
  const customerName = orderObj?.customer?.name || orderObj?.customerName || 'عميل'
  const customerPhone = orderObj?.customer?.phone || orderObj?.customerPhone || ''
  const district = orderObj?.address?.district || orderObj?.district || ''
  const street = orderObj?.address?.street || orderObj?.street || ''
  const addressText = [district, street].filter(Boolean).join(' — ')

  const itemsList = Array.isArray(orderObj?.items) ? orderObj.items : []
  let totalQty = 0
  let itemsSubtotal = 0

  const itemsBlock = itemsList.length
    ? itemsList
        .map((it) => {
          const qty = Math.max(1, Number(it?.qty) || 1)
          totalQty += qty
          const unitPrice = Number(it?.price) || 0
          const lineTotalNum =
            Number(it?.lineTotal ?? it?.total) > 0
              ? Number(it?.lineTotal ?? it?.total)
              : unitPrice * qty
          itemsSubtotal += lineTotalNum

          const title = `*• ${it?.name || 'صنف'} (×${qty})${lineTotalNum > 0 ? ` — ${formatPriceNum(lineTotalNum)} ر.س` : ''}*`
          const sideDetails = getSideDetailsWithPrices(it)

          if (!sideDetails.length) return title
          const detailLines = sideDetails
            .map((d) =>
              d.price && d.price > 0
                ? `     ↳ ${d.label} — ${formatPriceNum(d.price)} ر.س`
                : `     ↳ ${d.label}`,
            )
            .join('\n')
          return `${title}\n${detailLines}`
        })
        .join('\n\n')
    : String(buildOrderMessage(orderObj, settings) || '').trim()

  const deliveryFeeNum = Number(orderObj?.deliveryFee) || 0
  const discountNum = Number(orderObj?.discount) || 0
  const rawGrandTotal = Number(orderObj?.total ?? orderObj?.totalAmount)
  const subtotalNum =
    itemsSubtotal > 0
      ? itemsSubtotal
      : Number.isFinite(rawGrandTotal) && rawGrandTotal > 0
        ? Math.max(0, rawGrandTotal - deliveryFeeNum + discountNum)
        : 0
  const grandTotal =
    Number.isFinite(rawGrandTotal) && rawGrandTotal > 0
      ? rawGrandTotal
      : Math.max(0, subtotalNum + deliveryFeeNum - discountNum)

  const topLines = [
    code ? `*طلب ${code} — مطاعم بيت الفخامة*` : `*طلب — مطاعم بيت الفخامة*`,
    `*الحالة:* ${statusText}`,
    `*النوع:* ${orderTypeText}`,
    paymentText ? `*الدفع:* ${paymentText}` : '',
    `━━━━━━━━━━━━━━━━━━━━`,
  ].filter(Boolean)

  const summaryLines = [
    `━━━━━━━━━━━━━━━━━━━━`,
    `*المجموع:* ${formatPriceNum(subtotalNum)} ر.س`,
    `*رسوم التوصيل:* ${formatPriceNum(deliveryFeeNum)} ر.س`,
    discountNum > 0 ? `*الخصم:* -${formatPriceNum(discountNum)} ر.س` : '',
    `━━━━━━━━━━━━━━━━━━━━`,
    `*الإجمالي:* ${formatPriceNum(grandTotal)} ر.س`,
    totalQty > 0 ? `*إجمالي القطع:* ${totalQty} أصناف` : '',
    orderObj?.notes ? `*ملاحظات:* ${orderObj.notes}` : '',
    ``,
    `*العميل:* ${customerName}`,
    customerPhone ? `*الجوال:* ${customerPhone}` : '',
    addressText ? `*العنوان:* ${addressText}` : '',
  ].filter((line) => line !== undefined && line !== null && line !== '')

  return `${topLines.join('\n')}\n\n*الأصناف:*\n\n${itemsBlock}\n\n${summaryLines.join('\n')}`.trim()
}

function buildCustomerStatusMessage(orderObj, settings) {
  const raw = String(orderObj?.status || '').trim()
  const lower = raw.toLowerCase()
  const customerName = orderObj?.customer?.name || orderObj?.customerName || 'عميلنا العزيز'
  const orderNumber = orderObj?.orderNo || orderObj?.orderNumber || orderObj?.id || ''
  const isPickup = isPickupOrder(orderObj)

  if (raw.includes('تحضير') || raw.includes('تجهيز') || lower.includes('prepar')) {
    return `مرحبًا ${customerName}، طلبك رقم ${orderNumber} قيد التحضير الآن في مطاعم بيت الفخامة.`
  }

  if (
    raw.includes('مندوب') ||
    raw.includes('توصيل') ||
    raw.includes('طريق') ||
    lower.includes('driver') ||
    lower.includes('delivery') ||
    lower.includes('way')
  ) {
    return `مرحبًا ${customerName}، طلبك رقم ${orderNumber} خرج الآن مع المندوب في طريقه إليك.`
  }

  if (
    raw.includes('مكتمل') ||
    raw.includes('تسليم') ||
    raw.includes('تم') ||
    lower.includes('complet') ||
    lower.includes('deliver') ||
    lower.includes('done')
  ) {
    if (isPickup) {
      return `مرحبًا ${customerName}، تم تجهيز طلبك رقم ${orderNumber} في مطاعم بيت الفخامة وهو جاهز الآن، يمكنك التفضل باستلامه في أي وقت، ونسعد بخدمتك دائماً.`
    }
    return `مرحبًا ${customerName}، تم تسليم طلبك رقم ${orderNumber} بنجاح، نسعد بخدمتك دائماً في مطاعم بيت الفخامة.`
  }

  if (raw.includes('ملغي') || rawIncludesCancel(raw, lower)) {
    return `مرحبًا ${customerName}، نعتذر منك؛ تم إلغاء الطلب رقم ${orderNumber} في مطاعم بيت الفخامة.`
  }

  const lead =
    raw.includes('مقبول') || raw.includes('قبول') || lower.includes('accept')
      ? `مرحبًا ${customerName}، تم قبول طلبك رقم ${orderNumber} من مطاعم بيت الفخامة، وهذه تفاصيل طلبك:`
      : `مرحبًا ${customerName}، تم استلام طلبك رقم ${orderNumber} في مطاعم بيت الفخامة، وهذه تفاصيل طلبك:`

  return `${lead}\n\n${buildOrderMessage(orderObj, settings)}`
}

export default function OrdersTab({ settings }) {
  const { data, loading, refetch } = useLiveShared('orders', { order: '-createdAt', limit: 100 })
  const [localVersion, setLocalVersion] = useState(0)
  const [statusOverrides, setStatusOverrides] = useState({})
  const [filter, setFilter] = useState('الكل')
  const [expanded, setExpanded] = useState({})
  const [busyId, setBusyId] = useState('')
  const [err, setErr] = useState('')
  const [soundErr, setSoundErr] = useState('')
  const [courierForm, setCourierForm] = useState({})
  const [activeCourierRow, setActiveCourierRow] = useState({})
  const [soundEnabled, setSoundEnabled] = useState(() => readSavedSoundEnabled())
  const [ringing, setRinging] = useState(false)
  const [alertOrderCode, setAlertOrderCode] = useState('')
  const [copiedKey, setCopiedKey] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearing, setClearing] = useState(false)

  const syncedSignaturesRef = useRef(new Set())
  const audioCtxRef = useRef(null)
  const customAudioRef = useRef(null)
  const ringIntervalRef = useRef(null)
  const alertedNewOrderKeysRef = useRef(new Set())
  const initializedOrdersRef = useRef(false)

  // دمج كافة مراحل الطلب لضمان عدم توقف الطلب عند التحضير/التجهيز
  const availableStatuses = useMemo(() => {
    const base = Array.isArray(STATUSES) && STATUSES.length ? STATUSES : FALLBACK_STATUSES
    const map = new Map()
    for (const s of base) {
      if (s?.key) map.set(String(s.key).trim(), s)
    }
    for (const fs of FALLBACK_STATUSES) {
      const hasSimilar = Array.from(map.keys()).some((k) => {
        if (fs.key === 'قيد التحضير') return k.includes('تحضير') || k.includes('تجهيز')
        if (fs.key === 'مع المندوب') return isDriverStatus({ key: k, label: k })
        if (fs.key === 'مكتمل') return k.includes('مكتمل') || k.includes('تسليم')
        if (fs.key === 'ملغي') return k.includes('ملغي') || k.includes('الغاء') || k.includes('إلغاء')
        return k === fs.key
      })
      if (!hasSimilar) {
        map.set(fs.key, fs)
      }
    }
    return Array.from(map.values())
  }, [])

  const clearRingTimer = useCallback(() => {
    if (ringIntervalRef.current) {
      clearInterval(ringIntervalRef.current)
      ringIntervalRef.current = null
    }
  }, [])

  const silenceAudioNow = useCallback(() => {
    clearRingTimer()
    try {
      if (customAudioRef.current) {
        customAudioRef.current.pause()
        customAudioRef.current.currentTime = 0
      }
    } catch {
      // تجاهل أخطاء إيقاف الصوت
    }
  }, [clearRingTimer])

  const getAudioContext = useCallback(() => {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return null
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx()
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume()
    }
    return audioCtxRef.current
  }, [])

  const playLoudChime = useCallback(() => {
    setSoundErr('')
    try {
      if (CUSTOM_SOUND_URL) {
        if (!customAudioRef.current) {
          customAudioRef.current = new Audio(CUSTOM_SOUND_URL)
          customAudioRef.current.volume = 1.0
          customAudioRef.current.addEventListener('error', () => {
            setSoundErr(`تعذر تحميل ملف الصوت (${CUSTOM_SOUND_URL}). تأكد من رفعه داخل مجلد public.`)
          })
        }
        customAudioRef.current.currentTime = 0
        const playPromise = customAudioRef.current.play()
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch((e) => {
            if (e?.name === 'AbortError') return
            setSoundErr(e?.message ? `تعذر تشغيل النغمة: ${e.message}` : 'تعذر تشغيل النغمة في المتصفح.')
          })
        }
        return
      }

      const ctx = getAudioContext()
      if (!ctx) return
      const now = ctx.currentTime
      const sequence = [
        { freq: 1046.5, at: 0, dur: 0.14 },
        { freq: 1318.5, at: 0.15, dur: 0.14 },
        { freq: 1567.98, at: 0.30, dur: 0.18 },
        { freq: 1046.5, at: 0.54, dur: 0.14 },
        { freq: 1318.5, at: 0.69, dur: 0.14 },
        { freq: 1567.98, at: 0.84, dur: 0.22 },
      ]

      sequence.forEach(({ freq, at, dur }) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(freq, now + at)
        gain.gain.setValueAtTime(0.001, now + at)
        gain.gain.exponentialRampToValueAtTime(0.45, now + at + 0.02)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + at + dur)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + at)
        osc.stop(now + at + dur + 0.02)
      })
    } catch (e) {
      setSoundErr(e?.message ? `خطأ في الصوت: ${e.message}` : 'تعذر تشغيل الصوت.')
    }
  }, [getAudioContext])

  const enableSound = () => {
    getAudioContext()
    writeSavedSoundEnabled(true)
    setSoundEnabled(true)
    playLoudChime()
  }

  const handleTestSound = () => {
    getAudioContext()
    writeSavedSoundEnabled(true)
    setSoundEnabled(true)
    playLoudChime()
  }

  const stopRinging = useCallback(() => {
    silenceAudioNow()
    setRinging(false)
    setAlertOrderCode('')
  }, [silenceAudioNow])

  useEffect(() => {
    return () => {
      silenceAudioNow()
    }
  }, [silenceAudioNow])

  const handleCopySummary = async (orderObj, rowKey) => {
    const text = buildCashierSummary(orderObj, settings)
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text)
      } else {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      }
      setCopiedKey(rowKey)
      setTimeout(() => {
        setCopiedKey((prev) => (prev === rowKey ? '' : prev))
      }, 2000)
    } catch {
      // تجاهل خطأ النسخ
    }
  }

  const handleSendToCashier = (orderObj) => {
    const phone = toIntl(CASHIER_WHATSAPP_PHONE)
    if (!phone) return
    share.whatsapp(phone, buildCashierSummary(orderObj, settings))
  }

  useEffect(() => {
    const sync = () => setLocalVersion((v) => v + 1)
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LOCAL_ORDERS_KEY) sync()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', sync)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', sync)
    }
  }, [])

  const allOrders = useMemo(() => {
    void localVersion
    const remoteList = Array.isArray(data) ? data.map(normalizeOrder).filter(Boolean) : []
    const localList = readLocalOrders()

    const merged = new Map()
    for (const loc of localList) {
      const k = orderKey(loc)
      if (!k) continue
      merged.set(k, loc)
    }
    for (const rem of remoteList) {
      const k = orderKey(rem)
      if (!k) continue
      const existing = merged.get(k)
      merged.set(k, existing ? { ...existing, ...rem } : rem)
    }

    return Array.from(merged.values())
      .map((o) => {
        const k = orderKey(o)
        const ov =
          statusOverrides[k] ??
          (o.id != null ? statusOverrides[String(o.id)] : undefined) ??
          (o.orderNo != null ? statusOverrides[String(o.orderNo)] : undefined) ??
          (o.orderNumber != null ? statusOverrides[String(o.orderNumber)] : undefined)
        if (!ov) return o
        return typeof ov === 'string' ? { ...o, status: ov } : { ...o, ...ov }
      })
      .sort((a, b) => orderTimestamp(b) - orderTimestamp(a))
  }, [data, localVersion, statusOverrides])

  useEffect(() => {
    if (!allOrders.length && !initializedOrdersRef.current) return

    const newOrders = allOrders.filter((o) => isNewOrderStatus(o.status) && orderKey(o))
    const currentNewKeys = new Set(newOrders.map((o) => orderKey(o)))

    if (!initializedOrdersRef.current) {
      initializedOrdersRef.current = true
      alertedNewOrderKeysRef.current = new Set(currentNewKeys)
      if (newOrders.length > 0) {
        const latestCode = getOrderCode(newOrders[0]) || newOrders[0].orderNo || newOrders[0].id || ''
        setAlertOrderCode(String(latestCode))
        setRinging(true)
        if (soundEnabled) {
          playLoudChime()
        }
      }
      return
    }

    for (const prevKey of Array.from(alertedNewOrderKeysRef.current)) {
      if (!currentNewKeys.has(prevKey)) {
        alertedNewOrderKeysRef.current.delete(prevKey)
      }
    }

    const brandNewOrders = newOrders.filter((o) => !alertedNewOrderKeysRef.current.has(orderKey(o)))

    if (brandNewOrders.length > 0) {
      for (const ord of brandNewOrders) {
        alertedNewOrderKeysRef.current.add(orderKey(ord))
      }
      const newest = brandNewOrders[0]
      const code = getOrderCode(newest) || newest.orderNo || newest.id || ''
      setAlertOrderCode(String(code))
      setRinging(true)
      if (soundEnabled) {
        playLoudChime()
      }
    } else if (newOrders.length === 0) {
      silenceAudioNow()
      setRinging(false)
      setAlertOrderCode('')
    }
  }, [allOrders, soundEnabled, playLoudChime, silenceAudioNow])

  useEffect(() => {
    clearRingTimer()
    if (!ringing || !soundEnabled) return
    ringIntervalRef.current = setInterval(() => {
      playLoudChime()
    }, 6000)
    return () => {
      clearRingTimer()
    }
  }, [ringing, soundEnabled, playLoudChime, clearRingTimer])

  useEffect(() => {
    if (!allOrders.length) return
    const recentOrders = allOrders.slice(0, 30)

    for (const ord of recentOrders) {
      if (isPickupOrder(ord)) continue
      const k = orderKey(ord)
      if (!k) continue
      const sig = `${k}:${String(ord.status || '')}:${String(ord.courierName || '')}:${String(ord.courierPhone || '')}`
      if (syncedSignaturesRef.current.has(sig)) continue
      syncedSignaturesRef.current.add(sig)
      void upsertDeliveryOrder(ord, ord.status)
    }
  }, [allOrders])

  const handleClearTestOrders = async () => {
    setClearing(true)
    setErr('')
    try {
      clearLocalOrders()
      setStatusOverrides({})
      alertedNewOrderKeysRef.current.clear()
      syncedSignaturesRef.current.clear()
      silenceAudioNow()
      setRinging(false)
      setAlertOrderCode('')

      const remoteList = Array.isArray(data) ? data.map(normalizeOrder).filter(Boolean) : []
      let remoteFailed = false
      for (const ord of remoteList) {
        try {
          await deleteSharedOrderRecord(ord)
        } catch {
          remoteFailed = true
        }
      }

      setLocalVersion((v) => v + 1)
      if (typeof refetch === 'function') {
        await refetch()
      }

      if (remoteFailed) {
        setErr('تم مسح السجل المحلي؛ إذا ظهرت طلبات قديمة من السيرفر فاحذفها من لوحة قاعدة البيانات.')
      }
    } finally {
      setClearing(false)
      setConfirmClear(false)
    }
  }

  const orders = useMemo(() => {
    return filter === 'الكل' ? allOrders : allOrders.filter((o) => o.status === filter)
  }, [allOrders, filter])

  const counts = useMemo(() => {
    return allOrders.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1
      return acc
    }, {})
  }, [allOrders])

  const applyStatusUpdate = async (orderObj, status, extraFields = {}) => {
    const rowKey = orderKey(orderObj)
    const targetId = orderObj?.id ?? orderObj?.orderNo ?? orderObj?.orderNumber
    if (!targetId) return

    const patch = { status, ...extraFields }
    const updatedOrderObj = { ...orderObj, ...patch }
    setBusyId(rowKey)
    setErr('')

    if (!isNewOrderStatus(status)) {
      alertedNewOrderKeysRef.current.delete(rowKey)
      const stillHasNew = allOrders.some(
        (o) => orderKey(o) !== rowKey && isNewOrderStatus(o.status),
      )
      if (!stillHasNew) {
        silenceAudioNow()
        setRinging(false)
        setAlertOrderCode('')
      }
    }

    updateLocalOrderFields(orderObj, patch)
    setStatusOverrides((prev) => ({
      ...prev,
      ...(rowKey ? { [rowKey]: patch } : {}),
      ...(orderObj?.id != null ? { [String(orderObj.id)]: patch } : {}),
      ...(orderObj?.orderNo != null ? { [String(orderObj.orderNo)]: patch } : {}),
      ...(orderObj?.orderNumber != null ? { [String(orderObj.orderNumber)]: patch } : {}),
    }))
    setLocalVersion((v) => v + 1)

    const sig = `${rowKey}:${String(status || '')}:${String(updatedOrderObj.courierName || '')}:${String(updatedOrderObj.courierPhone || '')}`
    syncedSignaturesRef.current.add(sig)

    try {
      await db.updateShared('orders', String(targetId), patch)
      await upsertDeliveryOrder(updatedOrderObj, status)
      if (typeof refetch === 'function') {
        await refetch()
      }
    } catch (e) {
      setErr(
        e?.message
          ? `تم تحديث الحالة محليًا إلى (${status})، وتعذر تثبيتها على السيرفر: ${e.message}`
          : `تم تحديث الحالة محليًا إلى (${status})، وتعذر تثبيتها على السيرفر.`,
      )
    } finally {
      setBusyId('')
    }
  }

  const handleStatusButtonClick = (orderObj, step) => {
    const rowKey = orderKey(orderObj)
    if (isDriverStatus(step)) {
      const existingName =
        orderObj.courierName || orderObj.driverName || orderObj.courier?.name || ''
      const existingPhone =
        orderObj.courierPhone || orderObj.driverPhone || orderObj.courier?.phone || ''
      setCourierForm((prev) => ({
        ...prev,
        [rowKey]: {
          name: prev[rowKey]?.name ?? existingName,
          phone: prev[rowKey]?.phone ?? existingPhone,
          targetStatus: step.key,
        },
      }))
      setActiveCourierRow((prev) => ({ ...prev, [rowKey]: true }))
      return
    }
    void applyStatusUpdate(orderObj, step.key)
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="text-[13px] font-bold text-white/70">الطلبات المباشرة</div>

        <div className="flex items-center gap-2 flex-wrap">
          {!soundEnabled ? (
            <button
              type="button"
              onClick={enableSound}
              className="rounded-full border border-primary/50 bg-primary/15 px-2.5 py-1 text-[11px] font-bold text-primary inline-flex items-center gap-1"
            >
              <Volume2 size={12} /> تفعيل صوت التنبيه
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                silenceAudioNow()
                writeSavedSoundEnabled(false)
                setSoundEnabled(false)
                setRinging(false)
                setAlertOrderCode('')
              }}
              className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 inline-flex items-center gap-1"
            >
              <Volume2 size={12} /> التنبيه مفعّل
            </button>
          )}

          <button
            type="button"
            onClick={handleTestSound}
            className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-white/80 hover:border-primary/50 hover:text-primary inline-flex items-center gap-1"
          >
            <Volume2 size={12} /> اختبار الصوت
          </button>

          {ringing && (
            <button
              type="button"
              onClick={stopRinging}
              className="rounded-full border border-amber-400/50 bg-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 animate-pulse"
            >
              <VolumeX size={12} /> إيقاف الصوت
            </button>
          )}

          {allOrders.length > 0 && !confirmClear && (
            <button
              type="button"
              disabled={clearing}
              onClick={() => setConfirmClear(true)}
              className="rounded-full border border-rose-400/35 bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-500/20 inline-flex items-center gap-1"
            >
              <Trash2 size={12} /> مسح السجل
            </button>
          )}

          {confirmClear && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-rose-950/70 px-2.5 py-1 text-[11px]">
              <span className="text-rose-200 font-bold">تأكيد المسح؟</span>
              <button
                type="button"
                disabled={clearing}
                onClick={handleClearTestOrders}
                className="rounded-full bg-rose-500 px-2 py-0.5 font-bold text-white hover:bg-rose-600 disabled:opacity-50"
              >
                {clearing ? 'جاري المسح...' : 'نعم'}
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={() => setConfirmClear(false)}
                className="text-white/60 hover:text-white px-1"
              >
                إلغاء
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => typeof refetch === 'function' && refetch()}
            className="flex items-center gap-1.5 text-[11px] text-white/45 hover:text-primary"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
            تحديث لحظي
          </button>
        </div>
      </div>

      {soundErr && (
        <div className="mb-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">
          {soundErr}
        </div>
      )}

      {ringing && (
        <div className="mb-2 rounded-xl border border-primary/50 bg-primary/15 px-3 py-2 text-[12px] font-bold text-primary flex items-center justify-between gap-2">
          <span>
            طلب جديد وصل الآن{alertOrderCode ? ` (${alertOrderCode})` : ''} — بانتظار المراجعة!
          </span>
          <button
            type="button"
            onClick={stopRinging}
            className="rounded-lg bg-primary/20 px-2.5 py-1 text-[11px] text-white hover:bg-primary/30"
          >
            إيقاف الصوت
          </button>
        </div>
      )}

      {err && (
        <div className="mb-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-200">
          {err}
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2">
        {['الكل', ...availableStatuses.map((s) => s.key)].map((k) => {
          const active = filter === k
          return (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11.5px] font-bold whitespace-nowrap ${
                active ? 'border-primary bg-primary/15 text-primary' : 'border-white/12 text-white/45'
              }`}
            >
              {k}{k !== 'الكل' && counts[k] ? ` (${counts[k]})` : ''}
            </button>
          )
        })}
      </div>

      {!loading && !orders.length && (
        <div className="panel p-8 text-center mt-1">
          <Inbox className="mx-auto text-primary/60" size={30} />
          <p className="text-[12.5px] text-white/45 mt-2">لا توجد طلبات في هذه الحالة الآن.</p>
        </div>
      )}

      <div className="space-y-2 mt-1">
        {orders.map((o) => {
          const rowKey = orderKey(o)
          const meta = statusMeta(o.status)
          const isOpen = !!expanded[rowKey]
          const orderStatusButtons = isPickupOrder(o)
            ? availableStatuses.filter((s) => !isDriverStatus(s))
            : availableStatuses
          const savedCourierName = o.courierName || o.driverName || o.courier?.name || ''
          const savedCourierPhone = o.courierPhone || o.driverPhone || o.courier?.phone || ''

          return (
            <div key={rowKey} className="panel overflow-hidden">
              <button
                onClick={() => setExpanded((p) => ({ ...p, [rowKey]: !p[rowKey] }))}
                className="w-full p-3 flex items-center gap-2.5 text-right"
              >
                <span className="h-10 w-10 shrink-0 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary font-display text-[14px]">
                  {o.orderNo || o.orderNumber || o.id}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-[1px] text-[10px] font-bold ${meta.chip}`}>
                      <span className={`h-1 w-1 rounded-full ${meta.dot}`} /> {meta.label || o.status}
                    </span>
                    <span className="text-[11px] text-white/60 font-bold truncate">{o.customer?.name || o.customerName}</span>
                    <span className="text-[10px] text-white/30">{formatDate(o.createdAt)}</span>
                  </div>
                  <div className="text-[11px] text-white/40 mt-0.5 truncate">
                    {ORDER_TYPE_LABEL[o.orderType]} • {(o.items || []).length} صنف • {PAYMENT_LABEL[o.payment]}
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div className="text-[13px] font-extrabold text-primary">{money(o.total ?? o.totalAmount)}</div>
                  <ChevronDown size={15} className={`text-white/30 mr-auto transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {isOpen && (
                <div className="px-3 pb-3 border-t border-white/8 pt-2.5 space-y-2.5">
                  <div className="space-y-1.5">
                    {(o.items || []).map((it, i) => {
                      const { sizeStr, riceStr, extrasStr, notesStr } =
                        getStructuredItemBreakdown(it)
                      const optionLabelHasSize =
                        sizeStr && String(it.optionLabel || '').includes(sizeStr)
                      const optionLabelHasRice =
                        riceStr && String(it.optionLabel || '').includes(riceStr)
                      const optionLabelHasExtras =
                        extrasStr && String(it.optionLabel || '').includes(extrasStr)

                      return (
                        <div key={i} className="flex justify-between gap-2 text-[12px]">
                          <div className="min-w-0 space-y-0.5">
                            <div>
                              <span className="font-bold">{it.name}</span>
                              {it.optionLabel && (
                                <span className="text-amber-300/90 font-semibold">
                                  {' '}
                                  — {it.optionLabel}
                                </span>
                              )}
                              <span className="text-white/45"> × {it.qty}</span>
                            </div>

                            {sizeStr && !optionLabelHasSize && (
                              <div className="text-[11px] text-amber-300/85">
                                الحجم: {sizeStr}
                              </div>
                            )}

                            {riceStr && !optionLabelHasRice && (
                              <div className="text-[11px] text-sky-300/90 font-semibold">
                                الرز: {riceStr}
                              </div>
                            )}

                            {extrasStr && !optionLabelHasExtras && (
                              <div className="text-[11px] text-emerald-300/90">
                                إضافات: {extrasStr}
                              </div>
                            )}

                            {notesStr && (
                              <div className="text-[10.5px] text-white/45">
                                ملاحظة: {notesStr}
                              </div>
                            )}
                          </div>
                          <span className="text-primary shrink-0">
                            {it.price > 0 ? money(it.price * it.qty) : '—'}
                          </span>
                        </div>
                      )
                    })}
                  </div>

                  <div className="text-[11.5px] text-white/45 space-y-0.5 border-t border-white/8 pt-2">
                    <div>الاسم: <span className="text-white/75">{o.customer?.name || o.customerName}</span></div>
                    <div dir="ltr" className="text-right">الجوال: <span className="text-white/75">{o.customer?.phone || o.customerPhone}</span></div>
                    {o.address && <div>العنوان: <span className="text-white/75">{o.address.district} — {o.address.street}</span></div>}
                    {o.notes && <div>ملاحظات: <span className="text-white/75">{o.notes}</span></div>}
                    {o.discount > 0 && <div>خصم: <span className="text-emerald-300">-{money(o.discount)}</span> {o.couponCode}</div>}
                    <div>التوصيل: <span className="text-white/75">{money(o.deliveryFee || 0)}</span></div>
                    {(savedCourierName || savedCourierPhone) && (
                      <div>
                        المندوب:{' '}
                        <span className="text-primary font-bold">
                          {[savedCourierName, savedCourierPhone].filter(Boolean).join(' — ')}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex gap-1.5 flex-wrap">
                    <a href={`tel:${o.customer?.phone || o.customerPhone}`} className="btn-ghost flex-1 py-2 text-[12px] font-bold flex items-center justify-center gap-1.5 min-w-[90px]">
                      <Phone size={13} /> اتصال
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        share.whatsapp(
                          toIntl(o.customer?.phone || o.customerPhone),
                          buildCustomerStatusMessage(o, settings),
                        )
                      }
                      className="btn-ghost flex-1 py-2 text-[12px] font-bold flex items-center justify-center gap-1.5 min-w-[90px]"
                    >
                      <MessageCircle size={13} /> واتساب العميل
                    </button>
                    {o.location?.link && (
                      <a href={o.location.link} target="_blank" rel="noreferrer" className="btn-ghost flex-1 py-2 text-[12px] font-bold flex items-center justify-center gap-1.5 min-w-[90px]">
                        <MapPin size={13} /> الموقع
                      </a>
                    )}
                  </div>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSendToCashier(o)}
                      className="btn-gold flex-1 py-2 text-[12px] font-bold flex items-center justify-center gap-1.5"
                    >
                      <Send size={13} /> واتساب الكاشير
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopySummary(o, rowKey)}
                      className="btn-ghost flex-1 py-2 text-[12px] font-bold flex items-center justify-center gap-1.5"
                    >
                      {copiedKey === rowKey ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}
                      {copiedKey === rowKey ? 'تم النسخ' : 'نسخ الملخص'}
                    </button>
                  </div>

                  {o.location?.lat && (
                    <div className="rounded-xl overflow-hidden border border-primary/25">
                      <MapView
                        center={[o.location.lat, o.location.lng]}
                        zoom={15}
                        markers={[{ lat: o.location.lat, lng: o.location.lng, label: 'العميل', popup: o.address?.district || '' }]}
                        className="h-40 w-full"
                      />
                    </div>
                  )}

                  <div>
                    <div className="text-[11px] font-bold text-white/45 mb-1.5">تحديث الحالة</div>
                    <div className="flex flex-wrap gap-1.5">
                      {orderStatusButtons.map((s) => (
                        <button
                          key={s.key}
                          disabled={(o.status === s.key && !isDriverStatus(s)) || busyId === rowKey}
                          onClick={() => handleStatusButtonClick(o, s)}
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-40 ${
                            o.status === s.key ? 'border-primary bg-primary/15 text-primary' : 'border-white/12 text-white/60'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                      {busyId === rowKey && <Loader2 size={14} className="animate-spin text-primary self-center" />}
                    </div>

                    {activeCourierRow[rowKey] && (
                      <div className="mt-2.5 rounded-xl border border-primary/30 bg-primary/[0.06] p-2.5 space-y-2">
                        <div className="text-[11px] font-bold text-primary">بيانات المندوب</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            type="text"
                            value={courierForm[rowKey]?.name || ''}
                            onChange={(e) =>
                              setCourierForm((prev) => ({
                                ...prev,
                                [rowKey]: { ...prev[rowKey], name: e.target.value },
                              }))
                            }
                            placeholder="اسم المندوب"
                            className="w-full rounded-lg border border-white/15 bg-black/25 px-2.5 py-1.5 text-[12px] text-white"
                          />
                          <input
                            type="tel"
                            dir="ltr"
                            value={courierForm[rowKey]?.phone || ''}
                            onChange={(e) =>
                              setCourierForm((prev) => ({
                                ...prev,
                                [rowKey]: { ...prev[rowKey], phone: e.target.value },
                              }))
                            }
                            placeholder="رقم جوال المندوب (05xxxxxxxx)"
                            className="w-full rounded-lg border border-white/15 bg-black/25 px-2.5 py-1.5 text-[12px] text-white text-right"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === rowKey}
                            onClick={() => {
                              const form = courierForm[rowKey] || {}
                              const cName = String(form.name || '').trim()
                              const cPhone = String(form.phone || '').trim()
                              void applyStatusUpdate(o, form.targetStatus || 'مع المندوب', {
                                courierName: cName,
                                courierPhone: cPhone,
                                driverName: cName,
                                driverPhone: cPhone,
                              })
                              setActiveCourierRow((prev) => ({ ...prev, [rowKey]: false }))
                            }}
                            className="btn-gold px-3 py-1.5 text-[11.5px] font-bold"
                          >
                            حفظ وإرسال للمندوب
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveCourierRow((prev) => ({ ...prev, [rowKey]: false }))}
                            className="text-[11px] text-white/50 hover:text-white px-2 py-1"
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
