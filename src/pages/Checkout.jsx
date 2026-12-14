// Checkout.jsx
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { createClient } from '@supabase/supabase-js'
import {
  Bike, Store, MapPin, Navigation, Loader2, Wallet, CreditCard, Check, UserCheck, X, Clock, ToggleLeft, ToggleRight,
} from 'lucide-react'
import { db } from '../lib/db'
import { auth } from '../lib/auth'
import { maps } from '../lib/maps'
import MapView from '../components/MapView'
import CheckoutStepper from '../components/CheckoutStepper'
import { money, PAYMENT_LABEL, orderItemsSummary } from '../constants'
import { useCart } from '../hooks/useCart'
import { useSettings } from '../hooks/useSite'

const LOCAL_ORDERS_KEY = 'fakhama_local_orders_v1'
const CUSTOMER_PROFILE_KEY = 'fakhama_customer_profile_v1'
const DELIVERY_FEE_TOGGLE_KEY = 'fakhama_delivery_fee_enabled_v1'
const DELIVERY_SUPABASE_URL = 'https://hgvdfxwryrgiltjeojiw.supabase.co'
const DELIVERY_SUPABASE_KEY = 'sb_publishable_22uvtFKPYNze_6kRmn-ilg_CL5FlJt8'

const DEFAULT_OPEN_MINUTES = 11 * 60 // 660 دقيقة (11:00)
const DEFAULT_CLOSE_MINUTES = 1 * 60 // 60 دقيقة (01:00 اليوم التالي)

// عدّل أسماء الأحياء هنا وقت ما تجهز القوائم (0 = مجاني، 5 = متوسط، 10 = بعيد)
const FREE_DELIVERY_DISTRICTS = []
const MEDIUM_DELIVERY_DISTRICTS = []
const FAR_DELIVERY_DISTRICTS = []
const DEFAULT_OUT_OF_LIST_FEE = 10

const DISTRICT_FEE_MAP = new Map([
  ...FREE_DELIVERY_DISTRICTS.map((d) => [String(d || '').trim().toLowerCase(), 0]),
  ...MEDIUM_DELIVERY_DISTRICTS.map((d) => [String(d || '').trim().toLowerCase(), 5]),
  ...FAR_DELIVERY_DISTRICTS.map((d) => [String(d || '').trim().toLowerCase(), 10]),
])

const KNOWN_DISTRICTS = [
  ...FREE_DELIVERY_DISTRICTS,
  ...MEDIUM_DELIVERY_DISTRICTS,
  ...FAR_DELIVERY_DISTRICTS,
]
  .map((d) => String(d || '').trim())
  .filter(Boolean)

function getDistrictDeliveryFee(districtName) {
  const clean = String(districtName || '').trim().toLowerCase()
  if (!clean) return DEFAULT_OUT_OF_LIST_FEE
  if (DISTRICT_FEE_MAP.has(clean)) {
    return DISTRICT_FEE_MAP.get(clean)
  }
  return DEFAULT_OUT_OF_LIST_FEE
}

function readFeeEnabledDefault() {
  try {
    const saved = localStorage.getItem(DELIVERY_FEE_TOGGLE_KEY)
    if (saved === '1') return true
    if (saved === '0') return false
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
  // افتراضياً مقفول (توصيل مجاني) حتى يتم فتحه أو ضبط الأحياء
  return false
}

function writeFeeEnabled(enabled) {
  try {
    localStorage.setItem(DELIVERY_FEE_TOGGLE_KEY, enabled ? '1' : '0')
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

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

const deliverySupabase = createClient(DELIVERY_SUPABASE_URL, DELIVERY_SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

function newId() {
  return `ord_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

function normalizePhone(raw) {
  let d = String(raw || '').replace(/[^\d]/g, '')
  if (d.startsWith('966')) d = `0${d.slice(3)}`
  return d
}

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY)
    const list = raw ? JSON.parse(raw) : []
    return Array.isArray(list) ? list.filter(Boolean) : []
  } catch {
    return []
  }
}

function readSavedCustomerProfile() {
  try {
    const raw = localStorage.getItem(CUSTOMER_PROFILE_KEY)
    const parsed = raw ? JSON.parse(raw) : null
    if (parsed && typeof parsed === 'object') {
      return {
        name: String(parsed.name || ''),
        phone: String(parsed.phone || ''),
        district: String(parsed.district || ''),
        street: String(parsed.street || ''),
      }
    }
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
  return { name: '', phone: '', district: '', street: '' }
}

function writeSavedCustomerProfile(profile) {
  try {
    localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function getInitialCustomerDefaults() {
  const saved = readSavedCustomerProfile()
  const latestOrder = readLocalOrders()[0] || null
  let authUser = null
  try {
    authUser = auth.getCurrentUser()
  } catch {
    authUser = null
  }

  return {
    name:
      saved.name ||
      latestOrder?.customer?.name ||
      latestOrder?.customerName ||
      authUser?.displayName ||
      '',
    phone:
      saved.phone ||
      latestOrder?.customer?.phone ||
      latestOrder?.customerPhone ||
      '',
    district:
      saved.district ||
      latestOrder?.address?.district ||
      latestOrder?.district ||
      latestOrder?.neighborhood ||
      '',
    street:
      saved.street ||
      latestOrder?.address?.street ||
      latestOrder?.street ||
      latestOrder?.addressLine ||
      '',
  }
}

function saveLocalOrder(orderRecord) {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY)
    const list = raw ? JSON.parse(raw) : []
    const safeList = Array.isArray(list) ? list : []
    const filtered = safeList.filter((o) => o && o.id !== orderRecord.id)
    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify([orderRecord, ...filtered].slice(0, 50)))
  } catch {
    // تجاهل أخطاء التخزين المحلي إن وجدت
  }
}

function mapPaymentToDelivery(payment) {
  if (payment === 'card' || payment === 'network') return 'network'
  if (payment === 'transfer') return 'transfer'
  return 'cash'
}

async function syncOrderToDeliveryTable(orderPayload, id) {
  const areaText =
    orderPayload.orderType === 'delivery'
      ? [
          orderPayload.district,
          orderPayload.street,
          orderPayload.location?.link ? `(${orderPayload.location.link})` : '',
        ]
          .filter(Boolean)
          .join(' — ')
      : 'استلام من المطعم'

  const baseRow = {
    id,
    code: `#BF-${orderPayload.orderNo}`,
    customer: orderPayload.customerName,
    phone: orderPayload.customerPhone,
    area: areaText,
    payment: mapPaymentToDelivery(orderPayload.payment),
    amount: Number(orderPayload.total) || 0,
    items: orderPayload.itemsSummary || '',
    status: 'assigned',
    test: false,
    created_at: orderPayload.createdAt,
  }

  let currentRow = { ...baseRow }
  for (let attempt = 0; attempt < 6; attempt++) {
    const { error } = await deliverySupabase.from('orders').insert(currentRow)
    if (!error) return true

    const msg = `${error.message || ''} ${error.details || ''}`
    const missingMatch =
      msg.match(/Could not find the '([^']+)' column/i) ||
      msg.match(/column "([^"]+)" does not exist/i)

    if (missingMatch && missingMatch[1] && Object.prototype.hasOwnProperty.call(currentRow, missingMatch[1])) {
      delete currentRow[missingMatch[1]]
      continue
    }
    break
  }
  return false
}

export default function Checkout() {
  const navigate = useNavigate()
  const { items, subtotal, discount, coupon, total, clear } = useCart()
  const { settings } = useSettings()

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
  const isOpen = settings?.isOpen !== false && (!useSchedule || inHours)
  const closedText =
    settings?.closedMessage ||
    `المطعم مغلق حاليًا. مواعيد استقبال الطلبات يوميًا من ${workingHoursText}.`

  const [initialDefaults] = useState(() => getInitialCustomerDefaults())

  const [user, setUser] = useState(() => {
    try { return auth.getCurrentUser() } catch { return null }
  })
  const [orderType, setOrderType] = useState('delivery')
  const [name, setName] = useState(initialDefaults.name)
  const [phone, setPhone] = useState(initialDefaults.phone)
  const [district, setDistrict] = useState(initialDefaults.district)
  const [street, setStreet] = useState(initialDefaults.street)
  const [payment, setPayment] = useState('cash')
  const [paymentTouched, setPaymentTouched] = useState(false)
  const [notes, setNotes] = useState('')
  const [location, setLocation] = useState(null)
  const [gpsBusy, setGpsBusy] = useState(false)
  const [gpsErr, setGpsErr] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [feeEnabled, setFeeEnabled] = useState(() => readFeeEnabledDefault())

  useEffect(() => {
    const unsub = auth.onAuthChange((u) => {
      setUser(u || null)
      if (u?.displayName) {
        setName((prev) => prev.trim() ? prev : u.displayName)
      }
    })
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [])

  useEffect(() => {
    if (!user?.id) return
    let active = true
    const customerId = `cust_${String(user.id).replace(/[^a-zA-Z0-9_-]/g, '_')}`
    db.getShared('customers', customerId)
      .then((existing) => {
        if (!active || !existing) return
        if (existing.name) setName((prev) => prev.trim() ? prev : existing.name)
        if (existing.phone) setPhone((prev) => prev.trim() ? prev : existing.phone)
        if (existing.district) setDistrict((prev) => prev.trim() ? prev : existing.district)
        if (existing.street) setStreet((prev) => prev.trim() ? prev : existing.street)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [user?.id])

  const districtFee = useMemo(() => {
    if (!feeEnabled) return 0
    return getDistrictDeliveryFee(district)
  }, [feeEnabled, district])

  const deliveryFee = orderType === 'delivery' ? districtFee : 0
  const grandTotal = Math.max(0, (Number(total) || 0) + deliveryFee)

  const hasAddressProgress = Boolean(district.trim() || street.trim() || location)
  const currentStep =
    orderType === 'pickup'
      ? paymentTouched ? 3 : 2
      : paymentTouched ? 4 : hasAddressProgress ? 3 : 2

  if (!items.length) {
    return (
      <div className="max-w-md mx-auto w-full px-4 pt-16 pb-28 text-center">
        <h1 className="font-display gold-text text-2xl">سلتك فاضية</h1>
        <p className="text-[13px] text-white/45 mt-2">أضف أصنافًا من المنيو قبل إتمام الطلب.</p>
        <Link to="/" className="btn-gold inline-flex px-5 py-3 mt-5 text-[14px]">تصفح المنيو</Link>
      </div>
    )
  }

  const toggleDeliveryFee = () => {
    setFeeEnabled((prev) => {
      const next = !prev
      writeFeeEnabled(next)
      return next
    })
  }

  const grabLocation = async () => {
    setGpsBusy(true)
    setGpsErr('')
    try {
      const pos = await maps.getCurrentLocation()
      if (pos && typeof pos.lat === 'number' && typeof pos.lng === 'number') {
        setLocation({
          lat: pos.lat,
          lng: pos.lng,
          link: `https://www.google.com/maps?q=${pos.lat},${pos.lng}`,
        })
      } else {
        setGpsErr('لم نتمكن من قراءة موقعك. تأكد من السماح بالوصول للموقع.')
      }
    } catch {
      setGpsErr('لم نتمكن من تحديد موقعك. يمكنك كتابة العنوان يدويًا.')
    } finally {
      setGpsBusy(false)
    }
  }

  const saveCustomerProfile = async (activeUser, cleanPhone, addr, orderNo) => {
    const cleanName = name.trim()
    const cleanDistrict = addr?.district || district.trim() || ''
    const cleanStreet = addr?.street || street.trim() || ''

    writeSavedCustomerProfile({
      name: cleanName,
      phone: cleanPhone,
      district: cleanDistrict,
      street: cleanStreet,
    })

    if (!activeUser?.id) return
    const customerId = `cust_${String(activeUser.id).replace(/[^a-zA-Z0-9_-]/g, '_')}`
    let previousCount = 0
    let createdAt = new Date().toISOString()

    try {
      const existing = await db.getShared('customers', customerId)
      if (existing) {
        previousCount = Number(existing.ordersCount) || 0
        if (existing.createdAt) createdAt = existing.createdAt
      }
    } catch {
      // تجاهل
    }

    const nowIso = new Date().toISOString()
    const customerRecord = {
      userId: activeUser.id,
      email: activeUser.email || '',
      accountName: activeUser.displayName || '',
      name: cleanName,
      phone: cleanPhone,
      district: cleanDistrict,
      street: cleanStreet,
      addressLine: cleanDistrict || cleanStreet ? `${cleanDistrict} — ${cleanStreet}` : '',
      lastOrderType: orderType,
      lastOrderNo: orderNo,
      lastOrderTotal: grandTotal,
      lastOrderAt: nowIso,
      ordersCount: previousCount + 1,
      createdAt,
      updatedAt: nowIso,
    }

    try {
      await db.upsertShared('customers', customerRecord, customerId)
    } catch {
      // عدم إيقاف إتمام الطلب
    }
  }

  const tryPersistRemoteOrder = async (payload, fallbackId) => {
    const attempts = [
      () => db.insertShared('orders', payload, fallbackId),
      () => db.insertShared('orders', payload),
      () => db.insert('orders', payload, fallbackId),
      () => db.insert('orders', payload),
    ]

    let lastErr = null
    for (const run of attempts) {
      try {
        const res = await run()
        const remoteId = res?.id || res?.data?.id || res?.row?.id
        return { saved: true, id: remoteId || fallbackId, error: null }
      } catch (e) {
        lastErr = e
      }
    }
    return { saved: false, id: fallbackId, error: lastErr }
  }

  const submit = async () => {
    setError('')
    if (!isOpen) {
      return setError(closedText)
    }
    const cleanPhone = normalizePhone(phone)
    if (!name.trim()) return setError('الرجاء كتابة الاسم')
    if (!/^05\d{8}$/.test(cleanPhone)) return setError('رقم الجوال غير صحيح — اكتبه بصيغة 05xxxxxxxx')
    if (orderType === 'delivery' && !district.trim()) return setError('الرجاء كتابة الحي أو اختياره')
    if (orderType === 'delivery' && !street.trim()) return setError('الرجاء كتابة الشارع أو رقم المبنى')

    setSending(true)
    try {
      const currentAuthUser = user || auth.getCurrentUser()
      const activeUser = currentAuthUser || {
        id: `guest_${Date.now().toString(36)}`,
        email: '',
        displayName: name.trim(),
      }

      const id = newId()
      const orderNo = String(Date.now()).slice(-5)
      const nowIso = new Date().toISOString()
      const orderItems = items.map((i) => ({
        id: i.id,
        name: i.name,
        optionLabel: i.optionLabel || '',
        price: Number(i.price) || 0,
        qty: Number(i.qty) || 1,
        notes: i.notes || '',
      }))
      const addr = orderType === 'delivery'
        ? { district: district.trim(), street: street.trim() }
        : null

      const payload = {
        id,
        orderNo,
        orderNumber: orderNo,
        status: 'جديد',
        deliveryStatus: 'assigned',
        orderType,
        customerUserId: activeUser.id,
        customerEmail: activeUser.email || '',
        customer: { name: name.trim(), phone: cleanPhone, userId: activeUser.id },
        address: addr,
        location: orderType === 'delivery' ? (location || null) : null,
        payment,
        paymentLabel: PAYMENT_LABEL[payment],
        items: orderItems,
        subtotal: Number(subtotal) || 0,
        discount: Number(discount) || 0,
        couponCode: coupon?.code || '',
        deliveryFee,
        total: grandTotal,
        notes: notes.trim(),
        customerName: name.trim(),
        customerPhone: cleanPhone,
        district: addr?.district || district.trim() || '',
        street: addr?.street || street.trim() || '',
        neighborhood: addr?.district || district.trim() || '',
        addressLine: addr ? `${addr.district} — ${addr.street}` : '',
        paymentMethod: PAYMENT_LABEL[payment],
        totalAmount: grandTotal,
        itemsCount: orderItems.reduce((n, i) => n + (Number(i.qty) || 0), 0),
        itemsSummary: orderItemsSummary(orderItems),
        createdAt: nowIso,
      }

      const [remoteResult, deliverySynced] = await Promise.all([
        tryPersistRemoteOrder(payload, id),
        syncOrderToDeliveryTable(payload, id).catch(() => false),
      ])

      const finalId = remoteResult.id || id
      const finalOrder = {
        ...payload,
        id: finalId,
        _syncedRemote: remoteResult.saved || deliverySynced,
        _syncedDelivery: deliverySynced,
      }

      saveLocalOrder(finalOrder)
      await saveCustomerProfile(currentAuthUser, cleanPhone, addr, orderNo)

      clear()
      navigate(`/order/${finalId}`, {
        replace: true,
        state: {
          order: finalOrder,
          remoteSaved: remoteResult.saved || deliverySynced,
          remoteError: remoteResult.error?.message || '',
        },
      })
    } catch {
      setError('حدث خطأ غير متوقع أثناء تجهيز الطلب. حاول مرة أخرى.')
      setSending(false)
    }
  }

  return (
    <div className="max-w-3xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <h1 className="font-display gold-text text-2xl mb-3">إتمام الطلب</h1>

      <div className="mb-3">
        <CheckoutStepper orderType={orderType} currentStep={currentStep} />
      </div>

      {!isOpen && (
        <div className="panel p-3 mb-3 flex items-start gap-2 border-rose-400/35 bg-rose-500/12 text-rose-200 text-[12px]">
          <Clock size={17} className="text-rose-300 shrink-0 mt-0.5" />
          <span>{closedText}</span>
        </div>
      )}

      {/* تنبيه الحساب (اختياري) */}
      <div className="panel p-3 mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <UserCheck size={17} className="text-primary shrink-0" />
          <div className="text-[11.5px] leading-snug">
            {user ? (
              <span className="text-emerald-300 font-bold">
                مسجل بحساب: {user.displayName || user.email || 'حساب عميل'}
              </span>
            ) : (
              <span className="text-white/65">
                يمكنك إتمام الطلب مباشرة ببياناتك دون الحاجة لتسجيل الدخول.
              </span>
            )}
          </div>
        </div>
        {!user && (
          <button
            type="button"
            onClick={async () => {
              setError('')
              try {
                const u = await auth.signIn()
                if (u) setUser(u)
              } catch {
                setError('تعذر فتح نافذة تسجيل الحساب الآن.')
              }
            }}
            className="shrink-0 rounded-lg border border-primary/45 bg-primary/12 px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary/20"
          >
            تسجيل / حساب جديد
          </button>
        )}
      </div>

      {/* نوع الطلب */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setOrderType('delivery')}
          className={`panel p-3 flex flex-col items-center gap-1 transition ${
            orderType === 'delivery' ? 'border-primary/70 bg-primary/10' : ''
          }`}
        >
          <Bike size={20} className={orderType === 'delivery' ? 'text-primary' : 'text-white/40'} />
          <span className="text-[12.5px] font-bold">توصيل للمنزل</span>
          {settings?.deliveryTime && (
            <span className="text-[10.5px] text-white/55">{settings.deliveryTime}</span>
          )}
          <span className="text-[11.5px] font-extrabold text-primary">
            {deliveryFee > 0 ? `سعر التوصيل: ${money(deliveryFee)}` : 'بدون رسوم توصيل'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setOrderType('pickup')}
          className={`panel p-3 flex flex-col items-center gap-1 transition ${
            orderType === 'pickup' ? 'border-primary/70 bg-primary/10' : ''
          }`}
        >
          <Store size={20} className={orderType === 'pickup' ? 'text-primary' : 'text-white/40'} />
          <span className="text-[12.5px] font-bold">استلام من المطعم</span>
          <span className="text-[10px] text-white/40">بدون رسوم • {settings?.pickupTime}</span>
        </button>
      </div>

      {/* زرار فتح / قفل رسوم التوصيل */}
      {orderType === 'delivery' && (
        <div className="panel p-3 mt-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[12px] font-bold text-white/75">حالة رسوم التوصيل</div>
            <div className="text-[11px] text-white/45">
              {feeEnabled ? 'مفعّلة (تُحسب حسب الحي)' : 'مقفولة حالياً — التوصيل مجاني'}
            </div>
          </div>
          <button
            type="button"
            onClick={toggleDeliveryFee}
            className={`rounded-xl border px-3 py-1.5 text-[11.5px] font-bold inline-flex items-center gap-1.5 transition ${
              feeEnabled
                ? 'border-primary/60 bg-primary/15 text-primary'
                : 'border-emerald-400/40 bg-emerald-500/12 text-emerald-300'
            }`}
          >
            {feeEnabled ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
            {feeEnabled ? 'مفتوحة (إيقاف)' : 'مقفولة / مجاني (فتح)'}
          </button>
        </div>
      )}

      {/* بيانات العميل */}
      <div className="panel p-3.5 mt-3 space-y-2.5">
        <div className="text-[12px] font-bold text-white/55">بيانات العميل</div>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم الكامل" />
        <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم الجوال (05xxxxxxxx)" inputMode="tel" />

        {orderType === 'delivery' && (
          <>
            <div className="space-y-1">
              <input
                list="tabuk-districts-list"
                className="field"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="الحي (اختر من القائمة أو اكتب اسم الحي)"
              />
              <datalist id="tabuk-districts-list">
                {KNOWN_DISTRICTS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
              {feeEnabled && district.trim() && (
                <div className="text-[11px] text-primary/90 px-1">
                  {districtFee === 0
                    ? 'توصيل مجاني لهذا الحي (0 ر.س)'
                    : `رسوم التوصيل لهذا الحي: ${money(districtFee)}`}
                </div>
              )}
            </div>
            <input className="field" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="الشارع / رقم المبنى / علامة مميزة" />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={grabLocation}
                disabled={gpsBusy}
                className="btn-ghost flex-1 py-2.5 text-[13px] font-bold flex items-center justify-center gap-2"
              >
                {gpsBusy ? <Loader2 size={16} className="animate-spin" /> : <Navigation size={16} />}
                {gpsBusy ? 'جاري تحديد الموقع...' : location ? 'تحديث موقعي الحالي GPS' : 'تحديد موقعي الحالي GPS'}
              </button>
              {location && (
                <button
                  type="button"
                  onClick={() => setLocation(null)}
                  className="h-10 px-3 rounded-xl border border-white/15 bg-white/[0.03] text-white/65 hover:text-white grid place-items-center"
                  aria-label="إزالة الموقع"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            {gpsErr && <p className="text-[11.5px] text-rose-300">{gpsErr}</p>}

            {location && (
              <div className="rounded-xl overflow-hidden border border-primary/25">
                <MapView
                  center={[location.lat, location.lng]}
                  zoom={15}
                  markers={[{ lat: location.lat, lng: location.lng, label: 'موقعك', popup: 'موقع التوصيل' }]}
                  className="h-36 w-full"
                />
                <div className="flex items-center gap-1.5 bg-primary/10 px-2.5 py-1.5 text-[11px] text-primary">
                  <Check size={13} /> تم إرفاق رابط خرائط جوجل مع الطلب
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* طريقة الدفع */}
      <div className="panel p-3.5 mt-3 space-y-2">
        <div className="text-[12px] font-bold text-white/55">طريقة الدفع</div>
        {[
          { key: 'cash', label: 'الدفع عند الاستلام كاش', icon: Wallet },
          { key: 'card', label: 'مدى / شبكة عند الاستلام', icon: CreditCard },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              setPayment(key)
              setPaymentTouched(true)
            }}
            className={`w-full flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-right transition ${
              payment === key ? 'border-primary/70 bg-primary/12' : 'border-white/10 bg-white/[0.03]'
            }`}
          >
            <Icon size={17} className={payment === key ? 'text-primary' : 'text-white/40'} />
            <span className="flex-1 text-[13px] font-bold">{label}</span>
            <span className={`h-[18px] w-[18px] rounded-full border grid place-items-center ${
              payment === key ? 'border-primary bg-primary' : 'border-white/30'
            }`}>
              {payment === key && <Check size={12} className="text-[#1a1407]" strokeWidth={3} />}
            </span>
          </button>
        ))}
      </div>

      {/* ملاحظات */}
      <div className="panel p-3.5 mt-3">
        <div className="text-[12px] font-bold text-white/55 mb-1.5">ملاحظات عامة على الطلب</div>
        <textarea className="field" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="أي تعليمات إضافية للمطعم أو للمندوب" />
      </div>

      {/* الملخص */}
      <div className="panel p-3.5 mt-3 space-y-1.5 text-[13px]">
        <div className="flex justify-between text-white/60"><span>المجموع الفرعي</span><span>{money(subtotal)}</span></div>
        {discount > 0 && <div className="flex justify-between text-emerald-300"><span>الخصم {coupon?.code ? `(${coupon.code})` : ''}</span><span>-{money(discount)}</span></div>}
        {orderType === 'delivery' && (
          <div className="flex justify-between text-white/60">
            <span>رسوم التوصيل{feeEnabled && district.trim() ? ` (${district.trim()})` : ''}</span>
            <span>{money(deliveryFee)}</span>
          </div>
        )}
        <div className="h-px bg-white/10 my-1" />
        <div className="flex justify-between items-center">
          <span className="font-bold">الإجمالي</span>
          <span className="text-lg font-extrabold gold-text">{money(grandTotal)}</span>
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200">{error}</p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={sending || !isOpen}
        className="btn-gold w-full py-3.5 mt-3 text-[15px] flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {sending ? (
          <>
            <Loader2 size={18} className="animate-spin" /> جاري إرسال الطلب...
          </>
        ) : isOpen ? (
          'تأكيد وإرسال الطلب'
        ) : (
          `مغلق حاليًا (${workingHoursText})`
        )}
      </button>
      <p className="text-center text-[10.5px] text-white/30 mt-2 flex items-center justify-center gap-1">
        <MapPin size={11} /> سنرسل تفاصيل الطلب للمطعم ونعرض لك حالة الطلب مباشرة
      </p>
    </div>
  )
}
