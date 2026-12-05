import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ReceiptText, ChevronLeft, Loader2, AlertCircle } from 'lucide-react'
import { useLiveShared } from '../lib/useLive'
import { statusMeta, money, formatDate, ORDER_TYPE_LABEL } from '../constants'

const LOCAL_ORDERS_KEY = 'fakhama_local_orders_v1'

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function orderKey(o) {
  return String(o?.id || o?.orderNo || o?.orderNumber || '')
}

function orderTimestamp(o) {
  const t = o?.createdAt ? Date.parse(o.createdAt) : NaN
  return Number.isFinite(t) ? t : 0
}

export default function MyOrders() {
  const { data, loading, error } = useLiveShared('orders', { order: '-createdAt', limit: 100 })
  const [localVersion, setLocalVersion] = useState(0)

  useEffect(() => {
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LOCAL_ORDERS_KEY) {
        setLocalVersion((v) => v + 1)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const orders = useMemo(() => {
    void localVersion
    const remoteList = Array.isArray(data) ? data.filter(Boolean) : []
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

    return Array.from(merged.values()).sort((a, b) => orderTimestamp(b) - orderTimestamp(a))
  }, [data, localVersion])

  return (
    <div className="max-w-2xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <div className="flex items-center justify-between mb-3">
        <h1 className="font-display gold-text text-2xl">طلباتي</h1>
        <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11.5px] font-bold text-primary">
          {orders.length} طلب
        </span>
      </div>

      {loading && !orders.length && (
        <div className="pt-16 text-center text-white/40">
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
        <div className="panel p-6 text-center mt-4">
          <ReceiptText className="mx-auto text-primary/70" size={34} />
          <h2 className="font-display gold-text text-xl mt-3">لا توجد طلبات بعد</h2>
          <p className="text-[12.5px] text-white/45 mt-1.5">
            اطلب من منيو بيت الفخامة وستظهر طلباتك هنا مع حالة كل طلب.
          </p>
          <Link to="/" className="btn-gold inline-flex px-5 py-2.5 mt-4 text-[13px]">
            تصفح المنيو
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
