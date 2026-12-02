import { useEffect, useState } from 'react'
import { Loader2, Check, Store } from 'lucide-react'
import { db } from '../../lib/db'
import { useSettings } from '../../hooks/useSite'
import { money } from '../../constants'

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
        isOpen: form.isOpen,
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

  return (
    <div className="space-y-3">
      <div className="panel p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Store size={16} className="text-primary" />
            <div>
              <div className="text-[13px] font-bold">حالة المطعم</div>
              <div className="text-[10.5px] text-white/40">{form.isOpen ? 'مفتوح الآن لاستقبال الطلبات' : 'مغلق — يظهر للعميل كإغلاق مؤقت'}</div>
            </div>
          </div>
          <button
            onClick={() => set('isOpen', !form.isOpen)}
            className={`h-7 w-12 rounded-full border transition-colors relative shrink-0 ${
              form.isOpen ? 'bg-emerald-500/80 border-emerald-400' : 'bg-white/10 border-white/20'
            }`}
            aria-label="حالة المطعم"
          >
            <span className={`absolute top-[2px] h-[22px] w-[22px] rounded-full bg-white transition-all ${form.isOpen ? 'left-[2px]' : 'right-[2px]'}`} />
          </button>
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

      <button onClick={save} disabled={saving} className="btn-gold w-full py-3 text-[14px] flex items-center justify-center gap-2">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} حفظ الإعدادات
      </button>
    </div>
  )
}
