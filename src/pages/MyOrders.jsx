import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ReceiptText, ChevronLeft, Loader2, AlertCircle, User, Phone, MapPin, Check, Edit3 } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { auth } from '../lib/auth'
import { statusMeta, money, formatDate, ORDER_TYPE_LABEL } from '../constants'

const LOCAL_ORDERS_KEY = 'template_local_orders_v1'
const CUSTOMER_PROFILE_KEY = 'template_customer_profile_v1'
const LEGACY_LOCAL_ORDERS_KEY = 'fakhama_local_orders_v1'
const LEGACY_CUSTOMER_PROFILE_KEY = 'fakhama_customer_profile_v1'

function normalizePhone(raw) {
  let d = String(raw || '').replace(/[^\d]/g, '')
  if (d.startsWith('966')) d = `0${d.slice(3)}`
  return d
}

function readLocalOrders() {
  try {
    const raw =
      localStorage.getItem(LOCAL_ORDERS_KEY) ??
      localStorage.getItem(LEGACY_LOCAL_ORDERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function readCustomerProfile() {
  try {
    const raw =
      localStorage.getItem(CUSTOMER_PROFILE_KEY) ??
      localStorage.getItem(LEGACY_CUSTOMER_PROFILE_KEY)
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
    // تجاهل خطأ التخزين المحلي
  }
  return { name: '', phone: '', district: '', street: '' }
}

function writeCustomerProfile(profile) {
  try {
    localStorage.setItem(CUSTOMER_PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // تجاهل خطأ مساحة التخزين
  }
}

function orderKey(o) {
  return String(o?.id || o?.orderNo || o?.orderNumber || '')
}

function orderTimestamp(o) {
  const t = o?.createdAt ? Date.parse(o.createdAt) : NaN
  return Number.isFinite(t) ? t : 0
}

function getCurrentUserSafe() {
  try {
    return typeof auth?.getCurrentUser === 'function' ? auth.getCurrentUser() : null
  } catch {
    return null
  }
}

function isOrderOwnedByCurrentViewer(order, localOrderKeys, currentUser, currentProfile) {
  const key = orderKey(order)
  if (key && localOrderKeys.has(key)) return true

  const viewerUserId = String(currentUser?.id || '').trim()
  const orderUserId = String(
    order?.customerUserId || order?.userId || order?.customer?.userId || '',
  ).trim()

  if (viewerUserId && orderUserId && viewerUserId === orderUserId) {
    return true
  }

  const viewerPhone = normalizePhone(currentProfile?.phone || currentUser?.phone || '')
  const orderPhone = normalizePhone(
    order?.customerPhone || order?.phone || order?.customer?.phone || '',
  )

  if (viewerPhone && orderPhone && viewerPhone === orderPhone) {
    return true
  }

  return false
}

export default function MyOrders() {
  const { data, loading, error } = useLiveShared('orders', { order: '-createdAt', limit: 100 })
  const [localVersion, setLocalVersion] = useState(0)
  const [user, setUser] = useState(() => getCurrentUserSafe())

  const [profile, setProfile] = useState(() => readCustomerProfile())
  const [editingProfile, setEditingProfile] = useState(() => {
    const saved = readCustomerProfile()
    return !(saved.name || saved.phone)
  })
  const [profileSavedToast, setProfileSavedToast] = useState(false)

  useEffect(() => {
    if (typeof auth?.onAuthChange !== 'function') return
    const unsub = auth.onAuthChange((u) => {
      setUser(u || null)
    })
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [])

  useEffect(() => {
    const onStorage = (e) => {
      if (
        !e ||
        !e.key ||
        e.key === LOCAL_ORDERS_KEY ||
        e.key === LEGACY_LOCAL_ORDERS_KEY
      ) {
        setLocalVersion((v) => v + 1)
      }
      if (
        !e ||
        !e.key ||
        e.key === CUSTOMER_PROFILE_KEY ||
        e.key === LEGACY_CUSTOMER_PROFILE_KEY
      ) {
        setProfile(readCustomerProfile())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const orders = useMemo(() => {
    void localVersion
    const remoteList = Array.isArray(data) ? data.filter(Boolean) : []
    const localList = readLocalOrders()
    const localOrderKeys = new Set(localList.map(orderKey).filter(Boolean))

    const merged = new Map()

    for (const loc of localList) {
      const k = orderKey(loc)
      if (!k) continue
      merged.set(k, loc)
    }

    for (const rem of remoteList) {
      if (!isOrderOwnedByCurrentViewer(rem, localOrderKeys, user, profile)) {
        continue
      }
      const k = orderKey(rem)
      if (!k) continue
      const existing = merged.get(k)
      merged.set(k, existing ? { ...existing, ...rem } : rem)
    }

    return Array.from(merged.values()).sort((a, b) => orderTimestamp(b) - orderTimestamp(a))
  }, [data, localVersion, user, profile])

  const handleSaveProfile = (e) => {
    e.preventDefault()
    const cleanProfile = {
      name: profile.name.trim(),
      phone: profile.phone.trim(),
      district: profile.district.trim(),
      street: profile.street.trim(),
    }
    setProfile(cleanProfile)
    writeCustomerProfile(cleanProfile)
    setEditingProfile(false)
    setProfileSavedToast(true)
    setTimeout(() => setProfileSavedToast(false), 2000)
  }

  const handleFillFromLastOrder = () => {
    const latest = orders[0]
    if (!latest) return
    const next = {
      name: latest.customer?.name || latest.customerName || profile.name,
      phone: latest.customer?.phone || latest.customerPhone || profile.phone,
      district: latest.address?.district || latest.district || latest.neighborhood || profile.district,
      street: latest.address?.street || latest.street || latest.addressLine || profile.street,
    }
    setProfile(next)
  }

  const hasSavedProfile = Boolean(profile.name || profile.phone || profile.district || profile.street)

  return (
    <div className="max-w-2xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <div className="flex items-center justify-between mb-3">
        <h1 className="font-display gold-text text-2xl">حسابي وطلباتي</h1>
        <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11.5px] font-bold text-primary">
          {orders.length} طلب
        </span>
      </div>

      {/* قسم بيانات حسابي السريع */}
      <div className="panel p-3.5 mb-4 border border-primary/25">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 text-[13px] font-bold text-primary">
            <User size={15} /> بيانات حسابي السريع
          </div>
          {!editingProfile && hasSavedProfile && (
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="inline-flex items-center gap-1 text-[11.5px] font-bold text-white/70 hover:text-primary"
            >
              <Edit3 size={12} /> تعديل البيانات
            </button>
          )}
        </div>

        {profileSavedToast && (
          <div className="mb-2.5 rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-1.5 text-[11.5px] font-bold text-emerald-300 flex items-center gap-1.5">
            <Check size={13} strokeWidth={3} /> تم حفظ بياناتك بنجاح لتسهيل طلباتك القادمة
          </div>
        )}

        {editingProfile ? (
          <form onSubmit={handleSaveProfile} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-white/50 mb-1">الاسم</label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  placeholder="الاسم الكامل"
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-[12.5px] text-white placeholder:text-white/25 focus:border-primary/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-white/50 mb-1">رقم الجوال</label>
                <input
                  type="tel"
                  dir="ltr"
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="05xxxxxxxx"
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-[12.5px] text-white text-right placeholder:text-white/25 focus:border-primary/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-white/50 mb-1">الحي</label>
                <input
                  type="text"
                  value={profile.district}
                  onChange={(e) => setProfile((p) => ({ ...p, district: e.target.value }))}
                  placeholder="اسم الحي"
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-[12.5px] text-white placeholder:text-white/25 focus:border-primary/60 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-white/50 mb-1">الشارع / وصف المنزل</label>
                <input
                  type="text"
                  value={profile.street}
                  onChange={(e) => setProfile((p) => ({ ...p, street: e.target.value }))}
                  placeholder="اسم الشارع أو علامة مميزة"
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-[12.5px] text-white placeholder:text-white/25 focus:border-primary/60 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button type="submit" className="btn-gold px-4 py-2 text-[12.5px] flex items-center gap-1.5">
                <Check size={14} /> حفظ البيانات
              </button>
              {orders.length > 0 && (
                <button
                  type="button"
                  onClick={handleFillFromLastOrder}
                  className="btn-ghost px-3 py-2 text-[11.5px] font-bold"
                >
                  تعبئة من آخر طلب
                </button>
              )}
              {hasSavedProfile && (
                <button
                  type="button"
                  onClick={() => {
                    setProfile(readCustomerProfile())
                    setEditingProfile(false)
                  }}
                  className="text-[11.5px] text-white/45 hover:text-white px-2 py-1"
                >
                  إلغاء
                </button>
              )}
            </div>
          </form>
        ) : (
          <div className="space-y-1.5 text-[12.5px]">
            {profile.name && (
              <div className="flex items-center justify-between">
                <span className="text-white/45">الاسم</span>
                <span className="font-bold text-white/90">{profile.name}</span>
              </div>
            )}
            {profile.phone && (
              <div className="flex items-center justify-between">
                <span className="text-white/45">الجوال</span>
                <span className="font-bold text-primary inline-flex items-center gap-1" dir="ltr">
                  <Phone size={11} /> {profile.phone}
                </span>
              </div>
            )}
            {(profile.district || profile.street) && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-white/45 shrink-0 inline-flex items-center gap-1">
                  <MapPin size={11} className="text-primary" /> العنوان
                </span>
                <span className="text-white/85 text-left truncate">
                  {[profile.district, profile.street].filter(Boolean).join(' — ')}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* عنوان سجل الطلبات */}
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-[13px] font-bold text-white/65">سجل طلباتك</h2>
      </div>

      {loading && !orders.length && (
        <div className="pt-12 text-center text-white/40">
          <Loader2 className="animate-spin mx-auto" size={24} />
          <p className="mt-2 text-[12.5px]">جاري تحميل طلباتك...</p>
        </div>
      )}

      {!loading && error && !orders.length && (
        <div className="panel p-4 mt-3 flex items-center gap-2.5 border-rose-400/35 bg-rose-500/10 text-rose-200 text-[12.5px]">
          <AlertCircle size={18} className="text-rose-300 shrink-0" />
          <span>تعذر تحميل سجل الطلبات حاليًا، حاول التحديث بعد قليل.</span>
        </div>
      )}

      {!loading && !error && !orders.length && (
        <div className="panel p-6 text-center mt-2">
          <ReceiptText className="mx-auto text-primary/70" size={34} />
          <h2 className="font-display gold-text text-xl mt-3">لا توجد طلبات بعد</h2>
          <p className="text-[12.5px] text-white/45 mt-1.5">
            ابدأ بإضافة العناصر إلى السلة وستظهر طلباتك هنا مع متابعة حالتها.
          </p>
          <Link to="/" className="btn-gold inline-flex px-5 py-2.5 mt-4 text-[13px]">
            تصفح القائمة
          </Link>
        </div>
      )}

      <div className="space-y-2">
        {orders.map((o) => {
          const meta = statusMeta(o.status)
          const orderNo = o.orderNo || o.orderNumber || o.id
          const targetId = o.id || o.orderNo || o.orderNumber
          const itemsCount = Array.isArray(o.items)
            ? o.items.reduce((sum, it) => sum + (Number(it?.qty) || 1), 0)
            : (Number(o.itemsCount) || 0)
          const totalVal = Number(o.total ?? o.totalAmount) || 0

          return (
            <Link
              key={targetId}
              to={`/order/${targetId}`}
              className="panel p-3 flex items-center gap-3 hover:border-primary/45 transition-colors"
            >
              <div className="h-11 w-11 shrink-0 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary font-display text-[15px]">
                {orderNo}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-[1px] text-[10px] font-bold ${meta.chip}`}>
                    <span className={`h-1 w-1 rounded-full ${meta.dot}`} /> {meta.label}
                  </span>
                  {o.createdAt && (
                    <span className="text-[10.5px] text-white/35">{formatDate(o.createdAt)}</span>
                  )}
                </div>
                <div className="text-[12px] text-white/60 mt-0.5 truncate">
                  {ORDER_TYPE_LABEL[o.orderType] || o.orderType || 'طلب'} • {itemsCount} قطعة
                </div>
              </div>
              <div className="text-left shrink-0 flex items-center gap-1">
                <div className="text-[13px] font-extrabold text-primary">
                  {totalVal > 0 ? money(totalVal) : 'عند التأكيد'}
                </div>
                <ChevronLeft size={15} className="text-white/30" />
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
      }
