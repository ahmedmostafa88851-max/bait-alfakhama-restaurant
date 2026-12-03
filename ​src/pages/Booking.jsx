import { useState } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Sparkles, MessageCircle, CheckCircle2, Users, CalendarDays } from 'lucide-react'
import { share } from '../lib/share'
import { useSettings } from '../hooks/useSite'
import { BRAND } from '../constants'

const TYPES = [
  { key: 'buffet', label: 'بوفيه مفتوح', hint: 'تشكيلة كاملة من الدجاج واللحوم والإيدامات والسلطات والحلويات' },
  { key: 'royal', label: 'سفر ملكية', hint: 'تيس كامل أو نص تيس مندي / حنيذ مع الرز والإيدامات والسلطات' },
]

export default function Booking() {
  const [params] = useSearchParams()
  const { settings } = useSettings()
  const [type, setType] = useState(params.get('type') === 'royal' ? 'royal' : 'buffet')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [guests, setGuests] = useState('')
  const [date, setDate] = useState('')
  const [place, setPlace] = useState('')
  const [notes, setNotes] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const numbers = Array.isArray(settings?.whatsapp) ? settings.whatsapp : []
  const brandName = settings?.restaurantName || BRAND.name

  const buildText = () => {
    const t = TYPES.find((x) => x.key === type)?.label || ''
    return [
      `*استفسار ${t} — ${brandName}*`,
      `النوع: ${t}`,
      name.trim() ? `الاسم: ${name.trim()}` : '',
      phone.trim() ? `الجوال: ${phone.trim()}` : '',
      guests.trim() ? `عدد الضيوف: ${guests.trim()}` : '',
      date ? `التاريخ المطلوب: ${date}` : '',
      place.trim() ? `الموقع / الحي: ${place.trim()}` : '',
      notes.trim() ? `ملاحظات: ${notes.trim()}` : '',
    ].filter(Boolean).join('\n')
  }

  const submit = (targetIndex = 0) => {
    setError('')
    if (!name.trim()) return setError('الرجاء كتابة الاسم')
    if (String(phone).replace(/\D/g, '').length < 9) return setError('الرجاء كتابة رقم جوال صحيح')
    const num = numbers[targetIndex] || numbers[0]
    if (!num) return setError('لا يوجد رقم واتساب مضبوط حاليًا، تواصل معنا هاتفيًا.')

    share.whatsappOrder({
      phone: num,
      text: buildText(),
      collection: 'bookings',
      record: {
        kind: type,
        kindLabel: TYPES.find((x) => x.key === type)?.label,
        name: name.trim(),
        phone: String(phone).trim(),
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
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 h-32 w-32 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[10.5px] font-bold text-primary">
            <Sparkles size={12} /> خدمات المناسبات
          </div>
          <h1 className="font-display gold-text text-2xl md:text-3xl mt-2 leading-tight">البوفيهات المفتوحة والسفر الملكية</h1>
          <p className="text-[12.5px] text-white/50 mt-1.5 leading-relaxed">
            جهّز استفسارك أو حجزك لولائمك ومناسباتك — سيتواصل معك فريق بيت الفخامة لتأكيد التفاصيل والأسعار.
          </p>
        </div>
      </div>

      {sent ? (
        <div className="panel p-5 mt-3 text-center">
          <CheckCircle2 className="mx-auto text-emerald-300" size={36} />
          <h2 className="font-display gold-text text-xl mt-2">تم تجهيز استفسارك</h2>
          <p className="text-[12.5px] text-white/50 mt-1.5 leading-relaxed">
            فتحنا لك واتساب المطعم مع تفاصيل الاستفسار — اضغط إرسال داخل واتساب ليصلنا طلبك.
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
                <MessageCircle size={15} /> إرسال للرقم {i + 1}
                <span className="opacity-60 text-[11px]" dir="ltr">{n}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setSent(false)} className="text-[12px] text-white/40 mt-3 hover:text-primary">
            تعديل الاستفسار
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
            {TYPES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setType(t.key)}
                className={`panel p-3 text-right transition ${type === t.key ? 'border-primary/70 bg-primary/10' : ''}`}
              >
                <div className={`text-[13.5px] font-bold ${type === t.key ? 'text-primary' : ''}`}>{t.label}</div>
                <div className="text-[11px] text-white/40 mt-0.5 leading-snug">{t.hint}</div>
              </button>
            ))}
          </div>

          <div className="panel p-3.5 mt-3 space-y-2.5">
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم" />
            <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="رقم الجوال" inputMode="tel" />
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <Users size={14} className="absolute top-3.5 right-3 text-white/30" />
                <input className="field pr-8" value={guests} onChange={(e) => setGuests(e.target.value)} placeholder="عدد الضيوف" inputMode="numeric" />
              </div>
              <div className="relative">
                <CalendarDays size={14} className="absolute top-3.5 right-3 text-white/30" />
                <input type="date" className="field pr-8" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
            </div>
            <input className="field" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="الموقع أو الحي" />
            <textarea className="field" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="تفاصيل المناسبة، الأصناف المطلوبة، أي ملاحظات أخرى" />
          </div>

          {error && (
            <p className="mt-3 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-200">{error}</p>
          )}

          <button type="button" onClick={() => submit(0)} className="btn-gold w-full py-3.5 mt-3 text-[15px] flex items-center justify-center gap-2">
            <MessageCircle size={17} /> اطلب استفسارًا أو احجز الآن
          </button>
          <p className="text-center text-[10.5px] text-white/30 mt-2">
            سيتم حفظ استفسارك لدى المطعم وفتح واتساب لإرسال التفاصيل.
          </p>
        </>
      )}

      <Link to="/" className="block text-center text-[12px] text-white/40 mt-4 hover:text-primary">
        الرجوع للمنيو
      </Link>
    </div>
  )
}
