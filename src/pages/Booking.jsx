import { useEffect, useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Sparkles, MessageCircle, CheckCircle2, Users, CalendarDays, Crown, UtensilsCrossed } from 'lucide-react'
import { share } from '../lib/share'
import { auth } from '../lib/auth'
import { db } from '../lib/db'
import { useSettings } from '../hooks/useSite'
import { BRAND } from '../constants'

const TYPES = [
  {
    key: 'buffet',
    label: 'بوفيه مفتوح',
    icon: UtensilsCrossed,
    hint: 'تشكيلة متكاملة من المشويات، الأطباق الرئيسية، الإيدامات، السلطات، والحلويات مع التجهيز الكامل',
    quickTags: ['بوفيه مناسبة عائلية', 'بوفيه حفل زواج / ملكة', 'بوفيه وليمة عمل / ضيوف', 'تجهيز مع سخانات وطاقم خدمة'],
  },
  {
    key: 'royal',
    label: 'سفر ملكية',
    icon: Crown,
    hint: 'تيس كامل أو نص تيس (مندي / حنيذ / مظبي) مع الرز الفاخر، الإيدامات، السلطات، والمقبلات',
    quickTags: ['تيس كامل مندي', 'تيس كامل حنيذ', 'نص تيس مع الرز والإيدامات', 'سفرة ملكية متكاملة للولائم'],
  },
]

function normalizePhone(raw) {
  let d = String(raw || '').replace(/[^\d]/g, '')
  if (d.startsWith('966')) d = `0${d.slice(3)}`
  return d
}

export default function Booking() {
  const [params] = useSearchParams()
  const { settings } = useSettings()
  const paramType = params.get('type') === 'royal' ? 'royal' : 'buffet'

  const [type, setType] = useState(paramType)
  const [name, setName] = useState(() => {
    try { return auth.getCurrentUser()?.displayName || '' } catch { return '' }
  })
  const [phone, setPhone] = useState('')
  const [guests, setGuests] = useState('')
  const [date, setDate] = useState('')
  const [place, setPlace] = useState('')
  const [notes, setNotes] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setType(paramType)
  }, [paramType])

  useEffect(() => {
    let active = true
    let u = null
    try { u = auth.getCurrentUser() } catch { u = null }
    if (!u?.id) return
    const customerId = `cust_${String(u.id).replace(/[^a-zA-Z0-9_-]/g, '_')}`
    db.getShared('customers', customerId)
      .then((existing) => {
        if (!active || !existing) return
        if (existing.name) setName((prev) => prev.trim() ? prev : existing.name)
        if (existing.phone) setPhone((prev) => prev.trim() ? prev : existing.phone)
        if (existing.district) setPlace((prev) => prev.trim() ? prev : existing.district)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const numbers = Array.isArray(settings?.whatsapp) ? settings.whatsapp : []
  const brandName = settings?.restaurantName || BRAND.name
  const activeType = TYPES.find((x) => x.key === type) || TYPES[0]
  const todayIso = new Date().toISOString().split('T')[0]

  const appendTag = (tag) => {
    setNotes((prev) => {
      const clean = prev.trim()
      if (!clean) return tag
      if (clean.includes(tag)) return clean
      return `${clean} • ${tag}`
    })
  }

  const buildText = () => {
    const t = activeType.label
    return [
      `*استفسار ${t} — ${brandName}*`,
      `النوع: ${t}`,
      name.trim() ? `الاسم: ${name.trim()}` : '',
      phone.trim() ? `الجوال: ${normalizePhone(phone) || phone.trim()}` : '',
      guests.trim() ? `عدد الضيوف التقريبي: ${guests.trim()}` : '',
      date ? `تاريخ المناسبة: ${date}` : '',
      place.trim() ? `الموقع / الحي: ${place.trim()}` : '',
      notes.trim() ? `تفاصيل وملاحظات: ${notes.trim()}` : '',
    ].filter(Boolean).join('\n')
  }

  const submit = (targetIndex = 0) => {
    setError('')
    const cleanPhone = normalizePhone(phone)
    if (!name.trim()) return setError('الرجاء كتابة الاسم')
    if (!/^05\d{8}$/.test(cleanPhone)) return setError('رقم الجوال غير صحيح — اكتبه بصيغة 05xxxxxxxx')
    const num = numbers[targetIndex] || numbers[0]
    if (!num) return setError('لا يوجد رقم واتساب مضبوط حاليًا، تواصل معنا هاتفيًا.')

    share.whatsappOrder({
      phone: num,
      text: buildText(),
      collection: 'bookings',
      record: {
        kind: type,
        kindLabel: activeType.label,
        name: name.trim(),
        phone: cleanPhone,
        guests: guests.trim(),
        eventDate: date,
        place: place.trim(),
        notes: notes.trim(),
        status: 'جديد',
      },
    })
    setSent(true)
  }

  return (
    <div className="max-w-2xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <div className="panel p-4 relative overflow-hidden">
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 h-32 w-32 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[10.5px] font-bold text-primary">
            <Sparkles size={12} /> قسم الحفلات والمناسبات الخارجية
          </div>
          <h1 className="font-display gold-text text-2xl md:text-3xl mt-2 leading-tight">
            البوفيهات المفتوحة والسفر الملكية
          </h1>
          <p className="text-[12.5px] text-white/55 mt-1.5 leading-relaxed">
            جهّز تفاصيل مناسبتك أو وليمتك وسيتواصل معك مسؤول الحفلات والمناسبات في بيت الفخامة لتأكيد الأصناف والأسعار.
          </p>
        </div>
      </div>

      {sent ? (
        <div className="panel p-5 mt-3 text-center">
          <CheckCircle2 className="mx-auto text-emerald-300" size={36} />
          <h2 className="font-display gold-text text-xl mt-2">تم تجهيز استفسارك بنجاح</h2>
          <p className="text-[12.5px] text-white/55 mt-1.5 leading-relaxed">
            فتحنا لك واتساب المطعم مع تفاصيل المناسبة — اضغط إرسال داخل واتساب ليصلنا طلبك مباشرة.
            إن لم يفتح واتساب تلقائيًا، استخدم الأزرار بالأسفل.
          </p>
          <div className="space-y-2 mt-4">
            {numbers.map((n, i) => (
              <button
                key={n}
                type="button"
                onClick={() => share.whatsapp(n, buildText())}
                className={i === 0
                  ? 'btn-gold w-full py-2.5 text-[13px] flex items-center justify-center gap-2'
                  : 'btn-ghost w-full py-2.5 text-[13px] font-bold flex items-center justify-center gap-2'}
              >
                <MessageCircle size={15} /> إرسال إلى واتساب {numbers.length > 1 ? `(${i + 1})` : 'المطعم'}
                <span className="opacity-65 text-[11px]" dir="ltr">{n}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-[12px] text-white/45 mt-4 hover:text-primary"
          >
            تعديل بيانات الاستفسار
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
            {TYPES.map((t) => {
              const Icon = t.icon
              const active = type === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setType(t.key)}
                  className={`panel p-3.5 text-right transition ${
                    active ? 'border-primary/70 bg-primary/10' : 'hover:border-primary/35'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`h-7 w-7 grid place-items-center rounded-lg border ${
                      active ? 'border-primary/50 bg-primary/15 text-primary' : 'border-white/10 bg-white/[0.04] text-white/50'
                    }`}>
                      <Icon size={15} />
                    </span>
                    <span className={`text-[14px] font-bold ${active ? 'text-primary' : ''}`}>{t.label}</span>
                  </div>
                  <div className="text-[11px] text-white/45 mt-1.5 leading-snug">{t.hint}</div>
                </button>
              )
            })}
          </div>

          <div className="panel p-3.5 mt-3 space-y-2.5">
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم الكامل" />
            <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم الجوال (05xxxxxxxx)" inputMode="tel" />
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Users size={14} className="absolute top-3.5 right-3 text-white/30 pointer-events-none" />
                <input className="field pr-8" value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="عدد الضيوف" inputMode="numeric" />
              </div>
              <div className="relative">
                <CalendarDays size={14} className="absolute top-3.5 right-3 text-white/30 pointer-events-none" />
                <input type="date" min={todayIso} className="field pr-8" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
            <input className="field" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="الموقع أو الحي" />

            {/* خيارات سريعة لإضافتها للتفاصيل بضغطة */}
            <div className="pt-1">
              <div className="text-[11px] text-white/45 mb-1.5">إضافات سريعة للتفاصيل:</div>
              <div className="flex flex-wrap gap-1.5">
                {activeType.quickTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => appendTag(tag)}
                    className="rounded-full border border-primary/30 bg-primary/8 px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary/15"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              className="field"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="تفاصيل المناسبة، الأصناف المطلوبة، وقت التقديم، أو أي ملاحظات أخرى"
            />
          </div>

          {error && (
            <p className="mt-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200">{error}</p>
          )}

          <button type="button" onClick={() => submit(0)} className="btn-gold w-full py-3.5 mt-3 text-[15px] flex items-center justify-center gap-2">
            <MessageCircle size={17} /> إرسال الاستفسار عبر واتساب
          </button>
          <p className="text-center text-[10.5px] text-white/35 mt-2">
            سيتم تسجيل استفسارك لدى المطعم وفتح واتساب مباشرة للتواصل السريع.
          </p>
        </>
      )}

      <Link to="/" className="block text-center text-[12px] text-white/45 mt-4 hover:text-primary">
        الرجوع للمنيو
      </Link>
    </div>
  )
}
