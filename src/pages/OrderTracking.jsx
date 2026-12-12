import { useEffect, useMemo, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { createClient } from '@supabase/supabase-js'
import { MessageCircle, MapPin, Check, Loader2, XCircle, Phone, Copy, Truck, UserCheck } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { share } from '../lib/share'
import {
  STATUS_STEPS, statusMeta, money, formatDate, ORDER_TYPE_LABEL, PAYMENT_LABEL, buildOrderMessage,
} from '../constants'
import { useSettings } from '../hooks/useSite'

const LOCAL_ORDERS_KEY = 'fakhama_local_orders_v1'
const DELIVERY_SUPABASE_URL = 'https://hgvdfxwryrgiltjeojiw.supabase.co'
const DELIVERY_SUPABASE_KEY = 'sb_publishable_22uvtFKPYNze_6kRmn-ilg_CL5FlJt8'

const deliverySupabase = createClient(DELIVERY_SUPABASE_URL, DELIVERY_SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

const COURIER_TABLE_CANDIDATES = ['couriers', 'drivers', 'team', 'staff', 'members', 'employees']
const COURIER_APP_DATA_KEYS = ['couriers', 'drivers', 'team', 'staff', 'members', 'employees']

const QUICK_COURIER_NOTES = [
  {
    id: 'location_hint',
    label: 'توضيح وصف البيت / الباب',
    text: 'أود توضيح وصف البيت أو الباب لحضرتك لتسهيل الوصول.',
  },
  {
    id: 'not_home_now',
    label: 'غير متواجد حالياً بالبيت',
    text: 'أعتذر، أنا غير متواجد حالياً في المنزل؛ يرجى التواصل معي قبل الوصول لتنسيق التسليم.',
  },
  {
    id: 'call_on_arrival',
    label: 'اتصل عند الوصول للحي',
    text: 'يرجى التواصل معي عند وصولك للحي أو الشارع لأوافيك بمكاني بدقة.',
  },
  {
    id: 'cash_500',
    label: 'محتاج باقي صرف 500 كاش',
    text: 'محتاج باقي صرف 500 كاش',
  },
  {
    id: 'cash_200',
    label: 'محتاج باقي صرف 200 كاش',
    text: 'محتاج باقي صرف 200 كاش',
  },
  {
    id: 'cash_100',
    label: 'محتاج باقي صرف 100 كاش',
    text: 'محتاج باقي صرف 100 كاش',
  },
]

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function toIntlPhone(phone) {
  const d = String(phone || '').replace(/\D/g, '')
  if (!d) return ''
  if (d.startsWith('966')) return d
  if (d.startsWith('0')) return `966${d.slice(1)}`
  if (d.length === 9) return `966${d}`
  return d
}

function normalizeText(val) {
  return String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
}

function extractPhoneFromRecord(rec) {
  if (!rec || typeof rec !== 'object') return ''
  const direct =
    rec.courier_phone ||
    rec.courierPhone ||
    rec.driver_phone ||
    rec.driverPhone ||
    rec.courier_mobile ||
    rec.courierMobile ||
    rec.driver_mobile ||
    rec.driverMobile ||
    rec.phone_courier ||
    rec.phone ||
    rec.mobile ||
    rec.tel ||
    rec.whatsapp ||
    ''
  return String(direct || '').trim()
}

function extractNameFromRecord(rec) {
  if (!rec || typeof rec !== 'object') return ''
  const direct =
    rec.courier_name ||
    rec.courierName ||
    rec.driver_name ||
    rec.driverName ||
    rec.name ||
    rec.full_name ||
    rec.fullName ||
    rec.display_name ||
    rec.displayName ||
    rec.username ||
    ''
  return String(direct || '').trim()
}

function findCourierPhoneInList(list, courierName, courierId) {
  if (!Array.isArray(list) || !list.length) return ''
  const targetNameNorm = normalizeText(courierName)
  const targetIdStr = courierId != null ? String(courierId).trim() : ''

  for (const row of list) {
    if (!row || typeof row !== 'object') continue
    const phone = extractPhoneFromRecord(row)
    if (!phone) continue

    const rowId = String(row.id ?? row.courier_id ?? row.driver_id ?? row.uid ?? '').trim()
    if (targetIdStr && rowId && rowId === targetIdStr) {
      return phone
    }

    if (targetNameNorm) {
      const rowNameNorm = normalizeText(extractNameFromRecord(row))
      if (rowNameNorm && (rowNameNorm === targetNameNorm || rowNameNorm.includes(targetNameNorm) || targetNameNorm.includes(rowNameNorm))) {
        return phone
      }
    }
  }
  return ''
}

function isPickupOrder(order) {
  const rawType = normalizeText(
    order?.orderType || order?.type || order?.deliveryType || '',
  )

  return (
    rawType.includes('pickup') ||
    rawType.includes('takeaway') ||
    rawType.includes('self') ||
    rawType.includes('استلام')
  )
}

function isDriverStep(stepLabel) {
  const s = normalizeText(stepLabel)
  return (
    s.includes('مندوب') ||
    s.includes('توصيل') ||
    s.includes('driver') ||
    s.includes('courier') ||
    s.includes('delivery')
  )
}

function getStepEmoji(stepLabel) {
  const s = normalizeText(stepLabel)
  if (s.includes('جديد')) return '🆕'
  if (s.includes('مقبول')) return '✅'
  if (s.includes('تحضير')) return '👨‍🍳'
  if (s.includes('مندوب') || s.includes('توصيل')) return '🛺'
  if (s.includes('مكتمل')) return '🎉'
  return '📌'
}

function mapDeliveryStatusToArabic(rawStatus) {
  const s = normalizeText(rawStatus)
  if (!s) return ''
  if (s === 'delivered' || s.includes('مكتمل') || s.includes('تم التسليم')) return 'مكتمل'
  if (
    s === 'picked' ||
    s === 'picked_up' ||
    s === 'on_the_way' ||
    s === 'out_for_delivery' ||
    s === 'with_courier' ||
    s.includes('مع المندوب') ||
    s.includes('في الطريق')
  ) {
    return 'مع المندوب'
  }
  if (s === 'preparing' || s === 'accepted' || s.includes('تحضير') || s.includes('مقبول')) {
    return 'قيد التحضير'
  }
  if (s === 'assigned' || s.includes('جديد')) return 'جديد'
  if (s === 'cancelled' || s === 'canceled' || s.includes('ملغي')) return 'ملغي'
  return String(rawStatus).trim()
}

function getDeliveryStageIndex(mainStatus, deliveryStatus) {
  const mainMapped = mapDeliveryStatusToArabic(mainStatus)
  const mainNorm = normalizeText(mainStatus)

  if (mainMapped === 'مكتمل' || mainNorm === 'delivered' || mainNorm.includes('مكتمل')) return 2
  if (
    mainMapped === 'مع المندوب' ||
    mainNorm.includes('مندوب') ||
    mainNorm.includes('طريق') ||
    ['picked', 'picked_up', 'on_the_way', 'out_for_delivery', 'with_courier'].includes(mainNorm)
  ) {
    return 1
  }

  const delMapped = mapDeliveryStatusToArabic(deliveryStatus)
  const delNorm = normalizeText(deliveryStatus)
  if (delMapped === 'مكتمل' || delNorm === 'delivered') return 2
  if (
    delMapped === 'مع المندوب' ||
    ['picked', 'picked_up', 'on_the_way', 'out_for_delivery', 'with_courier'].includes(delNorm)
  ) {
    return 1
  }
  if (
    mainMapped === 'قيد التحضير' ||
    mainMapped === 'مقبول' ||
    delMapped === 'قيد التحضير' ||
    delMapped === 'مقبول' ||
    ['preparing', 'accepted', 'assigned'].includes(delNorm)
  ) {
    return 0
  }
  return -1
}

function matchesOrderId(row, targetId) {
  if (!row || !targetId) return false
  const cleanTarget = String(targetId).trim()
  const cleanDigits = cleanTarget.replace(/^#?BF-?/i, '').trim()
  const candidates = [
    row.id,
    row.orderNo,
    row.orderNumber,
    row.order_no,
    row.order_number,
    row.order_id,
    row.code,
    String(row.code || '').replace(/^#?BF-?/i, ''),
  ]
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
    .map((v) => String(v).trim())

  return candidates.includes(cleanTarget) || (cleanDigits && candidates.includes(cleanDigits))
}

export default function OrderTracking() {
  const { id } = useParams()
  const { settings } = useSettings()
  const { data, loading, refetch } = useLiveShared('orders', { limit: 200 })
  const [deliveryRow, setDeliveryRow] = useState(null)
  const [courierDirectory, setCourierDirectory] = useState([])
  const [copied, setCopied] = useState(false)
  const [copiedCourierMsg, setCopiedCourierMsg] = useState(false)
  const [selectedNoteId, setSelectedNoteId] = useState(QUICK_COURIER_NOTES[0].id)
  const [customNote, setCustomNote] = useState('')

  useEffect(() => {
    let alive = true

    const fetchCourierDirectory = async () => {
      const collected = []

      for (const tbl of COURIER_TABLE_CANDIDATES) {
        try {
          const { data: rows, error } = await deliverySupabase.from(tbl).select('*').limit(150)
          if (!error && Array.isArray(rows) && rows.length) {
            collected.push(...rows)
          }
        } catch {
          // تجاهل جدول غير موجود
        }
      }

      try {
        const { data: appRows, error } = await deliverySupabase
          .from('app_data')
          .select('key, data')
          .in('key', COURIER_APP_DATA_KEYS)

        if (!error && Array.isArray(appRows)) {
          for (const item of appRows) {
            const payload = item?.data
            if (Array.isArray(payload)) {
              collected.push(...payload)
            } else if (Array.isArray(payload?.rows)) {
              collected.push(...payload.rows)
            } else if (payload && typeof payload === 'object') {
              collected.push(...Object.values(payload))
            }
          }
        }
      } catch {
        // تجاهل خطأ app_data
      }

      if (alive && collected.length) {
        setCourierDirectory(collected)
      }
    }

    fetchCourierDirectory()
    const dirTimer = setInterval(fetchCourierDirectory, 15000)

    return () => {
      alive = false
      clearInterval(dirTimer)
    }
  }, [])

  useEffect(() => {
    if (!id) return undefined
    let alive = true
    const cleanId = String(id).trim()
    const cleanDigits = cleanId.replace(/^#?BF-?/i, '').trim()

    const fetchDeliveryOrder = async () => {
      try {
        const { data: rows } = await deliverySupabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(150)

        if (!alive || !Array.isArray(rows)) return
        const found = rows.find(
          (r) => matchesOrderId(r, cleanId) || (cleanDigits && matchesOrderId(r, cleanDigits)),
        )
        if (found) {
          setDeliveryRow(found)
        }
      } catch {
        // تجاهل خطأ الشبكة المؤقت
      }
    }

    fetchDeliveryOrder()
    const pollTimer = setInterval(() => {
      fetchDeliveryOrder()
      if (typeof refetch === 'function') refetch()
    }, 6000)

    const channel = deliverySupabase
      .channel(`order-tracking-${cleanId}-${Date.now()}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload) => {
          const candidate = payload?.new || payload?.old
          if (!candidate) return
          if (matchesOrderId(candidate, cleanId) || (cleanDigits && matchesOrderId(candidate, cleanDigits))) {
            if (alive) {
              if (payload.eventType === 'DELETE') setDeliveryRow(null)
              else setDeliveryRow((prev) => ({ ...(prev || {}), ...candidate }))
            }
          }
        },
      )
      .subscribe()

    return () => {
      alive = false
      clearInterval(pollTimer)
      try {
        deliverySupabase.removeChannel(channel)
      } catch {
        // تجاهل
      }
    }
  }, [id, refetch])

  const localOrder = useMemo(() => {
    const list = readLocalOrders()
    return list.find((o) => matchesOrderId(o, id)) || null
  }, [id])

  const remoteOrder = useMemo(() => {
    const list = Array.isArray(data) ? data : []
    return list.find((o) => matchesOrderId(o, id)) || null
  }, [data, id])

  const order = useMemo(() => {
    const base = remoteOrder || localOrder
    if (!base && !deliveryRow) return null

    const deliveryMapped = deliveryRow?.status ? mapDeliveryStatusToArabic(deliveryRow.status) : ''
    const remoteMapped = remoteOrder?.status ? mapDeliveryStatusToArabic(remoteOrder.status) : ''
    const baseMapped = base?.status ? mapDeliveryStatusToArabic(base.status) : ''

    const hasCourierAssigned = Boolean(
      deliveryRow?.courier_name ||
      deliveryRow?.courierName ||
      deliveryRow?.driver_name ||
      deliveryRow?.driverName ||
      remoteOrder?.courierName ||
      remoteOrder?.courier_name ||
      remoteOrder?.driverName ||
      base?.courierName ||
      base?.driverName,
    )

    let finalStatus = remoteMapped || baseMapped || deliveryMapped || 'جديد'
    if (deliveryMapped === 'مكتمل' || deliveryMapped === 'ملغي') {
      finalStatus = deliveryMapped
    } else if (
      deliveryMapped === 'مع المندوب' &&
      (hasCourierAssigned || remoteMapped === 'مع المندوب' || remoteMapped === 'قيد التحضير')
    ) {
      finalStatus = deliveryMapped
    }

    const courierName =
      deliveryRow?.courier_name ||
      deliveryRow?.courierName ||
      deliveryRow?.driver_name ||
      deliveryRow?.driverName ||
      remoteOrder?.courierName ||
      remoteOrder?.courier_name ||
      remoteOrder?.driverName ||
      base?.courierName ||
      base?.driverName ||
      ''

    const courierId =
      deliveryRow?.courier_id ||
      deliveryRow?.courierId ||
      deliveryRow?.driver_id ||
      deliveryRow?.driverId ||
      remoteOrder?.courierId ||
      remoteOrder?.courier_id ||
      base?.courierId ||
      ''

    const directPhone =
      deliveryRow?.courier_phone ||
      deliveryRow?.courierPhone ||
      deliveryRow?.driver_phone ||
      deliveryRow?.driverPhone ||
      deliveryRow?.courier_mobile ||
      deliveryRow?.driver_mobile ||
      remoteOrder?.courierPhone ||
      remoteOrder?.courier_phone ||
      remoteOrder?.driverPhone ||
      base?.courierPhone ||
      base?.driverPhone ||
      ''

    const matchedPhone = directPhone || findCourierPhoneInList(courierDirectory, courierName, courierId)

    return {
      ...(base || {}),
      ...(remoteOrder || {}),
      id: remoteOrder?.id || base?.id || deliveryRow?.id || id,
      orderNo:
        remoteOrder?.orderNo ||
        remoteOrder?.orderNumber ||
        base?.orderNo ||
        base?.orderNumber ||
        String(deliveryRow?.code || deliveryRow?.order_no || deliveryRow?.order_number || '').replace(/^#?BF-?/i, '') ||
        id,
      status: finalStatus,
      deliveryStatus: deliveryRow?.status || remoteOrder?.deliveryStatus || base?.deliveryStatus || '',
      courierName,
      courierPhone: matchedPhone,
      customerName:
        remoteOrder?.customerName ||
        remoteOrder?.customer?.name ||
        base?.customerName ||
        base?.customer?.name ||
        deliveryRow?.customer ||
        '',
      customerPhone:
        remoteOrder?.customerPhone ||
        remoteOrder?.customer?.phone ||
        base?.customerPhone ||
        base?.customer?.phone ||
        deliveryRow?.phone ||
        '',
      addressLine: remoteOrder?.addressLine || base?.addressLine || deliveryRow?.area || '',
      total: remoteOrder?.total ?? base?.total ?? base?.totalAmount ?? Number(deliveryRow?.amount) ?? 0,
      createdAt: remoteOrder?.createdAt || base?.createdAt || deliveryRow?.created_at || '',
    }
  }, [remoteOrder, localOrder, deliveryRow, courierDirectory, id])

  const visibleSteps = useMemo(() => {
    const baseSteps = Array.isArray(STATUS_STEPS) ? STATUS_STEPS : []
    if (!order || !isPickupOrder(order)) return baseSteps
    return baseSteps.filter((step) => !isDriverStep(step))
  }, [order])

  if (loading && !order) {
    return (
      <div className="max-w-md mx-auto w-full px-4 pt-20 text-center text-white/40">
        <Loader2 className="animate-spin mx-auto" size={26} />
        <p className="mt-2 text-[13px]">جاري تحميل الطلب...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="max-w-md mx-auto w-full px-4 pt-16 pb-28 text-center">
        <XCircle className="mx-auto text-rose-300/70" size={36} />
        <h1 className="font-display gold-text text-2xl mt-3">لم نجد هذا الطلب</h1>
        <p className="text-[13px] text-white/45 mt-1.5">يمكنك مراجعة قائمة طلباتك أو الرجوع للمنيو وإرسال طلب جديد.</p>
        <div className="flex gap-2 justify-center mt-5">
          <Link to="/orders" className="btn-ghost px-4 py-2.5 text-[13px] font-bold">طلباتي</Link>
          <Link to="/" className="btn-gold px-4 py-2.5 text-[13px]">المنيو</Link>
        </div>
      </div>
    )
  }

  const orderNo = order.orderNo || order.orderNumber || order.id
  const customerName = order.customer?.name || order.customerName || ''
  const customerPhone = order.customer?.phone || order.customerPhone || ''
  const district = order.address?.district || order.district || order.neighborhood || ''
  const street = order.address?.street || order.street || ''
  const isDeliveryOrder = !isPickupOrder(order)
  const hasAddress = isDeliveryOrder && (district || street || order.addressLine)
  const subtotalVal = Number(order.subtotal) || 0
  const discountVal = Number(order.discount) || 0
  const deliveryFeeVal = isDeliveryOrder ? (Number(order.deliveryFee) || 0) : 0
  const totalVal = Number(order.total ?? order.totalAmount) || Math.max(0, subtotalVal - discountVal + deliveryFeeVal)

  const locationLink =
    order.location?.link ||
    order.location?.url ||
    order.locationLink ||
    order.location_link ||
    order.mapLink ||
    order.map_link ||
    ''

  const meta = statusMeta(order.status)
  const cancelled = normalizeText(order.status).includes('ملغي')
  const normalizedOrderStatus = normalizeText(order.status)
  const isWithCourierNow =
    normalizedOrderStatus.includes('مندوب') ||
    normalizedOrderStatus.includes('طريق') ||
    ['picked', 'picked_up', 'on_the_way', 'out_for_delivery', 'with_courier'].includes(normalizedOrderStatus)
  const showCourierCard = isDeliveryOrder && (Boolean(order.courierName) || Boolean(order.courierPhone) || isWithCourierNow)

  const stepIndex = visibleSteps.findIndex((s) => normalizeText(s) === normalizedOrderStatus)
  const progressPercent =
    visibleSteps.length > 1 && stepIndex >= 0
      ? Math.round((stepIndex / (visibleSteps.length - 1)) * 100)
      : stepIndex === 0
        ? 20
        : 0

  const deliveryStageIndex = getDeliveryStageIndex(order.status, order.deliveryStatus)
  const deliveryStages = [
    {
      emoji: '📦',
      title: 'تجهيز الطلب للمندوب',
      activeHint: 'جاري تجهيز الطلب وتسليمه للمندوب',
      doneHint: 'تم تجهيز الطلب للمندوب',
    },
    {
      emoji: '🛺',
      title: 'خروج المندوب في الطريق إليك',
      activeHint: 'المندوب في الطريق إليك الآن',
      doneHint: 'خرج المندوب بالطلب',
    },
    {
      emoji: '🤝',
      title: 'وصول المندوب وتسليم الطلب',
      activeHint: 'تم تسليم الطلب بنجاح',
      doneHint: 'تم تسليم الطلب',
    },
  ]
  const message = buildOrderMessage(order, settings)
  const numbers = Array.isArray(settings?.whatsapp) ? settings.whatsapp : []
  const courierIntlPhone = toIntlPhone(order.courierPhone)
  const formattedAddress = [district, street].filter(Boolean).join(' — ') || order.addressLine || ''
  const paymentText = PAYMENT_LABEL[order.payment] || order.paymentLabel || order.paymentMethod || ''
  const presetNote = QUICK_COURIER_NOTES.find((n) => n.id === selectedNoteId)?.text || ''
  const combinedCustomerNote = customNote.trim() || presetNote

  const courierWhatsappMessage = [
    `مرحباً كابتن ${order.courierName || ''} 👋`,
    `بخصوص الطلب رقم *#${orderNo}* من *مطاعم بيت الفخامة*.`,
    customerPhone ? `جوال العميل: ${customerPhone}` : '',
    formattedAddress ? `العنوان: ${formattedAddress}` : '',
    paymentText || totalVal > 0
      ? `الدفع: ${paymentText || 'عند الاستلام'}${totalVal > 0 ? ` — الإجمالي: *${money(totalVal)}*` : ''}`
      : '',
    locationLink ? `الموقع على الخريطة: ${locationLink}` : '',
    combinedCustomerNote ? `ملاحظة العميل: ${combinedCustomerNote}` : '',
  ]
    .filter(Boolean)
    .join('\n')

  const copyOrderNo = async () => {
    try {
      await navigator.clipboard?.writeText(String(orderNo))
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  const copyCourierMsg = async () => {
    try {
      await navigator.clipboard?.writeText(courierWhatsappMessage)
      setCopiedCourierMsg(true)
      setTimeout(() => setCopiedCourierMsg(false), 1800)
    } catch {
      setCopiedCourierMsg(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <div className="panel p-4 text-center relative overflow-hidden">
        <div className="absolute -top-10 right-1/2 translate-x-1/2 h-32 w-32 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-3 py-1 text-[11.5px] font-bold text-emerald-300">
            <Check size={13} strokeWidth={3} /> تم استلام طلبك
          </div>
          <div className="mt-2 text-[12px] text-white/45">رقم الطلب</div>
          <div className="flex items-center justify-center gap-2">
            <div className="font-display gold-text text-4xl leading-tight">{orderNo}</div>
            <button
              type="button"
              onClick={copyOrderNo}
              className="h-8 w-8 rounded-full border border-white/15 bg-white/[0.04] text-white/65 hover:text-primary grid place-items-center"
              aria-label="نسخ رقم الطلب"
            >
              {copied ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
            </button>
          </div>
          {order.createdAt && (
            <div className="text-[11px] text-white/35 mt-1">{formatDate(order.createdAt)}</div>
          )}
          <span className={`inline-flex items-center gap-1.5 mt-2 rounded-full border px-3 py-1 text-[12px] font-bold ${meta.chip}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} /> {meta.label}
          </span>
          {order.courierName && (
            <div className="mt-2 text-[11.5px] font-bold text-primary">
              المندوب المسؤول: {order.courierName}
            </div>
          )}
        </div>
      </div>

      {/* حالة الطلب */}
      {cancelled ? (
        <div className="mt-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200">
          تم إلغاء هذا الطلب. للاستفسار تواصل مع المطعم على الأرقام الموجودة بالأسفل.
        </div>
      ) : (
        <div className="panel p-3.5 mt-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="text-[12px] font-bold text-white/55">مراحل الطلب</div>
            {stepIndex >= 0 && (
              <div className="text-[11px] font-bold text-primary">
                المرحلة {stepIndex + 1} من {visibleSteps.length} • {progressPercent}%
              </div>
            )}
          </div>

          {/* شريط التقدم الأفقي في أعلى الكارت */}
          <div className="mb-3.5">
            <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-l from-amber-300 via-[#D4A417] to-amber-500 transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* مراحل الطلب تحت الشريط مع تمييز واضح للمرحلة الحالية */}
          <div className="space-y-1.5">
            {visibleSteps.map((s, i) => {
              const done = stepIndex >= i
              const current = stepIndex === i
              const passed = stepIndex > i
              const emoji = getStepEmoji(s)
              return (
                <div
                  key={s}
                  className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 border transition-all duration-300 ${
                    current
                      ? 'border-amber-400/70 bg-amber-400/15 shadow-[0_0_18px_rgba(212,164,23,0.16)]'
                      : passed
                        ? 'border-emerald-400/20 bg-emerald-400/[0.04]'
                        : 'border-white/[0.06] bg-white/[0.015]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[15px] leading-none" aria-hidden="true">
                      {emoji}
                    </span>
                    <span
                      className={`h-5 w-5 rounded-full grid place-items-center border text-[10px] font-extrabold transition-all duration-300 ${
                        current
                          ? 'border-amber-300 bg-amber-400 text-[#1a1407] scale-105'
                          : done
                            ? 'border-emerald-400/70 bg-emerald-400/20 text-emerald-300'
                            : 'border-white/20 text-white/35'
                      }`}
                    >
                      {done ? <Check size={11} strokeWidth={3.5} /> : i + 1}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[13px] font-bold leading-tight transition-colors ${
                          current
                            ? 'text-amber-300'
                            : passed
                              ? 'text-white/85'
                              : 'text-white/35'
                        }`}
                      >
                        {s}
                      </span>
                      {current && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-400/25 text-amber-200 border border-amber-300/40 shrink-0">
                          المرحلة الحالية
                        </span>
                      )}
                      {passed && (
                        <span className="text-[10px] font-bold text-emerald-300/80 shrink-0">
                          مكتملة
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {isDeliveryOrder && (
            <div className="mt-3 pt-3 border-t border-white/10">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-primary mb-2.5">
                <Truck size={14} /> مراحل التسليم والتوصيل 🛺
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {deliveryStages.map((stage, idx) => {
                  const stageDone = deliveryStageIndex >= idx
                  const stageCurrent = deliveryStageIndex === idx
                  return (
                    <div
                      key={stage.title}
                      className={`rounded-xl border p-2 text-right transition ${
                        stageCurrent
                          ? 'border-primary/70 bg-primary/12 text-primary'
                          : stageDone
                            ? 'border-emerald-400/30 bg-emerald-400/8 text-white/80'
                            : 'border-white/10 bg-white/[0.02] text-white/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[12px] leading-none" aria-hidden="true">
                          {stage.emoji}
                        </span>
                        {stageCurrent && (
                          <span className="text-[9.5px] font-bold px-1.5 py-0.2 rounded-full bg-primary/20 text-primary">
                            الآن
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-bold leading-snug">{stage.title}</div>
                      <div className="text-[10px] opacity-75 mt-0.5 leading-tight">
                        {stageCurrent ? stage.activeHint : stageDone ? stage.doneHint : 'في الانتظار'}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* بيانات المندوب والتواصل */}
      {showCourierCard && (
        <div className="panel p-3.5 mt-3 border border-primary/25 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[12px] font-bold text-primary">
              <UserCheck size={14} /> بيانات المندوب والتواصل
            </div>
            <span className="text-[10.5px] text-white/45">لتوضيح الموقع أو التواجد أو الفكة</span>
          </div>

          <div className="space-y-1 text-[12.5px]">
            <div className="flex justify-between">
              <span className="text-white/45">اسم المندوب</span>
              <span className="font-bold text-white/90">{order.courierName || 'مندوب التوصيل'}</span>
            </div>
            {order.courierPhone && (
              <div className="flex justify-between">
                <span className="text-white/45">جوال المندوب</span>
                <span className="font-bold text-primary" dir="ltr">{order.courierPhone}</span>
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-white/55">رسالة جاهزة للمندوب:</span>
              <button
                type="button"
                onClick={copyCourierMsg}
                className="inline-flex items-center gap-1 rounded-md border border-white/12 bg-white/[0.03] px-2 py-0.5 text-[10.5px] font-bold text-white/65 hover:text-primary"
              >
                {copiedCourierMsg ? (
                  <>
                    <Check size={11} className="text-emerald-300" /> تم النسخ
                  </>
                ) : (
                  <>
                    <Copy size={11} /> نسخ الرسالة
                  </>
                )}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_COURIER_NOTES.map((item) => {
                const active = selectedNoteId === item.id && !customNote.trim()
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedNoteId(item.id)
                      setCustomNote('')
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      active
                        ? 'border-primary bg-primary/15 text-primary'
                        : 'border-white/12 bg-white/[0.02] text-white/60 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </div>
            <input
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="أو اكتب ملاحظتك للمندوب هنا (مثلاً: البيت بعد المسجد / باقي من 200)..."
              className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-[12px] text-white placeholder:text-white/30 focus:border-primary/60 focus:outline-none"
            />
          </div>

          {courierIntlPhone ? (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <a
                href={`tel:${order.courierPhone}`}
                className="btn-ghost py-2 text-[12px] font-bold flex items-center justify-center gap-1.5"
              >
                <Phone size={13} /> اتصال بالمندوب
              </a>
              <button
                type="button"
                onClick={() => share.whatsapp(courierIntlPhone, courierWhatsappMessage)}
                className="btn-gold py-2 text-[12px] flex items-center justify-center gap-1.5"
              >
                <MessageCircle size={13} /> إرسال الرسالة واتساب
              </button>
            </div>
          ) : (
            <div className="rounded-lg bg-white/[0.03] border border-white/10 px-2.5 py-1.5 text-[11px] text-white/50">
              رقم جوال المندوب غير مسجل بعد؛ يمكنك التواصل عبر أرقام المطعم بالأسفل لإبلاغهم بأي ملاحظة عن الموقع أو التواجد.
            </div>
          )}
        </div>
      )}

      {/* تفاصيل الطلب */}
      <div className="panel p-3.5 mt-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[12px] font-bold text-white/55">تفاصيل الطلب</div>
          <span className="text-[11px] text-white/35">{ORDER_TYPE_LABEL[order.orderType] || order.orderType}</span>
        </div>
        <div className="space-y-1.5">
          {(order.items || []).map((it, i) => (
            <div key={i} className="flex justify-between gap-2 text-[12.5px]">
              <div className="min-w-0">
                <span className="font-bold">{it.name}</span>
                {it.optionLabel && <span className="text-white/40"> — {it.optionLabel}</span>}
                <span className="text-white/40"> × {it.qty}</span>
                {it.notes && <div className="text-[10.5px] text-white/35">{it.notes}</div>}
              </div>
              <span className="text-primary font-bold shrink-0">
                {Number(it.price) > 0 ? money(Number(it.price) * (Number(it.qty) || 1)) : '—'}
              </span>
            </div>
          ))}
        </div>
        <div className="h-px bg-white/10 my-2" />
        <div className="space-y-1 text-[12.5px]">
          <div className="flex justify-between text-white/55"><span>المجموع</span><span>{money(subtotalVal)}</span></div>
          {discountVal > 0 && <div className="flex justify-between text-emerald-300"><span>الخصم</span><span>-{money(discountVal)}</span></div>}
          {isDeliveryOrder && <div className="flex justify-between text-white/55"><span>التوصيل</span><span>{money(deliveryFeeVal)}</span></div>}
          <div className="flex justify-between items-center pt-1">
            <span className="font-bold">الإجمالي</span>
            <span className="text-lg font-extrabold gold-text">{money(totalVal)}</span>
          </div>
          <div className="text-[11px] text-white/35">طريقة الدفع: {PAYMENT_LABEL[order.payment] || order.paymentLabel || order.paymentMethod}</div>
        </div>
      </div>

      {/* العنوان والموقع */}
      <div className="panel p-3.5 mt-3 text-[12.5px] space-y-1">
        <div className="text-[12px] font-bold text-white/55 mb-1">بيانات الاستلام</div>
        {customerName && (
          <div className="flex justify-between"><span className="text-white/40">الاسم</span><span>{customerName}</span></div>
        )}
        {customerPhone && (
          <div className="flex justify-between">
            <span className="text-white/40">الجوال</span>
            <a href={`tel:${customerPhone}`} className="text-primary inline-flex items-center gap-1" dir="ltr">
              <Phone size={11} /> {customerPhone}
            </a>
          </div>
        )}
        {order.courierName && isDeliveryOrder && (
          <div className="flex justify-between">
            <span className="text-white/40">المندوب</span>
            <span className="text-primary font-bold">{order.courierName}</span>
          </div>
        )}
        {hasAddress && (
          <>
            {district && (
              <div className="flex justify-between"><span className="text-white/40">الحي</span><span>{district}</span></div>
            )}
            {(street || order.addressLine) && (
              <div className="flex justify-between gap-3">
                <span className="text-white/40 shrink-0">الشارع</span>
                <span className="text-left">{street || order.addressLine}</span>
              </div>
            )}
          </>
        )}
        {locationLink && (
          <a href={locationLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary text-[12px] mt-1">
            <MapPin size={13} /> عرض موقع العميل على الخريطة
          </a>
        )}
        {order.notes && <div className="text-[11.5px] text-white/45 pt-1">ملاحظات: {order.notes}</div>}
      </div>

      {/* إرسال واتساب */}
      {numbers.length > 0 && (
        <div className="panel p-3.5 mt-3">
          <div className="text-[12px] font-bold text-white/55 mb-2">أرسل تفاصيل الطلب عبر واتساب</div>
          <div className="space-y-2">
            {numbers.map((n, i) => (
              <button
                key={n}
                type="button"
                onClick={() => share.whatsapp(n, message)}
                className={i === 0
                  ? 'btn-gold w-full py-2.5 text-[13px] flex items-center justify-center gap-2'
                  : 'btn-ghost w-full py-2.5 text-[13px] font-bold flex items-center justify-center gap-2'}
              >
                <MessageCircle size={15} />
                {i === 0 ? 'إرسال الطلب للمطعم' : `إرسال للرقم البديل ${i + 1}`}
                <span className="opacity-60 text-[11px]" dir="ltr">{n}</span>
              </button>
            ))}
          </div>
          <p className="text-[10.5px] text-white/30 mt-2 leading-relaxed">
            الطلب محفوظ عند المطعم مباشرة. الإرسال عبر واتساب يؤكد التفاصيل ويسرّع التحضير.
          </p>
        </div>
      )}

      <div className="flex gap-2 mt-3">
        <Link to="/orders" className="btn-ghost flex-1 py-2.5 text-[13px] font-bold text-center">طلباتي</Link>
        <Link to="/" className="btn-ghost flex-1 py-2.5 text-[13px] font-bold text-center">الرجوع للمنيو</Link>
      </div>
    </div>
  )
    }
