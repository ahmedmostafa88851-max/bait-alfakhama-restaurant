import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Minus, Plus, X, Check, UtensilsCrossed, Ruler, ListChecks, PlusCircle, StickyNote, Flame,
} from 'lucide-react'
import {
  money, optionPrice, CATEGORIES, RICE_CHOICES, NO_RICE_CHOICE,
  sideExtrasFor, visibleExtraOptions, FREE_RICE_CATEGORIES,
} from '../constants'
import { useCart } from '../hooks/useCart'

// ارتفاع إطار الصورة في نافذة الصنف — متوسط ومرتب، والصورة كاملة بدون قص
const FRAME = {
  normal: 'h-44 sm:h-56',
  large: 'h-52 sm:h-64',
  wide: 'h-56 sm:h-72',
}

// خيارات الرز الافتراضية — تُستخدم فقط إذا لم يكن للصنف خيارات محفوظة
const riceFallback = (category) => {
  if (category === 'chicken') return RICE_CHOICES
  if (category === 'meat') return [...RICE_CHOICES, NO_RICE_CHOICE]
  return []
}

// أقسام البيع بالكمية: الرز يُختار بأكثر من نوع وكمية (الدجاج واللحوم)
const MULTI_RICE_CATEGORIES = ['chicken', 'meat']

function Section({ icon: Icon, title, hint, children }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.028] p-3 md:p-3.5">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="h-6 w-6 grid place-items-center rounded-lg bg-primary/12 border border-primary/30 text-primary shrink-0">
          <Icon size={13} />
        </span>
        <span className="text-[12.5px] font-extrabold text-white/80">{title}</span>
        {hint && <span className="text-[10.5px] text-white/35 ms-auto text-left leading-tight">{hint}</span>}
      </div>
      {children}
    </section>
  )
}

function NoteText({ note }) {
  if (!note) return null
  if (note === 'لحفظ النعمة') return <span className="text-[12px] font-extrabold text-primary"> ({note})</span>
  return <span className="text-[11px] font-normal text-white/45"> — {note}</span>
}

// صف اختيار مفرد / متعدد بدون كمية (للإضافات)
function PickRow({ active, label, note, price, onSelect, multi }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-right transition ${
        active ? 'border-primary/70 bg-primary/12' : 'border-white/10 bg-white/[0.02] hover:border-primary/35'
      }`}
    >
      <span
        className={`h-[18px] w-[18px] shrink-0 grid place-items-center border ${
          multi ? 'rounded-md' : 'rounded-full'
        } ${active ? 'border-primary bg-primary' : 'border-white/30'}`}
      >
        {active && <Check size={11} className="text-[#1a1407]" strokeWidth={3.5} />}
      </span>
      <span className="flex-1 min-w-0 text-[13.5px] font-bold leading-snug">
        {label}
        <NoteText note={note} />
      </span>
      <span className="shrink-0 text-[12.5px] font-extrabold text-primary">
        {Number(price) > 0 ? `+ ${money(price)}` : 'مجانًا'}
      </span>
    </button>
  )
}

// صف بعدّاد كمية: يُستخدم للأحجام وأنواع الرز (بدون سقف أعلى)
function StepperRow({ label, note, price, qty, onChange, free }) {
  const active = qty > 0
  return (
    <div
      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition ${
        active ? 'border-primary/70 bg-primary/12' : 'border-white/10 bg-white/[0.02]'
      }`}
    >
      <span className="flex-1 min-w-0 text-[13px] font-bold leading-snug">
        {label}
        <NoteText note={note} />
      </span>
      <span className="shrink-0 text-[12px] font-extrabold text-primary">
        {free || !(Number(price) > 0) ? 'مجانًا' : `+ ${money(price)}`}
      </span>
      <div className="flex items-center gap-0.5 shrink-0 rounded-lg border border-white/15 bg-black/40 p-0.5">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, qty - 1))}
          disabled={qty <= 0}
          className="h-7 w-7 grid place-items-center rounded-md text-white/75 hover:bg-white/10 disabled:opacity-30"
          aria-label={`تقليل ${label}`}
        >
          <Minus size={13} />
        </button>
        <span className="min-w-6 text-center text-[13px] font-extrabold tabular-nums">{qty}</span>
        <button
          type="button"
          onClick={() => onChange(qty + 1)}
          className="h-9 w-9 md:h-8 md:w-8 grid place-items-center rounded-md text-[#1a1407] bg-primary hover:brightness-110"
          aria-label={`زيادة ${label}`}
        >
          <Plus size={14} strokeWidth={3} />
        </button>
      </div>
    </div>
  )
}

export default function ItemSheet({ item, onClose, image }) {
  const { add } = useCart()

  const { sizeOpts, choiceOpts, extraOpts } = useMemo(() => {
    const all = (item.options || []).filter((o) => String(o.label || '').trim())
    const size = all.filter((o) => (o.group || 'size') === 'size')
    const choice = all.filter((o) => o.group === 'choice')
    const extra = visibleExtraOptions(item.category, all.filter((o) => o.group === 'extra'))
    // للحوم: يظهر خيار «بدون رز (لحفظ النعمة)» دائمًا مع خيارات الرز
    let choices = choice.length ? choice : riceFallback(item.category)
    if (item.category === 'meat' && !choices.some((o) => o.id === 'rice_none' || String(o.label || '').includes('بدون رز'))) {
      choices = [...choices, NO_RICE_CHOICE]
    }
    return {
      sizeOpts: size.length ? size : [{ id: 'std', label: 'طلب', price: 0 }],
      choiceOpts: choices,
      extraOpts: extra,
    }
  }, [item.options, item.category])

  const multiRice = MULTI_RICE_CATEGORIES.includes(item.category)
  const comboSize = sizeOpts.length > 1
  const riceFree = FREE_RICE_CATEGORIES.includes(item.category)

  // كمية كل حجم — يمكن دمج «حبة + نصف» في نفس الطلب
  const [sizeQty, setSizeQty] = useState(() => (sizeOpts[0] ? { [sizeOpts[0].id]: 1 } : {}))
  // كمية كل نوع رز — يمكن دمج أكثر من نوع وبتكرار غير محدود
  const [riceQty, setRiceQty] = useState({})
  const [choiceId, setChoiceId] = useState('')
  const [extraIds, setExtraIds] = useState([])
  const [sideIds, setSideIds] = useState([])
  const [qty, setQty] = useState(1)
  const [notes, setNotes] = useState('')
  const [added, setAdded] = useState(false)
  const [imgBroken, setImgBroken] = useState(false)

  const choice = choiceOpts.find((o) => o.id === choiceId) || null
  const sides = sideExtrasFor(item.category)
  const pickedExtras = extraOpts.filter((e) => extraIds.includes(e.id))
  const pickedSides = sides.filter((s) => sideIds.includes(s.id))
  const extrasTotal = pickedExtras.reduce((s, e) => s + optionPrice(e), 0)
    + pickedSides.reduce((s, e) => s + optionPrice(e), 0)

  const setSize = (id, n) => setSizeQty((prev) => ({ ...prev, [id]: Math.max(0, n) }))
  const setRice = (id, n) => setRiceQty((prev) => ({ ...prev, [id]: Math.max(0, n) }))

  const portions = comboSize
    ? sizeOpts.reduce((s, o) => s + (sizeQty[o.id] || 0), 0)
    : 1
  const sizesTotal = comboSize
    ? sizeOpts.reduce((s, o) => s + optionPrice(o) * (sizeQty[o.id] || 0), 0)
    : optionPrice(sizeOpts[0])

  const riceTotal = multiRice
    ? choiceOpts.reduce((s, o) => s + (riceFree ? 0 : optionPrice(o)) * (riceQty[o.id] || 0), 0)
    : (choice ? (riceFree ? 0 : optionPrice(choice)) : 0)

  const unitCalc = sizesTotal + riceTotal + extrasTotal
  const unit = item.priceOnRequest ? 0 : unitCalc
  const total = unit * qty
  const canSubmit = !!item.priceOnRequest || portions > 0

  // نقرات سريعة للحركات الشائعة (حبة ونصف، حبتين ونص…)
  const halfOpt = comboSize ? sizeOpts.find((o) => String(o.label).includes('نصف')) : null
  const wholeOpt = comboSize ? sizeOpts.find((o) => !String(o.label).includes('نصف')) : null
  const showPresets = item.category === 'chicken' && halfOpt && wholeOpt
  const presets = showPresets
    ? [
        { label: 'حبة', full: 1, half: 0 },
        { label: 'حبة ونصف', full: 1, half: 1 },
        { label: 'حبتين', full: 2, half: 0 },
        { label: 'حبتين ونص', full: 2, half: 1 },
        { label: '٣ حبات', full: 3, half: 0 },
      ]
    : []
  const presetActive = (p) => (sizeQty[wholeOpt?.id] || 0) === p.full
    && (sizeQty[halfOpt?.id] || 0) === p.half
    && Object.keys(sizeQty).every((k) => k === wholeOpt?.id || k === halfOpt?.id)

  const showImage = image && !imgBroken
  const frameClass = FRAME[item.imageSize] || FRAME.normal
  const catName = (CATEGORIES.find((c) => c.key === item.category) || {}).name
  const badge = String(item.badge || '').trim()
  const showSideExtras = sides.length > 0

  const toggleExtra = (id) => {
    setExtraIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const toggleSide = (id) => {
    setSideIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const submit = () => {
    if (!canSubmit) return
    const sizeParts = comboSize
      ? sizeOpts.filter((o) => (sizeQty[o.id] || 0) > 0).map((o) => `${o.label} ×${sizeQty[o.id]}`)
      : (sizeOpts[0].label && sizeOpts[0].label !== 'طلب' ? [sizeOpts[0].label] : [])
    const riceParts = multiRice
      ? choiceOpts.filter((o) => (riceQty[o.id] || 0) > 0).map((o) => `${o.label} ×${riceQty[o.id]}`)
      : (choice ? [choice.label] : [])

    const labelParts = [...sizeParts, ...riceParts]
    if (pickedSides.length) labelParts.push(`إضافات جانبية: ${pickedSides.map((e) => e.label).join('، ')}`)
    if (pickedExtras.length) labelParts.push(`إضافات: ${pickedExtras.map((e) => e.label).join('، ')}`)

    const sizeSig = comboSize
      ? sizeOpts.map((o) => `${o.id}:${sizeQty[o.id] || 0}`).filter((s) => !s.endsWith(':0')).join('+') || '-'
      : sizeOpts[0].id
    const riceSig = multiRice
      ? choiceOpts.map((o) => `${o.id}:${riceQty[o.id] || 0}`).filter((s) => !s.endsWith(':0')).join('+') || '-'
      : (choice?.id || '-')

    const compositeId = [
      sizeSig,
      riceSig,
      pickedSides.map((e) => e.id).sort().join('+') || '-',
      pickedExtras.map((e) => e.id).sort().join('+') || '-',
    ].join('|')

    add({
      id: item.id,
      name: item.name,
      optionId: compositeId,
      optionLabel: labelParts.join(' • '),
      price: unit,
      priceOnRequest: !!item.priceOnRequest || unit === 0,
      qty,
      notes,
      image,
    })
    setAdded(true)
    setTimeout(() => { onClose() }, 550)
  }

  const shell = document.getElementById('app-shell') || document.body

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
    >
      <div
        className="w-full md:max-w-lg bg-[#0e0e12] border-t md:border border-primary/25 rounded-t-3xl md:rounded-3xl overflow-hidden sheet-in flex flex-col"
        style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.25rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* إطار الصورة: متوسط ومرتب، الطبق كامل بدون قص أو تشويه */}
        <div className="shrink-0 px-3 pt-3">
          <div className={`relative ${frameClass} rounded-2xl overflow-hidden border border-primary/25 bg-[#08080a]`}>
            {showImage && (
              <>
                <img src={image} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover scale-110 blur-2xl opacity-40" />
                <div className="absolute inset-0 grid place-items-center p-2">
                  <img
                    src={image}
                    alt={item.name}
                    className="max-h-full max-w-full object-contain rounded-xl drop-shadow-[0_14px_30px_rgba(0,0,0,0.55)]"
                    onError={() => setImgBroken(true)}
                  />
                </div>
              </>
            )}
            {!showImage && (
              <div className="absolute inset-0 grid place-items-center text-primary/25 bg-gradient-to-br from-[#23200f] to-[#0b0b0e]">
                <UtensilsCrossed size={40} />
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl" />
            <button
              onClick={onClose}
              className="absolute top-2 left-2 h-9 w-9 grid place-items-center rounded-full bg-black/65 border border-white/25 text-white/85 backdrop-blur-sm"
              aria-label="إغلاق"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* المحتوى: اسم وشارة ووصف، ثم أقسام الطلب مرتبة */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3 md:px-4 pt-3 pb-3 space-y-3">
          <div className="text-center px-1">
            <h3 className="font-display text-xl md:text-2xl gold-text leading-tight">{item.name}</h3>
            <div className="mt-1.5 flex items-center justify-center gap-1.5 flex-wrap">
              {badge
                ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 border border-primary/45 px-2.5 py-[3px] text-[10.5px] font-extrabold text-primary">
                    <Flame size={11} /> {badge}
                  </span>
                )
                : catName && (
                  <span className="inline-flex items-center rounded-full bg-white/[0.06] border border-white/15 px-2.5 py-[3px] text-[10.5px] font-bold text-white/60">
                    {catName}
                  </span>
                )}
              {!item.priceOnRequest && (
                <span className="inline-flex items-center rounded-full bg-white/[0.06] border border-white/15 px-2.5 py-[3px] text-[10.5px] font-bold text-white/60">
                  يبدأ من {money(Math.min(...sizeOpts.map(optionPrice)))}
                </span>
              )}
            </div>
            {item.desc && <p className="text-[12px] text-white/55 mt-2 leading-relaxed">{item.desc}</p>}
          </div>

          {/* الحجم / الكمية — عدّاد لكل حجم مع إمكانية الدمج */}
          {comboSize && (
            <Section icon={Ruler} title="الحجم والكمية" hint="يمكن دمج حبة + نصف">
              {showPresets && (
                <div className="flex flex-wrap gap-1.5 mb-2.5">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setSizeQty({ [wholeOpt.id]: p.full, [halfOpt.id]: p.half })}
                      className={`rounded-full border px-3 py-1.5 text-[11.5px] font-extrabold transition ${
                        presetActive(p)
                          ? 'border-primary bg-primary text-[#1a1407]'
                          : 'border-primary/35 bg-primary/8 text-primary hover:bg-primary/15'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              )}
              <div className="space-y-2">
                {sizeOpts.map((o) => (
                  <StepperRow
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    price={item.priceOnRequest ? 0 : optionPrice(o)}
                    qty={sizeQty[o.id] || 0}
                    onChange={(n) => setSize(o.id, n)}
                  />
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between rounded-xl border border-primary/25 bg-primary/[0.07] px-3 py-2">
                <span className="text-[11.5px] font-bold text-white/65">
                  {portions > 0 ? `${portions} وجبة مختارة` : 'اختر حجمًا واحدًا على الأقل'}
                </span>
                <span className="text-[13px] font-extrabold text-primary">{money(sizesTotal)}</span>
              </div>
              {item.priceOnRequest && (
                <div className="text-[11px] text-white/40 px-1 mt-1.5">سعر هذا الصنف يُحدَّد عند تأكيد الطلب.</div>
              )}
            </Section>
          )}

          {/* الرز — أكثر من نوع وبأي كمية */}
          {choiceOpts.length > 0 && (
            <Section
              icon={ListChecks}
              title={multiRice ? 'الرز' : 'الاختيارات'}
              hint={multiRice ? 'اختياري — دمج أنواع وكميات' : 'اختر واحدًا'}
            >
              <div className="space-y-2">
                {choiceOpts.map((o) => (multiRice ? (
                  <StepperRow
                    key={o.id}
                    label={o.label}
                    note={o.note}
                    free={riceFree}
                    price={optionPrice(o)}
                    qty={riceQty[o.id] || 0}
                    onChange={(n) => setRice(o.id, n)}
                  />
                ) : (
                  <PickRow
                    key={o.id}
                    active={o.id === choiceId}
                    label={o.label}
                    note={o.note}
                    price={riceFree ? 0 : optionPrice(o)}
                    onSelect={() => setChoiceId(o.id)}
                  />
                )))}
              </div>
              {multiRice && riceTotal > 0 && (
                <div className="mt-2 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                  <span className="text-[11.5px] font-bold text-white/55">
                    {choiceOpts.reduce((s, o) => s + (riceQty[o.id] || 0), 0)} وجبة رز
                  </span>
                  <span className="text-[12.5px] font-extrabold text-primary">+ {money(riceTotal)}</span>
                </div>
              )}
              {multiRice && riceFree && (
                <p className="text-[10.5px] text-white/35 mt-2">الرز مجاني مع أطباق هذا القسم.</p>
              )}
            </Section>
          )}

          {/* إضافات جانبية — اختيار متعدد */}
          {showSideExtras && (
            <Section icon={UtensilsCrossed} title="إضافات جانبية" hint="اختياري — أكثر من واحد">
              <div className="space-y-2">
                {sides.map((e) => (
                  <PickRow
                    key={e.id}
                    multi
                    active={sideIds.includes(e.id)}
                    label={e.label}
                    price={e.price}
                    onSelect={() => toggleSide(e.id)}
                  />
                ))}
              </div>
            </Section>
          )}

          {/* قسم الإضافات — أكثر من واحد */}
          {extraOpts.length > 0 && (
            <Section icon={PlusCircle} title="إضافات" hint="اختياري — أكثر من واحد">
              <div className="space-y-2">
                {extraOpts.map((e) => (
                  <PickRow
                    key={e.id}
                    multi
                    active={extraIds.includes(e.id)}
                    label={e.label}
                    note={e.note}
                    price={optionPrice(e)}
                    onSelect={() => toggleExtra(e.id)}
                  />
                ))}
              </div>
            </Section>
          )}

          {/* ملاحظات على الصنف */}
          <Section icon={StickyNote} title="ملاحظات على الصنف" hint="اختياري">
            <textarea
              className="field"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: بدون دقة، إيدام إضافي، سفرة عائلية..."
            />
          </Section>
        </div>

        {/* شريط سفلي ثابت: الكمية وزر الإضافة لا يتحركان ولا يتداخلان */}
        <div className="shrink-0 border-t border-white/10 bg-[#0b0b0f]/95 backdrop-blur-md px-3 md:px-4 pt-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom,0px))]">
          {!canSubmit && (
            <p className="text-[11px] text-amber-300/85 mb-1.5 text-center">اختر حجمًا واحدًا على الأقل للمتابعة</p>
          )}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1 rounded-xl border border-white/12 bg-white/[0.03] p-1 shrink-0">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="h-9 w-9 grid place-items-center rounded-lg text-white/70 hover:bg-white/10"
                aria-label="تقليل"
              >
                <Minus size={16} />
              </button>
              <span className="min-w-7 text-center text-[15px] font-extrabold">{qty}</span>
              <button
                onClick={() => setQty((q) => q + 1)}
                className="h-9 w-9 grid place-items-center rounded-lg text-white/70 hover:bg-white/10"
                aria-label="زيادة"
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              onClick={submit}
              disabled={added || !canSubmit}
              className="btn-gold flex-1 min-w-0 py-3 text-[15px] flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {added ? (<><Check size={18} strokeWidth={3} /> تمت الإضافة</>) : (
                <>
                  <span className="truncate">أضف للسلة</span>
                  {unit > 0 && <span className="opacity-80 shrink-0">• {money(total)}</span>}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    shell,
  )
}
