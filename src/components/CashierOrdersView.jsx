// CashierOrdersView.jsx
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Bell,
  BellOff,
  CheckCircle2,
  ChefHat,
  Bike,
  Store,
  MapPin,
  Phone,
  Volume2,
  RefreshCw,
  Clock,
  ExternalLink,
  Eye,
  X,
  Send,
  FileText,
  PackageCheck,
  XCircle,
  Loader2,
} from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { db } from '../lib/db'
import { money } from '../constants'

const ACCEPTED_STORAGE_KEY = 'fakhama_cashier_accepted_v1'
const READY_STORAGE_KEY = 'fakhama_cashier_ready_v1'
const DEFAULT_DISPATCH_WHATSAPP = '966558507929'
const AUTO_POLL_MS = 4000

const CASHIER_STAGES = [
  { key: 'مقبول', label: 'قبول الطلب' },
  { key: 'قيد التحضير', label: 'قيد التحضير' },
  { key: 'مع المندوب', label: 'مع المندوب', needsCourier: true },
  { key: 'مكتمل', label: 'تم التسليم / مكتمل' },
  { key: 'ملغي', label: 'ملغي' },
]

function readIdSet(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(parsed) ? parsed.map(String) : [])
  } catch {
    return new Set()
  }
}

function writeIdSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(set)))
  } catch {
    // ignore storage quota errors
  }
}

function extractAddressText(val) {
  if (!val) return ''
  if (typeof val === 'string' || typeof val === 'number') {
    const s = String(val).trim()
    return s === '[object Object]' ? '' : s
  }
  if (typeof val === 'object') {
    const candidate =
      val.text ??
      val.address ??
      val.fullAddress ??
      val.description ??
      val.label ??
      val.street ??
      val.district ??
      val.city ??
      ''
    if (typeof candidate === 'string' || typeof candidate === 'number') {
      const s = String(candidate).trim()
      if (s && s !== '[object Object]') return s
    }
    if (val.lat != null && val.lng != null) {
      return `إحداثيات: ${val.lat}, ${val.lng}`
    }
  }
  return ''
}

function extractUrl(val) {
  if (!val) return ''
  if (typeof val === 'string') return val.trim()
  if (typeof val === 'object') {
    const u = val.url ?? val.href ?? val.link ?? val.locationUrl ?? val.mapUrl ?? ''
    if (typeof u === 'string' && u.trim()) return u.trim()
    if (val.lat != null && val.lng != null) {
      return `https://maps.google.com/?q=${val.lat},${val.lng}`
    }
  }
  return ''
}

function cleanPhoneForWa(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '')
  if (!digits) return ''
  if (digits.startsWith('966')) return digits
  if (digits.startsWith('05') && digits.length === 10) return `966${digits.slice(1)}`
  if (digits.startsWith('5') && digits.length === 9) return `966${digits}`
  return digits
}

function formatListItems(arr) {
  if (!Array.isArray(arr) || !arr.length) return ''
  return arr
    .map((x) => {
      if (!x) return ''
      if (typeof x === 'string') return x.trim()
      const lbl = String(x.label || x.name || x.title || '').trim()
      if (!lbl) return ''
      const q = Number(x.qty) || 1
      return q > 1 ? `${lbl} ×${q}` : lbl
    })
    .filter(Boolean)
    .join(' + ')
}

function buildItemDetailsLine(it) {
  const parts = []
  if (it?.optionLabel) parts.push(String(it.optionLabel).trim())
  const ricePart =
    typeof it?.rice === 'string' && it.rice.trim()
      ? it.rice.trim()
      : formatListItems(it?.riceOptions)
  if (ricePart && !parts.some((p) => p.includes(ricePart))) {
    parts.push(`الرز: ${ricePart}`)
  }
  const extrasPart = formatListItems(it?.extras)
  if (extrasPart && !parts.some((p) => p.includes(extrasPart))) {
    parts.push(`إضافات: ${extrasPart}`)
  }
  const notePart = extractAddressText(it?.notes ?? it?.note ?? it?.sizeLabel ?? '')
  if (notePart && !parts.some((p) => p.includes(notePart))) {
    parts.push(notePart)
  }
  return parts.join(' | ')
}

function normalizeStatusValue(rawStatus) {
  const s = String(rawStatus || '').trim()
  const lower = s.toLowerCase()
  if (!s || s === 'جديد' || lower === 'new' || lower === 'pending') return 'جديد'
  if (s.includes('مقبول') || s.includes('قبول') || lower === 'accepted') return 'مقبول'
  if (s.includes('تحضير') || s.includes('تجهيز') || lower === 'preparing') return 'قيد التحضير'
  if (
    s.includes('مندوب') ||
    s.includes('توصيل') ||
    s.includes('طريق') ||
    lower === 'picked' ||
    lower === 'on_the_way' ||
    lower === 'driver'
  ) {
    return 'مع المندوب'
  }
  if (
    s.includes('مكتمل') ||
    s.includes('تسليم') ||
    s.includes('جاهز') ||
    lower === 'delivered' ||
    lower === 'completed' ||
    lower === 'ready'
  ) {
    return 'مكتمل'
  }
  if (
    s.includes('ملغي') ||
    s.includes('إلغاء') ||
    s.includes('الغاء') ||
    lower === 'cancelled' ||
    lower === 'canceled'
  ) {
    return 'ملغي'
  }
  return s
}

function normalizeOrder(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null
  const inner = raw.data && typeof raw.data === 'object' ? raw.data : {}
  const merged = { ...inner, ...raw }
  const id = String(merged.id ?? merged.orderId ?? merged.order_id ?? `ord_${idx}`)
  const orderNo = merged.orderNo ?? merged.orderNumber ?? merged.order_number ?? merged.code ?? ''
  const orderNumber = String(orderNo || id.slice(-5)).trim()

  const rawItems = Array.isArray(merged.items)
    ? merged.items
    : Array.isArray(merged.cart)
      ? merged.cart
      : []

  const items = rawItems.map((it, i) => ({
    id: it?.id ?? `${id}_i_${i}`,
    name: String(it?.name ?? it?.title ?? 'صنف').trim(),
    qty: Math.max(1, Number(it?.qty ?? it?.quantity ?? 1) || 1),
    price: Number(it?.price ?? it?.unitPrice ?? 0) || 0,
    note: buildItemDetailsLine(it),
  }))

  const subtotal =
    Number(merged.subtotal ?? merged.itemsTotal ?? 0) ||
    items.reduce((sum, x) => sum + x.price * x.qty, 0)
  const deliveryFee = Number(merged.deliveryFee ?? merged.delivery_fee ?? 0) || 0
  const total = Number(merged.total ?? merged.grandTotal ?? subtotal + deliveryFee) || subtotal

  const customerName =
    extractAddressText(
      merged.customer?.name ?? merged.customerName ?? merged.customer_name ?? merged.name
    ) || 'عميل'
  const customerPhone = extractAddressText(
    merged.customer?.phone ?? merged.customerPhone ?? merged.customer_phone ?? merged.phone
  )
  const addressText =
    [
      extractAddressText(merged.address?.district ?? merged.district),
      extractAddressText(merged.address?.street ?? merged.street),
    ]
      .filter(Boolean)
      .join(' — ') ||
    extractAddressText(
      merged.address ?? merged.addressText ?? merged.deliveryAddress
    )
  const locationUrl = extractUrl(
    merged.locationUrl ??
      merged.location_url ??
      merged.mapUrl ??
      merged.mapsUrl ??
      merged.location
  )
  const notes = extractAddressText(merged.notes ?? merged.note ?? merged.customerNote)

  const rawType = String(merged.orderType ?? merged.order_type ?? merged.deliveryType ?? '').toLowerCase()
  const isPickup =
    rawType.includes('pickup') ||
    rawType.includes('استلام') ||
    rawType.includes('branch') ||
    merged.isPickup === true

  const createdAt = merged.createdAt ?? merged.created_at ?? merged.timestamp ?? ''
  const normalizedStatus = normalizeStatusValue(merged.status ?? merged.orderStatus ?? 'جديد')
  const courierName = extractAddressText(
    merged.courierName ?? merged.driverName ?? merged.courier?.name ?? ''
  )
  const courierPhone = extractAddressText(
    merged.courierPhone ?? merged.driverPhone ?? merged.courier?.phone ?? ''
  )

  return {
    id,
    orderNo,
    orderNumber,
    items,
    subtotal,
    deliveryFee,
    total,
    customerName,
    customerPhone,
    addressText,
    locationUrl,
    notes,
    isPickup,
    createdAt,
    status: normalizedStatus,
    rawStatus: normalizedStatus.toLowerCase(),
    courierName,
    courierPhone,
  }
}

function formatTimeShort(val) {
  if (!val) return ''
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return String(val)
  return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
}

function buildDispatchMessage(order) {
  const lines = [
    `*طلب جديد للتوصيل #${order.orderNumber}*`,
    `الحالة: ${order.status}`,
    `العميل: ${order.customerName}`,
    order.customerPhone ? `الجوال: ${order.customerPhone}` : null,
    `النوع: ${order.isPickup ? 'استلام من الفرع' : 'توصيل'}`,
    !order.isPickup && order.addressText ? `العنوان: ${order.addressText}` : null,
    !order.isPickup && order.locationUrl ? `اللوكيشن: ${order.locationUrl}` : null,
    order.courierName ? `المندوب: ${order.courierName}` : null,
    '',
    '*الأصناف:*',
    ...order.items.map(
      (it) => `- ${it.qty}× ${it.name}${it.note ? ` (${it.note})` : ''} — ${money(it.price * it.qty)}`
    ),
    '',
    `الإجمالي: ${money(order.total)}`,
    order.notes ? `ملاحظات: ${order.notes}` : null,
  ].filter(Boolean)

  return lines.join('\n')
}

export default function CashierOrdersView() {
  const { data, loading, refetch } = useLiveShared('orders')

  const [soundEnabled, setSoundEnabled] = useState(false)
  const [ringing, setRinging] = useState(false)
  const [acceptedIds, setAcceptedIds] = useState(() => readIdSet(ACCEPTED_STORAGE_KEY))
  const [readyIds, setReadyIds] = useState(() => readIdSet(READY_STORAGE_KEY))
  const [statusOverrides, setStatusOverrides] = useState({})
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date())
  const [updatingId, setUpdatingId] = useState('')
  const [syncError, setSyncError] = useState('')
  const [courierInput, setCourierInput] = useState({ orderId: '', name: '', phone: '' })

  const audioCtxRef = useRef(null)
  const refetchRef = useRef(refetch)
  refetchRef.current = refetch

  const triggerSync = useCallback(() => {
    try {
      const res = refetchRef.current?.()
      if (res && typeof res.finally === 'function') {
        res.finally(() => setLastSyncedAt(new Date()))
      } else {
        setLastSyncedAt(new Date())
      }
    } catch {
      setLastSyncedAt(new Date())
    }
  }, [])

  useEffect(() => {
    triggerSync()

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        triggerSync()
      }
    }, AUTO_POLL_MS)

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        triggerSync()
      }
    }

    document.addEventListener('visibilitychange', onVisibilityOrFocus)
    window.addEventListener('focus', onVisibilityOrFocus)
    window.addEventListener('online', onVisibilityOrFocus)

    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', onVisibilityOrFocus)
      window.removeEventListener('focus', onVisibilityOrFocus)
      window.removeEventListener('online', onVisibilityOrFocus)
    }
  }, [triggerSync])

  useEffect(() => {
    if (data !== undefined) {
      setLastSyncedAt(new Date())
    }
  }, [data])

  const playAlertTone = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx()
      }
      const ctx = audioCtxRef.current
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {})
      }

      const now = ctx.currentTime
      const notes = [880, 1174.66, 880]
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(freq, now + idx * 0.16)
        gain.gain.setValueAtTime(0.001, now + idx * 0.16)
        gain.gain.exponentialRampToValueAtTime(0.25, now + idx * 0.16 + 0.03)
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.14)
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.start(now + idx * 0.16)
        osc.stop(now + idx * 0.16 + 0.15)
      })
    } catch {
      // تجاهل أخطاء الصوت في المتصفحات المقيدة
    }
  }, [])

  const enableSound = useCallback(() => {
    setSoundEnabled(true)
    playAlertTone()
  }, [playAlertTone])

  const orders = useMemo(() => {
    const list = Array.isArray(data) ? data : []
    const parsed = list
      .map(normalizeOrder)
      .filter(Boolean)
      .map((o) => {
        const ov = statusOverrides[o.id]
        if (!ov) return o
        const nextStatus = normalizeStatusValue(ov.status || o.status)
        return {
          ...o,
          ...ov,
          status: nextStatus,
          rawStatus: nextStatus.toLowerCase(),
        }
      })
    return parsed.sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime() || 0
      const tb = new Date(b.createdAt || 0).getTime() || 0
      return tb - ta
    })
  }, [data, statusOverrides])

  const pendingOrders = useMemo(() => {
    return orders.filter((o) => {
      if (acceptedIds.has(o.id) || readyIds.has(o.id)) return false
      if (o.status !== 'جديد') return false
      return true
    })
  }, [orders, acceptedIds, readyIds])

  const activeOrders = useMemo(() => {
    return orders.filter((o) => !pendingOrders.some((p) => p.id === o.id))
  }, [orders, pendingOrders])

  const selectedOrder = useMemo(() => {
    if (!selectedOrderId) return null
    return orders.find((o) => o.id === selectedOrderId) || null
  }, [orders, selectedOrderId])

  useEffect(() => {
    const hasPending = pendingOrders.length > 0
    setRinging(hasPending)
    if (!hasPending || !soundEnabled) return

    playAlertTone()
    const interval = window.setInterval(() => {
      playAlertTone()
    }, 3500)

    return () => window.clearInterval(interval)
  }, [pendingOrders.length, soundEnabled, playAlertTone])

  // تحديث الحالة في قاعدة البيانات المشتركة فوراً لتسمع في لوحة الإدارة لحظياً
  const updateOrderStage = async (order, nextStatus, extraPatch = {}) => {
    if (!order?.id) return
    const targetKey = order.orderNo || order.id
    const normalized = normalizeStatusValue(nextStatus)
    const patch = {
      status: normalized,
      ...extraPatch,
    }

    setUpdatingId(order.id)
    setSyncError('')

    const nextAccepted = new Set(acceptedIds)
    nextAccepted.add(String(order.id))
    setAcceptedIds(nextAccepted)
    writeIdSet(ACCEPTED_STORAGE_KEY, nextAccepted)

    if (normalized === 'مكتمل') {
      const nextReady = new Set(readyIds)
      nextReady.add(String(order.id))
      setReadyIds(nextReady)
      writeIdSet(READY_STORAGE_KEY, nextReady)
    }

    setStatusOverrides((prev) => ({
      ...prev,
      [order.id]: {
        ...(prev[order.id] || {}),
        ...patch,
      },
    }))

    try {
      const updateFn = db?.updateShared || db?.update
      if (typeof updateFn === 'function') {
        await updateFn.call(db, 'orders', String(targetKey), patch)
      }
      triggerSync()
    } catch (e) {
      setSyncError(
        e?.message
          ? `تم التحديث هنا، لكن تعذر إرساله للسيرفر: ${e.message}`
          : 'تم التحديث هنا، لكن تعذر إرساله للسيرفر.'
      )
    } finally {
      setUpdatingId('')
    }
  }

  const acceptOrder = (order) => {
    void updateOrderStage(order, 'مقبول')
  }

  const openWhatsAppDispatch = (order) => {
    const phone = cleanPhoneForWa(DEFAULT_DISPATCH_WHATSAPP)
    const encoded = encodeURIComponent(buildDispatchMessage(order))
    window.open(`https://wa.me/${phone}?text=${encoded}`, '_blank', 'noopener,noreferrer')
  }

  const getOrderStage = (order) => {
    if (!order) return 'جديد'
    if (pendingOrders.some((p) => p.id === order.id)) return 'جديد'
    if (readyIds.has(order.id) && order.status === 'جديد') return 'مكتمل'
    return order.status || 'مقبول'
  }

  const renderStageControls = (order, compact = false) => {
    const currentStage = getOrderStage(order)
    const isBusy = updatingId === order.id
    const showCourierBox = courierInput.orderId === order.id

    return (
      <div className="space-y-2 pt-1.5 border-t border-white/10">
        <div className="flex flex-wrap gap-1.5">
          {CASHIER_STAGES.map((st) => {
            if (order.isPickup && st.needsCourier) return null
            const isCurrent = currentStage === st.key
            return (
              <button
                key={st.key}
                type="button"
                disabled={isBusy || isCurrent}
                onClick={() => {
                  if (st.needsCourier) {
                    setCourierInput({
                      orderId: order.id,
                      name: order.courierName || '',
                      phone: order.courierPhone || '',
                    })
                    return
                  }
                  void updateOrderStage(order, st.key)
                }}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-extrabold transition cursor-pointer disabled:opacity-45 ${
                  isCurrent
                    ? 'border-amber-300 bg-amber-400/20 text-amber-200'
                    : st.key === 'ملغي'
                      ? 'border-rose-400/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                      : st.key === 'مكتمل'
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        : 'border-white/15 bg-white/[0.05] text-white/85 hover:border-primary/50 hover:text-primary'
                }`}
              >
                {st.label}
              </button>
            )
          })}
          {isBusy && <Loader2 size={14} className="animate-spin text-amber-300 self-center" />}
        </div>

        {showCourierBox && (
          <div className="rounded-xl border border-primary/35 bg-primary/[0.07] p-2.5 space-y-2">
            <div className="text-[11px] font-bold text-primary">إسناد الطلب للمندوب</div>
            <div className={`grid ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-2`}>
              <input
                type="text"
                value={courierInput.name}
                onChange={(e) =>
                  setCourierInput((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="اسم المندوب"
                className="w-full rounded-lg border border-white/15 bg-black/30 px-2.5 py-1.5 text-[12px] text-white"
              />
              <input
                type="tel"
                dir="ltr"
                value={courierInput.phone}
                onChange={(e) =>
                  setCourierInput((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="جوال المندوب (05xxxxxxxx)"
                className="w-full rounded-lg border border-white/15 bg-black/30 px-2.5 py-1.5 text-[12px] text-white text-right"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  const cName = courierInput.name.trim()
                  const cPhone = courierInput.phone.trim()
                  void updateOrderStage(order, 'مع المندوب', {
                    courierName: cName,
                    courierPhone: cPhone,
                    driverName: cName,
                    driverPhone: cPhone,
                  })
                  setCourierInput({ orderId: '', name: '', phone: '' })
                }}
                className="btn-gold px-3 py-1.5 text-[11.5px] font-black cursor-pointer"
              >
                تأكيد إرسال للمندوب
              </button>
              <button
                type="button"
                onClick={() => setCourierInput({ orderId: '', name: '', phone: '' })}
                className="text-[11px] text-white/55 hover:text-white px-2 py-1 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-[#070709] text-white p-3 sm:p-5 md:p-6 space-y-5">
      {/* شريط التحكم العلوي للتابليت/الكاشير */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/35 bg-[#101015] p-3.5 sm:p-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`h-11 w-11 rounded-2xl grid place-items-center border shrink-0 ${
              ringing
                ? 'border-amber-300 bg-amber-400/20 text-amber-300 animate-pulse'
                : 'border-primary/35 bg-primary/10 text-primary'
            }`}
          >
            {ringing ? <Bell size={22} /> : <Volume2 size={22} />}
          </div>
          <div className="min-w-0">
            <h1 className="font-display gold-text text-lg sm:text-2xl leading-tight truncate">
              شاشة استقبال الطلبات — الكاشير
            </h1>
            <p className="text-[11.5px] sm:text-[12.5px] text-white/60 flex items-center gap-2 flex-wrap">
              <span>
                {pendingOrders.length > 0
                  ? `يوجد ${pendingOrders.length} طلب جديد بانتظار القبول`
                  : 'لا توجد طلبات جديدة معلقة حاليًا'}
              </span>
              <span className="text-emerald-400/80">
                • مزامنة لحظية مع الإدارة ({formatTimeShort(lastSyncedAt)})
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={soundEnabled ? () => setSoundEnabled(false) : enableSound}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[12.5px] sm:text-[13px] font-black transition cursor-pointer ${
              soundEnabled
                ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : 'border border-amber-300/60 bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] text-[#17130a]'
            }`}
          >
            {soundEnabled ? <Bell size={16} /> : <BellOff size={16} />}
            <span>{soundEnabled ? 'صوت التنبيه مفعّل' : 'تفعيل صوت التنبيه'}</span>
          </button>

          <button
            type="button"
            onClick={triggerSync}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-[12.5px] font-bold text-white/85 hover:border-primary/45 hover:text-primary cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {syncError && (
        <div className="rounded-2xl border border-amber-400/45 bg-amber-400/10 px-4 py-3 text-[12.5px] font-bold text-amber-200">
          {syncError}
        </div>
      )}

      {!soundEnabled && (
        <div className="rounded-2xl border border-amber-400/45 bg-amber-400/10 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12.5px] sm:text-[13.5px] font-bold text-amber-200">
            اضغط «تفعيل صوت التنبيه» مرة واحدة عشان يرن التابليت تلقائياً مع كل طلب جديد.
          </span>
          <button
            type="button"
            onClick={enableSound}
            className="rounded-lg bg-amber-300 text-[#17130a] px-3 py-1.5 text-[12px] font-black cursor-pointer"
          >
            تفعيل الآن
          </button>
        </div>
      )}

      {/* القسم الأول: طلبات جديدة بانتظار القبول */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-black text-amber-300 flex items-center gap-2">
            <Bell size={18} />
            <span>طلبات جديدة بانتظار القبول ({pendingOrders.length})</span>
          </h2>
        </div>

        {!pendingOrders.length ? (
          <div className="rounded-2xl border border-white/10 bg-[#0d0d12] p-6 text-center text-white/45 text-[13px]">
            أي طلب جديد هيظهر هنا فوراً مع رنة تنبيه لحد ما تقبله.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {pendingOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border-2 border-amber-400/70 bg-[#14110a] p-4 space-y-3 shadow-[0_14px_35px_-16px_rgba(245,158,11,0.45)]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                  <div>
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className="text-base sm:text-lg font-black text-amber-300 hover:underline text-right cursor-pointer"
                    >
                      طلب #{order.orderNumber}
                    </button>
                    <div className="text-[11.5px] text-white/60 flex items-center gap-1.5 mt-0.5">
                      {order.isPickup ? (
                        <span className="inline-flex items-center gap-1 text-sky-300 font-bold">
                          <Store size={13} /> استلام من الفرع
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                          <Bike size={13} /> توصيل
                        </span>
                      )}
                      {order.createdAt && (
                        <span className="inline-flex items-center gap-1 text-white/45">
                          • <Clock size={12} /> {formatTimeShort(order.createdAt)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-left">
                    <div className="text-base sm:text-lg font-black text-white tabular-nums">
                      {money(order.total)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:underline mt-0.5 cursor-pointer"
                    >
                      <Eye size={12} /> فتح الطلب
                    </button>
                  </div>
                </div>

                <div className="space-y-1 text-[12.5px]">
                  <div className="font-bold text-white">{order.customerName}</div>
                  {order.customerPhone && (
                    <a
                      href={`tel:${order.customerPhone}`}
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 text-amber-300 hover:underline font-bold"
                    >
                      <Phone size={13} /> {order.customerPhone}
                    </a>
                  )}
                  {!order.isPickup && order.addressText && (
                    <div className="text-white/70 flex items-start gap-1.5">
                      <MapPin size={14} className="text-primary shrink-0 mt-0.5" />
                      <span>{order.addressText}</span>
                    </div>
                  )}
                  {!order.isPickup && order.locationUrl && (
                    <a
                      href={order.locationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] font-bold text-sky-300 hover:underline"
                    >
                      <ExternalLink size={13} /> فتح موقع العميل على الخريطة
                    </a>
                  )}
                </div>

                <div className="rounded-xl border border-white/10 bg-black/40 p-2.5 space-y-1.5">
                  {order.items.map((it) => (
                    <div key={it.id} className="flex items-start justify-between gap-2 text-[12.5px]">
                      <div className="min-w-0">
                        <span className="font-black text-amber-300 ml-1.5">{it.qty}×</span>
                        <span className="font-bold text-white">{it.name}</span>
                        {it.note && (
                          <div className="text-[11px] text-amber-200/80 pr-5">{it.note}</div>
                        )}
                      </div>
                      <span className="text-white/75 tabular-nums shrink-0">
                        {money(it.price * it.qty)}
                      </span>
                    </div>
                  ))}
                </div>

                {order.notes && (
                  <div className="rounded-xl border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-[12px] text-amber-200 font-bold">
                    ملاحظات الطلب: {order.notes}
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={updatingId === order.id}
                    onClick={() => acceptOrder(order)}
                    className="btn-gold flex-1 py-3 text-[13.5px] font-black flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 size={18} />
                    <span>قبول الطلب وإيقاف التنبيه</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(order.id)}
                    className="rounded-xl border border-white/15 bg-white/[0.06] px-3.5 py-3 text-[12.5px] font-extrabold text-white hover:border-amber-300/50 cursor-pointer"
                  >
                    تفاصيل
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* القسم الثاني: الطلبات المقبولة ومراحل التنفيذ الكاملة */}
      <section className="space-y-3 pt-2">
        <h2 className="text-base sm:text-lg font-black text-white/80 flex items-center gap-2">
          <ChefHat size={18} className="text-primary" />
          <span>الطلبات المقبولة ومراحل التنفيذ ({activeOrders.length})</span>
        </h2>

        {!activeOrders.length ? (
          <div className="rounded-2xl border border-white/10 bg-[#0d0d12] p-5 text-center text-white/35 text-[12.5px]">
            لا توجد طلبات مقبولة حاليًا.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {activeOrders.map((order) => {
              const stage = getOrderStage(order)
              const isDone = stage === 'مكتمل'
              const isCancelled = stage === 'ملغي'

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-white/12 bg-[#101015] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className="font-black text-white text-[14px] hover:text-amber-300 hover:underline text-right cursor-pointer"
                    >
                      طلب #{order.orderNumber} — {order.customerName}
                    </button>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold shrink-0 ${
                        isDone
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : isCancelled
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                      }`}
                    >
                      {stage}
                    </span>
                  </div>

                  <div className="text-[12px] text-white/75 space-y-1">
                    {order.items.map((it) => (
                      <div key={it.id}>
                        <span className="font-bold text-amber-300">{it.qty}×</span> {it.name}
                        {it.note ? ` (${it.note})` : ''}
                      </div>
                    ))}
                  </div>

                  {(order.courierName || order.courierPhone) && (
                    <div className="text-[11.5px] text-sky-300 font-bold">
                      المندوب: {[order.courierName, order.courierPhone].filter(Boolean).join(' — ')}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10">
                    <span className="text-[13px] font-black text-white tabular-nums">
                      {money(order.total)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className="rounded-xl border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-[11.5px] font-bold text-white/85 hover:border-amber-300/40 cursor-pointer"
                    >
                      فتح الطلب
                    </button>
                  </div>

                  {renderStageControls(order, true)}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* نافذة فتح تفاصيل الطلب الكاملة */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          onClick={() => setSelectedOrderId(null)}
        >
          <div
            className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-primary/40 bg-[#111116] p-4 sm:p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-black text-amber-300">
                    تفاصيل الطلب #{selectedOrder.orderNumber}
                  </h3>
                  <span className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-400/40">
                    {getOrderStage(selectedOrder)}
                  </span>
                </div>
                <div className="text-[12px] text-white/55 mt-1 flex items-center gap-2 flex-wrap">
                  <span>{selectedOrder.isPickup ? 'استلام من الفرع' : 'توصيل'}</span>
                  {selectedOrder.createdAt && (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} /> {formatTimeShort(selectedOrder.createdAt)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="rounded-xl border border-white/15 bg-white/[0.05] p-2 text-white/75 hover:text-white cursor-pointer"
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 space-y-2 text-[13px]">
              <div className="font-black text-white">بيانات العميل</div>
              <div className="text-white/90 font-bold">{selectedOrder.customerName}</div>

              {selectedOrder.customerPhone && (
                <div className="flex items-center gap-2">
                  <a
                    href={`tel:${selectedOrder.customerPhone}`}
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 text-amber-300 hover:underline font-bold"
                  >
                    <Phone size={14} /> {selectedOrder.customerPhone}
                  </a>
                </div>
              )}

              {!selectedOrder.isPickup && selectedOrder.addressText && (
                <div className="text-white/75 flex items-start gap-1.5">
                  <MapPin size={15} className="text-primary shrink-0 mt-0.5" />
                  <span>{selectedOrder.addressText}</span>
                </div>
              )}

              {!selectedOrder.isPickup && selectedOrder.locationUrl && (
                <div>
                  <a
                    href={selectedOrder.locationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-500/10 px-3 py-1.5 text-[12px] font-bold text-sky-300 hover:bg-sky-500/20"
                  >
                    <ExternalLink size={14} /> فتح موقع العميل على الخريطة
                  </a>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-black/35 p-3.5 space-y-2.5">
              <div className="font-black text-white text-[13px] flex items-center gap-1.5">
                <FileText size={15} className="text-primary" />
                <span>الأصناف المطلوبة ({selectedOrder.items.length})</span>
              </div>

              <div className="divide-y divide-white/8">
                {selectedOrder.items.map((it) => (
                  <div key={it.id} className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-2 text-[13px]">
                    <div>
                      <span className="font-black text-amber-300 ml-1.5">{it.qty}×</span>
                      <span className="font-bold text-white">{it.name}</span>
                      {it.note && (
                        <div className="text-[11.5px] text-amber-200/80 pr-5 mt-0.5">
                          {it.note}
                        </div>
                      )}
                    </div>
                    <div className="text-left shrink-0 tabular-nums">
                      <div className="font-bold text-white">{money(it.price * it.qty)}</div>
                      {it.qty > 1 && (
                        <div className="text-[11px] text-white/45">({money(it.price)} للواحد)</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-white/10 pt-2.5 space-y-1 text-[12.5px]">
                <div className="flex justify-between text-white/65">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums">{money(selectedOrder.subtotal)}</span>
                </div>
                {!selectedOrder.isPickup && (
                  <div className="flex justify-between text-white/65">
                    <span>رسوم التوصيل</span>
                    <span className="tabular-nums">{money(selectedOrder.deliveryFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[15px] font-black text-amber-300 pt-1 border-t border-white/10">
                  <span>الإجمالي النهائي</span>
                  <span className="tabular-nums">{money(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            {selectedOrder.notes && (
              <div className="rounded-xl border border-amber-300/35 bg-amber-300/10 px-3.5 py-2.5 text-[12.5px] text-amber-200 font-bold">
                ملاحظات الطلب: {selectedOrder.notes}
              </div>
            )}

            {renderStageControls(selectedOrder, false)}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {getOrderStage(selectedOrder) === 'جديد' && (
                <button
                  type="button"
                  onClick={() => acceptOrder(selectedOrder)}
                  className="btn-gold flex-1 py-2.5 px-4 text-[13px] font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 size={17} />
                  <span>قبول الطلب</span>
                </button>
              )}

              {getOrderStage(selectedOrder) !== 'مكتمل' && (
                <button
                  type="button"
                  onClick={() => void updateOrderStage(selectedOrder, 'مكتمل')}
                  className="flex-1 rounded-xl border border-emerald-400/45 bg-emerald-500/20 py-2.5 px-4 text-[13px] font-black text-emerald-300 hover:bg-emerald-500/30 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <PackageCheck size={17} />
                  <span>تأكيد التسليم (مكتمل)</span>
                </button>
              )}

              {getOrderStage(selectedOrder) !== 'ملغي' && (
                <button
                  type="button"
                  onClick={() => void updateOrderStage(selectedOrder, 'ملغي')}
                  className="rounded-xl border border-rose-400/40 bg-rose-500/15 py-2.5 px-3.5 text-[12.5px] font-black text-rose-300 hover:bg-rose-500/25 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <XCircle size={16} />
                  <span>إلغاء</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openWhatsAppDispatch(selectedOrder)}
                className="rounded-xl border border-primary/40 bg-primary/15 py-2.5 px-4 text-[13px] font-black text-primary hover:bg-primary/25 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send size={16} />
                <span>إرسال للمندوب واتساب</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
    }
