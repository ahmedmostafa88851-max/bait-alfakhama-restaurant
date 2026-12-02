import { useMemo, useState } from 'react'
import { Phone, MessageCircle, MapPin, ChevronDown, RefreshCw, Loader2, Inbox } from 'lucide-react'
import { useLiveShared } from '../../lib/useLive'
import { db } from '../../lib/db'
import { share } from '../../lib/share'
import MapView from '../MapView'
import {
  STATUSES, statusMeta, money, formatDate, ORDER_TYPE_LABEL, PAYMENT_LABEL, buildOrderMessage,
} from '../../constants'

function toIntl(phone) {
  const d = String(phone || '').replace(/\D/g, '')
  if (d.startsWith('966')) return d
  if (d.startsWith('0')) return `966${d.slice(1)}`
  if (d.length === 9) return `966${d}`
  return d
}

export default function OrdersTab({ settings }) {
  const { data, loading } = useLiveShared('orders', { order: '-createdAt', limit: 100 })
  const [filter, setFilter] = useState('الكل')
  const [expanded, setExpanded] = useState({})
  const [busyId, setBusyId] = useState('')
  const [err, setErr] = useState('')

  const orders = useMemo(() => {
    const list = data || []
    return filter === 'الكل' ? list : list.filter((o) => o.status === filter)
  }, [data, filter])

  const counts = useMemo(() => {
    const list = data || []
    return list.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1
      return acc
    }, {})
  }, [data])

  const changeStatus = async (id, status) => {
    setBusyId(id)
    setErr('')
    try {
      await db.updateShared('orders', id, { status })
    } catch (e) {
      setErr(e?.say || 'تعذر تحديث حالة الطلب')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="text-[13px] font-bold text-white/70">الطلبات المباشرة</div>
        <div className="flex items-center gap-1.5 text-[11px] text-white/35">
          {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
          تحديث لحظي
        </div>
      </div>

      {err && <div className="mb-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{err}</div>}

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2">
        {['الكل', ...STATUSES.map((s) => s.key)].map((k) => {
          const active = filter === k
          return (
            <button
              key={k}
              type="button"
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
          const meta = statusMeta(o.status)
          const isOpen = !!expanded[o.id]
          return (
            <div key={o.id} className="panel overflow-hidden">
              <button
                type="button"
                onClick={() => setExpanded((p) => ({ ...p, [o.id]: !p[o.id] }))}
                className="w-full p-3 flex items-center gap-2.5 text-right"
              >
                <span className="h-10 w-10 shrink-0 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary font-display text-[14px]">
                  {o.orderNo}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-[1px] text-[10px] font-bold ${meta.chip}`}>
                      <span className={`h-1 w-1 rounded-full ${meta.dot}`} /> {meta.label}
                    </span>
                    <span className="text-[11px] text-white/60 font-bold truncate">{o.customer?.name}</span>
                    <span className="text-[10px] text-white/30">{formatDate(o.createdAt)}</span>
                  </div>
                  <div className="text-[11px] text-white/40 mt-0.5 truncate">
                    {ORDER_TYPE_LABEL[o.orderType]} • {(o.items || []).length} صنف • {PAYMENT_LABEL[o.payment]}
                  </div>
                </div>
                <div className="text-left shrink-0">
                  <div className="text-[13px] font-extrabold text-primary">{money(o.total)}</div>
                  <ChevronDown size={15} className={`text-white/30 mr-auto transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {isOpen && (
                <div className="px-3 pb-3 border-t border-white/8 pt-2.5 space-y-2.5">
                  <div className="space-y-1">
                    {(o.items || []).map((it, i) => (
                      <div key={i} className="flex justify-between gap-2 text-[12px]">
                        <div className="min-w-0">
                          <span className="font-bold">{it.name}</span>
                          {it.optionLabel && <span className="text-white/40"> — {it.optionLabel}</span>}
                          <span className="text-white/40"> × {it.qty}</span>
                          {it.notes && <div className="text-[10.5px] text-white/35">{it.notes}</div>}
                        </div>
                        <span className="text-primary shrink-0">{it.price > 0 ? money(it.price * it.qty) : '—'}</span>
                      </div>
                    ))}
                  </div>

                  <div className="text-[11.5px] text-white/45 space-y-0.5 border-t border-white/8 pt-2">
                    <div>الاسم: <span className="text-white/75">{o.customer?.name}</span></div>
                    <div dir="ltr" className="text-right">الجوال: <span className="text-white/75">{o.customer?.phone}</span></div>
                    {o.address && <div>العنوان: <span className="text-white/75">{o.address.district} — {o.address.street}</span></div>}
                    {o.notes && <div>ملاحظات: <span className="text-white/75">{o.notes}</span></div>}
                    {o.discount > 0 && <div>خصم: <span className="text-emerald-300">-{money(o.discount)}</span> {o.couponCode}</div>}
                    <div>التوصيل: <span className="text-white/75">{money(o.deliveryFee || 0)}</span></div>
                  </div>

                  <div className="flex gap-1.5">
                    <a href={`tel:${o.customer?.phone}`} className="btn-ghost flex-1 py-2 text-[12px] font-bold flex items-center justify-center gap-1.5">
                      <Phone size={13} /> اتصال
                    </a>
                    <button
                      type="button"
                      onClick={() => share.whatsapp(toIntl(o.customer?.phone), `مرحبًا ${o.customer?.name || ''}، بخصوص طلبك رقم ${o.orderNo} من مطاعم بيت الفخامة:` + `\n\n` + buildOrderMessage(o, settings))}
                      className="btn-ghost flex-1 py-2 text-[12px] font-bold flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle size={13} /> واتساب
                    </button>
                    {o.location?.link && (
                      <a href={o.location.link} target="_blank" rel="noreferrer" className="btn-ghost flex-1 py-2 text-[12px] font-bold flex items-center justify-center gap-1.5">
                        <MapPin size={13} /> الموقع
                      </a>
                    )}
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
                      {STATUSES.map((s) => (
                        <button
                          key={s.key}
                          type="button"
                          disabled={o.status === s.key || busyId === o.id}
                          onClick={() => changeStatus(o.id, s.key)}
                          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-40 ${
                            o.status === s.key ? 'border-primary bg-primary/15 text-primary' : 'border-white/12 text-white/60'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                      {busyId === o.id && <Loader2 size={14} className="animate-spin text-primary self-center" />}
                    </div>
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
