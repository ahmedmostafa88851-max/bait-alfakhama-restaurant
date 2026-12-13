// Cart.jsx
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Minus, Plus, Trash2, Tag, ShoppingBag, ArrowLeft, Check, X, UtensilsCrossed, AlertCircle, Clock,
} from 'lucide-react'
import { money } from '../constants'
import { useCart } from '../hooks/useCart'
import { useCoupons, findCoupon, useSettings } from '../hooks/useSite'
import SmartImage from '../components/SmartImage'
import CheckoutStepper from '../components/CheckoutStepper'

const DEFAULT_OPEN_MINUTES = 11 * 60 // 660 دقيقة (11:00)
const DEFAULT_CLOSE_MINUTES = 1 * 60 // 60 دقيقة (01:00 اليوم التالي)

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

function CartThumb({ image, name }) {
  const [failed, setFailed] = useState(false)
  const clean = typeof image === 'string' ? image.trim() : ''

  return (
    <div className="h-14 w-14 rounded-xl overflow-hidden border border-primary/20 bg-gradient-to-br from-[#201d13] to-[#0b0b0e] shrink-0 grid place-items-center">
      {clean && !failed ? (
        <SmartImage
          src={clean}
          alt={name || ''}
          onAllFailed={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <UtensilsCrossed size={20} className="text-primary/30" />
      )}
    </div>
  )
}

export default function Cart() {
  const navigate = useNavigate()
  const { items, subtotal, discount, coupon, total, count, setQty, remove, setCoupon } = useCart()
  const { coupons } = useCoupons()
  const { settings } = useSettings()
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState(false)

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
  const open = settings?.isOpen !== false && (!useSchedule || inHours)
  const closedText =
    settings?.closedMessage ||
    `المطعم مغلق حاليًا. مواعيد استقبال الطلبات يوميًا من ${workingHoursText}.`

  const minOrder = Number(settings?.minOrder) || 0
  const hasPriceOnRequest = items.some((it) => it.priceOnRequest || !(Number(it.price) > 0))
  const belowMin = minOrder > 0 && !hasPriceOnRequest && subtotal < minOrder
  const blockCheckout = !open || belowMin

  const apply = (e) => {
    if (e) e.preventDefault()
    if (!code.trim()) return
    const found = findCoupon(coupons, code)
    if (!found) {
      setErr(true)
      setMsg('كود الخصم غير صحيح أو غير مفعّل')
      return
    }
    setErr(false)
    setCoupon({
      code: String(found.code).toUpperCase(),
      type: found.type || 'percent',
      value: Number(found.value) || 0,
    })
    setMsg(`تم تطبيق خصم ${found.type === 'percent' ? `${found.value}%` : money(found.value)}`)
    setCode('')
  }

  if (!items.length) {
    return (
      <div className="max-w-2xl mx-auto w-full px-4 pt-16 pb-28 text-center">
        <div className="mx-auto h-20 w-20 grid place-items-center rounded-full border border-primary/30 bg-primary/10 text-primary">
          <ShoppingBag size={32} />
        </div>
        <h1 className="font-display gold-text text-2xl mt-4">سلتك فاضية</h1>
        <p className="text-[13px] text-white/45 mt-1.5">ابدأ بتصفح المنيو واختر أطباقك المفضلة من بيت الفخامة.</p>
        <Link to="/" className="btn-gold inline-flex items-center gap-2 px-5 py-3 mt-5 text-[14px]">
          تصفح المنيو <ArrowLeft size={16} />
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <div className="flex items-center justify-between mb-3">
        <h1 className="font-display gold-text text-2xl">سلة الطلبات</h1>
        <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11.5px] font-bold text-primary">
          {count} صنف
        </span>
      </div>

      <div className="mb-3">
        <CheckoutStepper orderType="delivery" currentStep={1} />
      </div>

      <div className="space-y-2">
        {items.map((it) => (
          <div key={it.key} className="panel p-3">
            <div className="flex items-start gap-3">
              <CartThumb image={it.image} name={it.name} />
              <div className="flex-1 min-w-0">
                <div className="text-[14px] font-bold leading-snug">
                  {it.name}
                  {it.optionLabel && (
                    <span className="text-white/50 font-normal text-[12px]"> — {it.optionLabel}</span>
                  )}
                </div>
                {it.notes && <div className="text-[11px] text-white/45 mt-0.5">ملاحظات: {it.notes}</div>}
                <div className="text-[12.5px] text-primary font-extrabold mt-1">
                  {it.price > 0 ? money(it.price * it.qty) : 'السعر عند التأكيد'}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1.5 shrink-0">
                <div className="flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.03] p-0.5">
                  <button
                    type="button"
                    onClick={() => setQty(it.key, it.qty - 1)}
                    className="h-7 w-7 grid place-items-center rounded-md text-white/70 hover:bg-white/10"
                    aria-label="تقليل"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="min-w-6 text-center text-[13px] font-extrabold tabular-nums">{it.qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty(it.key, it.qty + 1)}
                    className="h-7 w-7 grid place-items-center rounded-md text-white/70 hover:bg-white/10"
                    aria-label="زيادة"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => remove(it.key)}
                  className="text-[11px] text-rose-300/75 hover:text-rose-300 inline-flex items-center gap-1"
                >
                  <Trash2 size={12} /> حذف
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* كود الخصم */}
      <div className="panel p-3 mt-3">
        <div className="flex items-center gap-1.5 mb-2 text-[12px] font-bold text-white/60">
          <Tag size={14} className="text-primary" /> كود الخصم
        </div>
        {coupon ? (
          <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2">
            <div className="flex items-center gap-2 text-[13px] font-bold text-emerald-300">
              <Check size={15} /> {coupon.code} — خصم {coupon.type === 'percent' ? `${coupon.value}%` : money(coupon.value)}
            </div>
            <button
              type="button"
              onClick={() => { setCoupon(null); setMsg(''); setErr(false) }}
              className="text-white/50 hover:text-white"
              aria-label="إزالة"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <form onSubmit={apply} className="flex gap-2">
            <input
              className="field flex-1"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="اكتب الكود هنا"
            />
            <button
              type="submit"
              disabled={!code.trim()}
              className="btn-ghost px-4 text-[13px] font-bold disabled:opacity-45"
            >
              تطبيق
            </button>
          </form>
        )}
        {msg && <p className={`text-[11.5px] mt-1.5 ${err ? 'text-rose-300' : 'text-emerald-300'}`}>{msg}</p>}
      </div>

      {/* الإجماليات */}
      <div className="panel p-3.5 mt-3 space-y-1.5 text-[13px]">
        <div className="flex justify-between text-white/60">
          <span>المجموع الفرعي</span>
          <span>{money(subtotal)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-emerald-300">
            <span>الخصم</span>
            <span>-{money(discount)}</span>
          </div>
        )}
        <div className="flex justify-between text-white/50">
          <span>رسوم التوصيل</span>
          <span className="text-[12px]">تُحدد حسب طريقة الاستلام</span>
        </div>
        {settings?.deliveryNote && (
          <p className="text-[10.5px] text-white/35">{settings.deliveryNote}</p>
        )}
        <div className="h-px bg-white/10 my-1" />
        <div className="flex justify-between items-center">
          <span className="font-bold">الإجمالي التقديري</span>
          <span className="text-lg font-extrabold gold-text">{money(total)}</span>
        </div>
      </div>

      {!open && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl border border-rose-400/35 bg-rose-500/12 px-3 py-2.5 text-[12px] text-rose-200">
          <Clock size={16} className="text-rose-300 shrink-0 mt-0.5" />
          <span>{closedText}</span>
        </div>
      )}

      {belowMin && (
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-amber-400/10 px-3 py-2.5 text-[12px] text-amber-200">
          <AlertCircle size={16} className="text-amber-300 shrink-0" />
          <span>
            الحد الأدنى للطلب هو <strong>{money(minOrder)}</strong> (متبقي {money(minOrder - subtotal)}).
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={() => navigate('/checkout')}
        disabled={blockCheckout}
        className="btn-gold w-full py-3.5 mt-3 text-[15px] disabled:opacity-50"
      >
        {open ? 'إتمام الطلب' : `مغلق حاليًا (${workingHoursText})`}
      </button>
      <Link to="/" className="block text-center text-[12px] text-white/45 mt-3 hover:text-primary">
        إضافة أصناف أخرى
      </Link>
    </div>
  )
}
