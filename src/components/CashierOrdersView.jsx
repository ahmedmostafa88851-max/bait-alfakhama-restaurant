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
} from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { money } from '../constants'

const ACCEPTED_STORAGE_KEY = 'fakhama_cashier_accepted_v1'
const READY_STORAGE_KEY = 'fakhama_cashier_ready_v1'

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
    return typeof u === 'string' ? u.trim() : ''
  }
  return ''
}

function normalizeOrder(raw, idx = 0) {
  if (!raw || typeof raw !== 'object') return null
  const inner = raw.data && typeof raw.data === 'object' ? raw.data : {}
  const merged = { ...inner, ...raw }
  const id = String(merged.id ?? merged.orderId ?? merged.order_id ?? `ord_${idx}`)
  const orderNumber = String(
    merged.orderNumber ?? merged.order_number ?? merged.orderNo ?? merged.code ?? id.slice(-5)
  ).trim()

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
    note: extractAddressText(it?.note ?? it?.notes ?? it?.sizeLabel ?? ''),
  }))

  const subtotal =
    Number(merged.subtotal ?? merged.itemsTotal ?? 0) ||
    items.reduce((sum, x) => sum + x.price * x.qty, 0)
  const deliveryFee = Number(merged.deliveryFee ?? merged.delivery_fee ?? 0) || 0
  const total = Number(merged.total ?? merged.grandTotal ?? subtotal + deliveryFee) || subtotal

  const customerName =
    extractAddressText(merged.customerName ?? merged.customer_name ?? merged.name) || 'عميل'
  const customerPhone = extractAddressText(
    merged.customerPhone ?? merged.customer_phone ?? merged.phone
  )
  const addressText = extractAddressText(
    merged.address ?? merged.addressText ?? merged.street ?? merged.deliveryAddress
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
  const rawStatus = String(merged.status ?? merged.orderStatus ?? 'new').toLowerCase()

  return {
    id,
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
    rawStatus,
  }
}

function formatTimeShort(val) {
  if (!val) return ''
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return String(val)
  return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
}

export default function CashierOrdersView() {
  const { data, loading, refetch } = useLiveShared('orders')

  const [soundEnabled, setSoundEnabled] = useState(false)
  const [ringing, setRinging] = useState(false)
  const [acceptedIds, setAcceptedIds] = useState(() => readIdSet(ACCEPTED_STORAGE_KEY))
  const [readyIds, setReadyIds] = useState(() => readIdSet(READY_STORAGE_KEY))

  const audioCtxRef = useRef(null)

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
    const parsed = list.map(normalizeOrder).filter(Boolean)
    return parsed.sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime() || 0
      const tb = new Date(b.createdAt || 0).getTime() || 0
      return tb - ta
    })
  }, [data])

  const pendingOrders = useMemo(() => {
    return orders.filter((o) => {
      if (acceptedIds.has(o.id) || readyIds.has(o.id)) return false
      if (['accepted', 'preparing', 'ready', 'delivered', 'completed', 'cancelled'].includes(o.rawStatus)) {
        return false
      }
      return true
    })
  }, [orders, acceptedIds, readyIds])

  const activeOrders = useMemo(() => {
    return orders.filter((o) => !pendingOrders.some((p) => p.id === o.id))
  }, [orders, pendingOrders])

  // رنة متكررة طالما يوجد طلب جديد لم يُقبل بعد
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

  const acceptOrder = (orderId) => {
    const next = new Set(acceptedIds)
    next.add(String(orderId))
    setAcceptedIds(next)
    writeIdSet(ACCEPTED_STORAGE_KEY, next)
  }

  const markReady = (orderId) => {
    const nextAccepted = new Set(acceptedIds)
    nextAccepted.add(String(orderId))
    setAcceptedIds(nextAccepted)
    writeIdSet(ACCEPTED_STORAGE_KEY, nextAccepted)

    const nextReady = new Set(readyIds)
    nextReady.add(String(orderId))
    setReadyIds(nextReady)
    writeIdSet(READY_STORAGE_KEY, nextReady)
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
            <p className="text-[11.5px] sm:text-[12.5px] text-white/60">
              {pendingOrders.length > 0
                ? `يوجد ${pendingOrders.length} طلب جديد بانتظار القبول`
                : 'لا توجد طلبات جديدة معلقة حاليًا'}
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
            onClick={() => refetch?.()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.05] px-3.5 py-2.5 text-[12.5px] font-bold text-white/85 hover:border-primary/45 hover:text-primary cursor-pointer"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            <span>تحديث</span>
          </button>
        </div>
      </div>

      {/* تنبيه صوتي غير مفعّل */}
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
                    <div className="text-base sm:text-lg font-black text-amber-300">
                      طلب #{order.orderNumber}
                    </div>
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
                  </div>
                </div>

                {/* بيانات العميل */}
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

                {/* الأصناف */}
                <div className="rounded-xl border border-white/10 bg-black/40 p-2.5 space-y-1.5">
                  {order.items.map((it) => (
                    <div key={it.id} className="flex items-start justify-between gap-2 text-[12.5px]">
                      <div className="min-w-0">
                        <span className="font-black text-amber-300 ml-1.5">{it.qty}×</span>
                        <span className="font-bold text-white">{it.name}</span>
                        {it.note && (
                          <div className="text-[11px] text-white/55 pr-5">ملاحظة: {it.note}</div>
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

                <button
                  type="button"
                  onClick={() => acceptOrder(order.id)}
                  className="btn-gold w-full py-3 text-[14px] font-black flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 size={18} />
                  <span>قبول الطلب وإيقاف التنبيه</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* القسم الثاني: الطلبات المقبولة وقيد التجهيز */}
      <section className="space-y-3 pt-2">
        <h2 className="text-base sm:text-lg font-black text-white/80 flex items-center gap-2">
          <ChefHat size={18} className="text-primary" />
          <span>الطلبات المقبولة وقيد المتابعة ({activeOrders.length})</span>
        </h2>

        {!activeOrders.length ? (
          <div className="rounded-2xl border border-white/10 bg-[#0d0d12] p-5 text-center text-white/35 text-[12.5px]">
            لا توجد طلبات مقبولة حاليًا.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {activeOrders.map((order) => {
              const isReady = readyIds.has(order.id) || ['ready', 'delivered', 'completed'].includes(order.rawStatus)
              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-white/12 bg-[#101015] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-black text-white text-[14px]">
                      طلب #{order.orderNumber} — {order.customerName}
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        isReady
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                      }`}
                    >
                      {isReady ? 'جاهز للتسليم' : 'قيد التجهيز'}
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

                  <div className="flex items-center justify-between pt-1 border-t border-white/10">
                    <span className="text-[13px] font-black text-white tabular-nums">
                      {money(order.total)}
                    </span>
                    {!isReady && (
                      <button
                        type="button"
                        onClick={() => markReady(order.id)}
                        className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-[12px] font-extrabold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                      >
                        تم التجهيز
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
      }
