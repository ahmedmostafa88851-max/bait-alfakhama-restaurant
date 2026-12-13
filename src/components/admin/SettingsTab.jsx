// SettingsTab.jsx
import { useEffect, useState } from 'react'
import { Loader2, Check, Store, Clock, Flame } from 'lucide-react'
import { db } from '../../lib/db'
import { useSettings } from '../../hooks/useSite'
import { money } from '../../constants'

function ToggleSwitch({ checked, onChange, label, activeClass = 'bg-emerald-500/80 border-emerald-400' }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      aria-label={label}
      className={`h-7 w-12 rounded-full border transition-colors relative shrink-0 cursor-pointer ${
        checked ? activeClass : 'bg-white/10 border-white/20'
      }`}
    >
      <span
        className={`block h-[22px] w-[22px] rounded-full bg-white shadow-sm transition-all duration-200 ${
          checked ? 'translate-x-[2px]' : '-translate-x-[22px]'
        }`}
      />
    </button>
  )
}

export default function SettingsTab() {
  const { settings } = useSettings()
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (settings && !form) {
      setForm({
        restaurantName: settings.restaurantName || '',
        tagline: settings.tagline || '',
        isOpen: settings.isOpen !== false,
        tempClose: Boolean(settings.tempClose),
        autoSchedule: settings.autoSchedule !== false,
        openTime: settings.openTime || '11:00',
        closeTime: settings.closeTime || '01:00',
        deliveryFee: String(settings.deliveryFee ?? 0),
        minOrder: String(settings.minOrder ?? 0),
        deliveryTime: settings.deliveryTime || '',
        pickupTime: settings.pickupTime || '',
        deliveryNote: settings.deliveryNote || '',
        address: settings.address || '',
        closedMessage: settings.closedMessage || '',
        phones: [...(settings.phones || [])],
        whatsapp: [...(settings.whatsapp || [])],
      })
    }
  }, [settings, form])

  if (!form) {
    return (
      <div className="pt-10 text-center text-white/35">
        <Loader2 className="animate-spin mx-auto" size={22} />
      </div>
    )
  }

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))
  const setArr = (k, i, v) => setForm((p) => {
    const arr = [...(p[k] || [])]
    arr[i] = v
    return { ...p, [k]: arr }
  })

  const save = async () => {
    setSaving(true)
    setErr('')
    setMsg('')
    try {
      await db.updateShared('settings', 'site', {
        restaurantName: form.restaurantName.trim(),
        tagline: form.tagline.trim(),
        isOpen: Boolean(form.isOpen),
        tempClose: Boolean(form.tempClose),
        autoSchedule: form.autoSchedule !== false,
        openTime: String(form.openTime || '11:00').trim(),
        closeTime: String(form.closeTime || '01:00').trim(),
        deliveryFee: Number(form.deliveryFee) || 0,
        minOrder: Number(form.minOrder) || 0,
        deliveryTime: form.deliveryTime.trim(),
        pickupTime: form.pickupTime.trim(),
        deliveryNote: form.deliveryNote.trim(),
        address: form.address.trim(),
        closedMessage: form.closedMessage.trim(),
        phones: form.phones.map((p) => String(p).trim()).filter(Boolean),
        whatsapp: form.whatsapp.map((p) => String(p).replace(/\D/g, '')).filter(Boolean),
      })
      setMsg('تم حفظ الإعدادات')
      setTimeout(() => setMsg(''), 2500)
    } catch (e) {
      setErr(e?.say || 'تعذر الحفظ — تأكد من تسجيل دخول حساب المطعم')
    } finally {
      setSaving(false)
    }
  }

  const isManuallyOpen = Boolean(form.isOpen)
  const isTempClosed = Boolean(form.tempClose)
  const autoScheduleEnabled = form.autoSchedule !== false

  return (
    <div className="space-y-3">
      {/* حالة المطعم: زرين رزينين تحت بعض */}
      <div className="panel p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Store size={16} className="text-primary shrink-0" />
            <div className="min-w-0">
              <div className="text-[13px] font-bold">حالة المطعم (فتح / إغلاق)</div>
              <div className="text-[10.5px] text-white/45 truncate">
                {isManuallyOpen ? 'المطعم مفتوح للعمل' : 'المطعم مغلق'}
              </div>
            </div>
          </div>
          <ToggleSwitch
            checked={isManuallyOpen}
            onChange={(val) => set('isOpen', val)}
            label="حالة المطعم"
          />
        </div>

        <div className="h-px bg-white/10" />

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Flame size={16} className="text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[13px] font-bold">إغلاق مؤقت / وقت الذروة</div>
              <div className="text-[10.5px] text-white/45 truncate">
                {isTempClosed ? 'مفعّل — إيقاف مؤقت للطلبات وقت الذروة' : 'غير مفعّل'}
              </div>
            </div>
          </div>
          <ToggleSwitch
            checked={isTempClosed}
            onChange={(val) => set('tempClose', val)}
            label="إغلاق مؤقت أو وقت الذروة"
            activeClass="bg-amber-500/80 border-amber-400"
          />
        </div>
      </div>

      <div className="panel p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-primary" />
            <div>
              <div className="text-[12.5px] font-bold text-white/75">مواعيد الفتح والإغلاق التلقائية</div>
              <div className="text-[10.5px] text-white/40">يدعم الفترات الممتدة لبعد منتصف الليل (مثل 11:00 إلى 01:00)</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                autoSchedule: true,
                openTime: '11:00',
                closeTime: '01:00',
              }))
            }
            className="rounded-full border border-primary/40 bg-primary/15 px-3 py-1 text-[11px] font-bold text-primary hover:bg-primary/25"
          >
            ضبط 11 ص – 1 ص
          </button>
        </div>

        <label className="flex items-center gap-2 text-[12px] text-white/80 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={autoScheduleEnabled}
            onChange={(e) => set('autoSchedule', e.target.checked)}
            className="h-4 w-4 accent-amber-400"
          />
          تفعيل الفتح والإغلاق التلقائي حسب المواعيد المحددة
        </label>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10.5px] text-white/40 mb-1 block">وقت الفتح</label>
            <input
              type="time"
              className="field"
              value={form.openTime || '11:00'}
              onChange={(e) => set('openTime', e.target.value)}
            />
          </div>
          <div>
            <label className="text-[10.5px] text-white/40 mb-1 block">وقت الإغلاق</label>
            <input
              type="time"
              className="field"
              value={form.closeTime || '01:00'}
              onChange={(e) => set('closeTime', e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="panel p-3.5 space-y-2.5">
        <div className="text-[12px] font-bold text-white/55">بيانات المطعم</div>
        <input className="field" value={form.restaurantName} onChange={(e) => set('restaurantName', e.target.value)} placeholder="اسم المطعم" />
        <input className="field" value={form.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="وصف قصير" />
        <input className="field" value={form.address} onChange={(e) => set('address', e.target.value)} placeholder="العنوان" />
        <textarea className="field" rows={2} value={form.closedMessage} onChange={(e) => set('closedMessage', e.target.value)} placeholder="رسالة تظهر للعميل عند الإغلاق" />
      </div>

      <div className="panel p-3.5 space-y-2.5">
        <div className="text-[12px] font-bold text-white/55">التوصيل والاستلام</div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10.5px] text-white/40 mb-1 block">رسوم التوصيل (ر.س)</label>
            <input className="field" value={form.deliveryFee} inputMode="decimal" onChange={(e) => set('deliveryFee', e.target.value)} />
            <span className="text-[10px] text-white/30">{money(Number(form.deliveryFee) || 0)}</span>
          </div>
          <div>
            <label className="text-[10.5px] text-white/40 mb-1 block">أقل مبلغ للطلب (ر.س)</label>
            <input className="field" value={form.minOrder} inputMode="decimal" onChange={(e) => set('minOrder', e.target.value)} />
            <span className="text-[10px] text-white/30">0 = بدون حد أدنى</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input className="field" value={form.deliveryTime} onChange={(e) => set('deliveryTime', e.target.value)} placeholder="مدة التوصيل" />
          <input className="field" value={form.pickupTime} onChange={(e) => set('pickupTime', e.target.value)} placeholder="مدة الاستلام" />
        </div>
        <input className="field" value={form.deliveryNote} onChange={(e) => set('deliveryNote', e.target.value)} placeholder="ملاحظة التوصيل تظهر في السلة" />
      </div>

      <div className="panel p-3.5 space-y-2">
        <div className="text-[12px] font-bold text-white/55">أرقام التواصل</div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid grid-cols-2 gap-2">
            <input className="field" value={form.phones[i] || ''} onChange={(e) => setArr('phones', i, e.target.value)} placeholder={`جوال ${i + 1}`} />
            <input className="field" value={form.whatsapp[i] || ''} onChange={(e) => setArr('whatsapp', i, e.target.value)} placeholder="واتساب دولي 966…" dir="ltr" />
          </div>
        ))}
        <p className="text-[10px] text-white/30">رقم الواتساب بالصيغة الدولية بدون + مثال: 966538496663</p>
      </div>

      {err && <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{err}</div>}
      {msg && <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-200 flex items-center gap-1.5"><Check size={13} /> {msg}</div>}

      <button type="button" onClick={save} disabled={saving} className="btn-gold w-full py-3 text-[14px] flex items-center justify-center gap-2">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} حفظ الإعدادات
      </button>
    </div>
  )
}
