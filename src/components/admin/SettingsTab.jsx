// SettingsTab.jsx
import { useEffect, useState } from 'react'
import { Loader2, Check, Store, Clock, Flame, Calculator, Tag, Truck } from 'lucide-react'
import { db } from '../../lib/db'
import { useSettings } from '../../hooks/useSite'
import { money } from '../../constants'

export const BUFFET_STORAGE_KEY = 'bait_alfakhama_buffet_config_v1'
export const DELIVERY_FEE_TOGGLE_KEY = 'fakhama_delivery_fee_enabled_v1'
export const LOCAL_SETTINGS_STORAGE_KEY = 'fakhama_local_settings_v1'
export const PRIMARY_DELIVERY_WHATSAPP = '966558507929'
export const RESTAURANT_WHATSAPP = '966539747778'
export const PRIMARY_CONTACT_PHONE = '0558507929'
export const RESTAURANT_CONTACT_PHONE = '0539747778'

const BLOCKED_NUMBERS = new Set([
  '0538496663',
  '966538496663',
  '0539737778',
  '966539737778',
  '0558286866',
  '966558286866',
])

export const DEFAULT_BUFFET_CONFIG = {
  marketPromoEnabled: true,
  marketPromoLabel: 'عرض حصري وتنافسي',
  tiers: [
    { guests: 20, label: '20 ضيف', regularPerGuest: 100, marketOfferPerGuest: 90 },
    { guests: 50, label: '50 ضيف', regularPerGuest: 90, marketOfferPerGuest: 75 },
    { guests: 100, label: '100 ضيف', regularPerGuest: 80, marketOfferPerGuest: 65 },
    { guests: 150, label: '150 ضيف', regularPerGuest: 75, marketOfferPerGuest: 60 },
    { guests: 200, label: '200 ضيف', regularPerGuest: 70, marketOfferPerGuest: 55 },
    { guests: 250, label: '250 ضيف', regularPerGuest: 65, marketOfferPerGuest: 52 },
    { guests: 300, label: '300 ضيف', regularPerGuest: 60, marketOfferPerGuest: 50 },
  ],
  openBuffetNotes:
    'أطباق رئيسية متنوعة من اللحوم والدجاج مع رز مندي/بشاور/عسيري/مثلوثة، مقبلات وسلطات وإيدامات وحلى وسخانات، وتُعتمد التفاصيل النهائية بالاتفاق.',
}

function readLocalDeliveryFeeEnabled(fallbackVal) {
  try {
    const saved = localStorage.getItem(DELIVERY_FEE_TOGGLE_KEY)
    if (saved === '1') return true
    if (saved === '0') return false
  } catch {
    // ignore storage errors
  }
  return Boolean(fallbackVal)
}

function writeLocalDeliveryFeeEnabled(enabled) {
  try {
    localStorage.setItem(DELIVERY_FEE_TOGGLE_KEY, enabled ? '1' : '0')
    window.dispatchEvent(new Event('storage'))
  } catch {
    // ignore storage errors
  }
}

function readLocalSettingsCache() {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeLocalSettingsCache(patch) {
  try {
    const prev = readLocalSettingsCache()
    const next = { ...prev, ...patch }
    localStorage.setItem(LOCAL_SETTINGS_STORAGE_KEY, JSON.stringify(next))
    window.dispatchEvent(new Event('storage'))
  } catch {
    // ignore storage errors
  }
}

function normalizePhoneDigits(val) {
  const digits = String(val || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('966') && digits.length === 12) {
    return '0' + digits.slice(3)
  }
  return digits
}

function sanitizePhoneList(rawList) {
  const list = Array.isArray(rawList) ? rawList : []
  const cleaned = list
    .map((p) => {
      const raw = String(p || '').trim()
      const digits = raw.replace(/\D/g, '')
      const norm = normalizePhoneDigits(raw)
      if (digits === '0539737778' || norm === '0539737778') {
        return RESTAURANT_CONTACT_PHONE
      }
      return raw
    })
    .filter((str) => {
      const digits = str.replace(/\D/g, '')
      const norm = normalizeDigits(str)
      if (!digits) return false
      if (BLOCKED_NUMBERS.has(digits) || BLOCKED_NUMBERS.has(norm)) return false
      return true
    })

  const unique = Array.from(new Set(cleaned))
  return unique.length > 0 ? unique : [PRIMARY_CONTACT_PHONE, RESTAURANT_CONTACT_PHONE]
}

function sanitizeWhatsappList(rawList) {
  const list = Array.isArray(rawList) ? rawList : []
  const cleaned = list
    .map((w) => {
      const digits = String(w || '').replace(/\D/g, '')
      if (digits === '966539737778' || digits === '0539737778') {
        return RESTAURANT_WHATSAPP
      }
      return digits
    })
    .filter((num) => {
      if (!num) return false
      const norm = normalizeDigits(num)
      if (BLOCKED_NUMBERS.has(num) || BLOCKED_NUMBERS.has(norm)) return false
      return true
    })

  const unique = Array.from(new Set(cleaned))
  return unique.length > 0 ? unique : [PRIMARY_DELIVERY_WHATSAPP, RESTAURANT_WHATSAPP]
}

export function normalizeBuffetConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}
  const incomingTiers = Array.isArray(src.tiers) ? src.tiers : []

  const tiers = DEFAULT_BUFFET_CONFIG.tiers.map((defTier) => {
    const found = incomingTiers.find((t) => Number(t?.guests) === defTier.guests)
    const reg = Number(found?.regularPerGuest)
    const offer = Number(found?.marketOfferPerGuest)
    return {
      guests: defTier.guests,
      label: defTier.label,
      regularPerGuest: Number.isFinite(reg) && reg >= 0 ? reg : defTier.regularPerGuest,
      marketOfferPerGuest:
        Number.isFinite(offer) && offer >= 0 ? offer : defTier.marketOfferPerGuest,
    }
  })

  return {
    marketPromoEnabled:
      src.marketPromoEnabled !== undefined
        ? Boolean(src.marketPromoEnabled)
        : DEFAULT_BUFFET_CONFIG.marketPromoEnabled,
    marketPromoLabel:
      typeof src.marketPromoLabel === 'string' && src.marketPromoLabel.trim()
        ? src.marketPromoLabel.trim()
        : DEFAULT_BUFFET_CONFIG.marketPromoLabel,
    tiers,
    openBuffetNotes:
      typeof src.openBuffetNotes === 'string' && src.openBuffetNotes.trim()
        ? src.openBuffetNotes.trim()
        : DEFAULT_BUFFET_CONFIG.openBuffetNotes,
  }
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  activeClass = 'bg-emerald-500/80 border-emerald-400',
}) {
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
      let localFallback = null
      try {
        const rawLocal = localStorage.getItem(BUFFET_STORAGE_KEY)
        if (rawLocal) localFallback = JSON.parse(rawLocal)
      } catch {
        localFallback = null
      }

      const initialBuffet = settings.buffetConfig
        ? normalizeBuffetConfig(settings.buffetConfig)
        : normalizeBuffetConfig(localFallback)

      const initialFeeEnabled = readLocalDeliveryFeeEnabled(settings.deliveryFeeEnabled)
      const safePhones = sanitizePhoneList(settings.phones)
      const safeWhatsapp = sanitizeWhatsappList(settings.whatsapp)

      setForm({
        restaurantName: settings.restaurantName || '',
        tagline: settings.tagline || '',
        isOpen: settings.isOpen !== false,
        tempClose: Boolean(settings.tempClose),
        autoSchedule: settings.autoSchedule !== false,
        openTime: settings.openTime || '11:00',
        closeTime: settings.closeTime || '01:00',
        deliveryFeeEnabled: initialFeeEnabled,
        deliveryFee: String(settings.deliveryFee ?? 0),
        minOrder: String(settings.minOrder ?? 0),
        deliveryTime: settings.deliveryTime || '',
        pickupTime: settings.pickupTime || '',
        deliveryNote: settings.deliveryNote || '',
        address: settings.address || '',
        closedMessage: settings.closedMessage || '',
        phones: [
          safePhones[0] || PRIMARY_CONTACT_PHONE,
          safePhones[1] || RESTAURANT_CONTACT_PHONE,
          safePhones[2] || '',
        ],
        whatsapp: [
          safeWhatsapp[0] || PRIMARY_DELIVERY_WHATSAPP,
          safeWhatsapp[1] || RESTAURANT_WHATSAPP,
          '',
        ],
        buffetConfig: initialBuffet,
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
  const setArr = (k, i, v) =>
    setForm((p) => {
      const arr = [...(p[k] || [])]
      arr[i] = v
      return { ...p, [k]: arr }
    })

  const setBuffetField = (k, v) =>
    setForm((p) => ({
      ...p,
      buffetConfig: {
        ...normalizeBuffetConfig(p.buffetConfig),
        [k]: v,
      },
    }))

  const setTierPrice = (guests, field, rawVal) =>
    setForm((p) => {
      const cfg = normalizeBuffetConfig(p.buffetConfig)
      const nextTiers = cfg.tiers.map((t) =>
        t.guests === guests ? { ...t, [field]: rawVal } : t
      )
      return {
        ...p,
        buffetConfig: {
          ...cfg,
          tiers: nextTiers,
        },
      }
    })

  const handleToggleDeliveryFee = (nextVal) => {
    set('deliveryFeeEnabled', Boolean(nextVal))
    writeLocalDeliveryFeeEnabled(Boolean(nextVal))
  }

  const save = async () => {
    setSaving(true)
    setErr('')
    setMsg('')
    try {
      const normalizedBuffet = normalizeBuffetConfig(form.buffetConfig)
      const cleanBuffet = {
        ...normalizedBuffet,
        tiers: normalizedBuffet.tiers.map((t) => ({
          guests: t.guests,
          label: t.label,
          regularPerGuest: Math.max(0, Number(t.regularPerGuest) || 0),
          marketOfferPerGuest: Math.max(0, Number(t.marketOfferPerGuest) || 0),
        })),
      }

      const finalPhones = sanitizePhoneList(form.phones)
      const finalWhatsapp = sanitizeWhatsappList(form.whatsapp)

      try {
        localStorage.setItem(BUFFET_STORAGE_KEY, JSON.stringify(cleanBuffet))
      } catch {
        // ignore storage errors
      }
      writeLocalDeliveryFeeEnabled(Boolean(form.deliveryFeeEnabled))

      const payload = {
        restaurantName: form.restaurantName.trim(),
        tagline: form.tagline.trim(),
        isOpen: Boolean(form.isOpen),
        tempClose: Boolean(form.tempClose),
        autoSchedule: form.autoSchedule !== false,
        openTime: String(form.openTime || '11:00').trim(),
        closeTime: String(form.closeTime || '01:00').trim(),
        deliveryFeeEnabled: Boolean(form.deliveryFeeEnabled),
        deliveryFee: Number(form.deliveryFee) || 0,
        minOrder: Number(form.minOrder) || 0,
        deliveryTime: form.deliveryTime.trim(),
        pickupTime: form.pickupTime.trim(),
        deliveryNote: form.deliveryNote.trim(),
        address: form.address.trim(),
        closedMessage: form.closedMessage.trim(),
        phones: finalPhones,
        whatsapp: finalWhatsapp,
        buffetConfig: cleanBuffet,
      }

      writeLocalSettingsCache(payload)
      await db.updateShared('settings', 'site', payload)

      setForm((p) => ({
        ...p,
        phones: [
          finalPhones[0] || PRIMARY_CONTACT_PHONE,
          finalPhones[1] || RESTAURANT_CONTACT_PHONE,
          finalPhones[2] || '',
        ],
        whatsapp: [
          finalWhatsapp[0] || PRIMARY_DELIVERY_WHATSAPP,
          finalWhatsapp[1] || RESTAURANT_WHATSAPP,
          '',
        ],
        buffetConfig: cleanBuffet,
      }))
      setMsg('تم حفظ الإعدادات وتحديث أرقام التواصل')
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
  const isDeliveryFeeOpen = Boolean(form.deliveryFeeEnabled)
  const buffetCfg = normalizeBuffetConfig(form.buffetConfig)
  const promoEnabled = Boolean(buffetCfg.marketPromoEnabled)

  return (
    <div className="space-y-3">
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

      {/* إعدادات البوفيهات والولائم وحاسبة السوق */}
      <div className="panel p-3.5 space-y-3 border border-primary/30">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Calculator size={17} className="text-primary shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-black text-amber-300">حاسبة البوفيهات وأسعار العروض</div>
              <div className="text-[10.5px] text-white/50">
                تحكم في فتح/قفل السعر التنافسي وتعديل أسعار كل باقة
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBuffetField('marketPromoEnabled', !promoEnabled)}
            className={`rounded-xl border px-3.5 py-2 text-[12px] font-black transition cursor-pointer active:scale-95 ${
              promoEnabled
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                : 'border-rose-400/60 bg-rose-500/20 text-rose-200'
            }`}
          >
            {promoEnabled
              ? 'السعر التنافسي: مفتوح (اضغط للقفل)'
              : 'السعر التنافسي: مقفول (اضغط للفتح)'}
          </button>
        </div>

        <div>
          <label className="text-[10.5px] text-white/45 mb-1 flex items-center gap-1">
            <Tag size={11} className="text-primary" />
            <span>مسمى العرض التنافسي (يظهر للعميل عند الفتح)</span>
          </label>
          <input
            className="field"
            value={buffetCfg.marketPromoLabel}
            onChange={(e) => setBuffetField('marketPromoLabel', e.target.value)}
            placeholder="مثال: عرض حصري وتنافسي"
          />
        </div>

        <div className="space-y-2">
          <div className="text-[12px] font-bold text-white/80">تعديل أسعار الفرد حسب الباقة (ر.س)</div>
          {buffetCfg.tiers.map((tier) => {
            const regNum = Math.max(0, Number(tier.regularPerGuest) || 0)
            const offerNum = Math.max(0, Number(tier.marketOfferPerGuest) || 0)
            const activePerGuest = promoEnabled && offerNum < regNum ? offerNum : regNum
            return (
              <div
                key={tier.guests}
                className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between text-[12px] font-extrabold text-white">
                  <span>{tier.label}</span>
                  <span className="text-[11px] text-amber-300 tabular-nums">
                    الإجمالي الحالي: {money(activePerGuest * tier.guests)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-white/50 mb-0.5 block">السعر الأساسي للفرد</label>
                    <input
                      type="number"
                      min="0"
                      className="field"
                      inputMode="decimal"
                      value={tier.regularPerGuest}
                      onChange={(e) => setTierPrice(tier.guests, 'regularPerGuest', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-emerald-300/85 mb-0.5 block">السعر التنافسي للفرد</label>
                    <input
                      type="number"
                      min="0"
                      className="field"
                      inputMode="decimal"
                      value={tier.marketOfferPerGuest}
                      onChange={(e) =>
                        setTierPrice(tier.guests, 'marketOfferPerGuest', e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="pt-1">
          <label className="text-[10.5px] text-white/45 mb-1 block">
            وصف التصور المبدئي للبوفيه
          </label>
          <textarea
            className="field"
            rows={2}
            value={buffetCfg.openBuffetNotes}
            onChange={(e) => setBuffetField('openBuffetNotes', e.target.value)}
          />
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

        <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Truck size={16} className="text-primary shrink-0" />
            <div className="min-w-0">
              <div className="text-[12.5px] font-bold">رسوم التوصيل (فتح / إغلاق)</div>
              <div className="text-[10.5px] text-white/45 truncate">
                {isDeliveryFeeOpen
                  ? 'مفتوحة — تُحسب رسوم التوصيل للعميل'
                  : 'مقفولة — التوصيل مجاني (0 ر.س)'}
              </div>
            </div>
          </div>
          <ToggleSwitch
            checked={isDeliveryFeeOpen}
            onChange={handleToggleDeliveryFee}
            label="فتح أو إغلاق رسوم التوصيل"
          />
        </div>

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
        <div className="text-[12px] font-bold text-white/55">أرقام التواصل والواتساب</div>
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid grid-cols-2 gap-2">
            <input className="field" value={form.phones[i] || ''} onChange={(e) => setArr('phones', i, e.target.value)} placeholder={i === 0 ? `جوال ${PRIMARY_CONTACT_PHONE}` : i === 1 ? `جوال المطعم ${RESTAURANT_CONTACT_PHONE}` : `جوال ${i + 1}`} />
            <input className="field" value={form.whatsapp[i] || ''} onChange={(e) => setArr('whatsapp', i, e.target.value)} placeholder={i === 0 ? `واتساب التوصيل ${PRIMARY_DELIVERY_WHATSAPP}` : i === 1 ? `واتساب المطعم ${RESTAURANT_WHATSAPP}` : 'واتساب إضافي'} dir="ltr" />
          </div>
        ))}
        <p className="text-[10px] text-white/30">الأرقام المعتمدة: {PRIMARY_CONTACT_PHONE} و {RESTAURANT_CONTACT_PHONE} (واتساب: {PRIMARY_DELIVERY_WHATSAPP}).</p>
      </div>

      {err && <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{err}</div>}
      {msg && <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-200 flex items-center gap-1.5"><Check size={13} /> {msg}</div>}

      <button type="button" onClick={save} disabled={saving} className="btn-gold w-full py-3 text-[14px] flex items-center justify-center gap-2">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} حفظ الإعدادات
      </button>
    </div>
  )
                         }
