import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Plus, Minus, Check, StickyNote, Sparkles } from 'lucide-react'
import { BRAND, CHICKEN_BASE_SIZES, money } from '../constants'
import { useCart } from '../hooks/useCart'
import { useSettings } from '../hooks/useSite'
import SmartImage from './SmartImage'

function normalizeText(val) {
  return typeof val === 'string' ? val.trim() : ''
}

function toNumber(val, fallback = 0) {
  const n = Number(val)
  return Number.isFinite(n) ? n : fallback
}

function Section({ icon: Icon, title, hint, badge, children }) {
  return (
    <div className="rounded-2xl border border-primary/15 bg-white/[0.025] p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {Icon && (
            <span className="h-7 w-7 rounded-lg bg-primary/12 border border-primary/25 text-primary grid place-items-center shrink-0">
              <Icon size={14} />
            </span>
          )}
          <div className="min-w-0">
            <h4 className="text-[13px] font-extrabold text-white truncate">{title}</h4>
            {hint && <p className="text-[10.5px] text-white/45 truncate">{hint}</p>}
          </div>
        </div>
        {badge && (
          <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
            {badge}
          </span>
        )}
      </div>
      {children}
    </div>
  )
}

export default function ItemSheet({ item, image, onClose }) {
  const { addToCart } = useCart()
  const { settings } = useSettings()

  const isChicken = item?.category === 'chicken'
  const isBuffet = item?.category === 'buffet' || item?.category === 'royal'

  const baseSizes = useMemo(() => {
    if (Array.isArray(item?.sizes) && item.sizes.length) return item.sizes
    if (isChicken) return CHICKEN_BASE_SIZES
    return []
  }, [item, isChicken])

  const cookingStyles = useMemo(() => {
    if (Array.isArray(item?.cookingStyles) && item.cookingStyles.length) return item.cookingStyles
    if (isChicken || item?.category === 'meat') {
      return ['مندي', 'مظبي', 'مدفون', 'على الفحم']
    }
    return []
  }, [item, isChicken])

  const extras = useMemo(() => {
    if (Array.isArray(item?.extras) && item.extras.length) return item.extras
    return [
      { id: 'rice-extra', label: 'زيادة أرز مندي/بخاري', price: 12 },
      { id: 'soup-extra', label: 'مرق إضافي', price: 5 },
      { id: 'dakous-extra', label: 'دقوس وسلطة حارة', price: 4 },
    ]
  }, [item])

  const hasBasePrice = toNumber(item?.price, 0) > 0
  const [selectedSize, setSelectedSize] = useState(() => baseSizes[0]?.id || baseSizes[0]?.label || '')
  const [selectedStyle, setSelectedStyle] = useState(() => cookingStyles[0] || '')
  const [selectedExtras, setSelectedExtras] = useState([])
  const [notes, setNotes] = useState('')
  const [qty, setQty] = useState(1)

  useEffect(() => {
    setSelectedSize(baseSizes[0]?.id || baseSizes[0]?.label || '')
    setSelectedStyle(cookingStyles[0] || '')
    setSelectedExtras([])
    setNotes('')
    setQty(1)
  }, [item?.id, baseSizes, cookingStyles])

  useEffect(() => {
    if (!item) return
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, onClose])

  if (!item) return null

  const activeSizeObj = baseSizes.find(
    (s) => (s?.id || s?.label) === selectedSize,
  )

  const unitPrice = useMemo(() => {
    let total = 0
    if (activeSizeObj) {
      total += toNumber(activeSizeObj.price, 0)
    } else if (hasBasePrice) {
      total += toNumber(item.price, 0)
    }
    for (const exId of selectedExtras) {
      const found = extras.find((e) => (e?.id || e?.label) === exId)
      if (found) total += toNumber(found.price, 0)
    }
    return Math.max(0, total)
  }, [activeSizeObj, hasBasePrice, item?.price, selectedExtras, extras])

  const totalPrice = unitPrice * Math.max(1, toNumber(qty, 1))

  const requiresSize = baseSizes.length > 0 && !hasBasePrice
  const requiresStyle = cookingStyles.length > 0 && !item?.hideCookingStyle
  const isOpen = settings?.isOpen !== false

  const canSubmit = useMemo(() => {
    if (!isOpen && !isBuffet) return false
    if (requiresSize && !activeSizeObj) return false
    if (requiresStyle && !selectedStyle) return false
    return true
  }, [isOpen, isBuffet, requiresSize, activeSizeObj, requiresStyle, selectedStyle])

  const submitHint = useMemo(() => {
    if (!isOpen && !isBuffet) return settings?.closedMessage || 'المطعم مغلق حاليًا لاستقبال الطلبات'
    if (requiresSize && !activeSizeObj) return 'يرجى اختيار الحجم المناسب أولاً'
    if (requiresStyle && !selectedStyle) return 'يرجى اختيار طريقة التحضير أولاً'
    return ''
  }, [isOpen, isBuffet, settings?.closedMessage, requiresSize, activeSizeObj, requiresStyle, selectedStyle])

  const toggleExtra = (id) => {
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }

  const handleAdd = () => {
    if (!canSubmit) return
    const chosenExtras = extras
      .filter((e) => selectedExtras.includes(e?.id || e?.label))
      .map((e) => ({
        id: e?.id || e?.label,
        label: e?.label || e?.name || 'إضافة',
        price: toNumber(e?.price, 0),
      }))

    addToCart({
      id: item.id,
      itemId: item.id,
      name: item.name,
      category: item.category,
      image: normalizeText(item.image) || normalizeText(image) || '',
      unitPrice,
      price: unitPrice,
      qty: Math.max(1, toNumber(qty, 1)),
      size: activeSizeObj ? (activeSizeObj.label || activeSizeObj.name) : '',
      cookingStyle: selectedStyle || '',
      extras: chosenExtras,
      notes: normalizeText(notes),
    })

    onClose?.()
  }

  const heroImg = normalizeText(item.image) || normalizeText(image)

  const content = (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/80 backdrop-blur-sm p-0 md:p-6"
      onClick={() => onClose?.()}
      role="dialog"
      aria-modal="true"
      aria-label={item.name || 'تفاصيل الصنف'}
    >
      <div
        className="relative flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl md:rounded-3xl border border-primary/30 bg-[#0d0d10] shadow-[0_30px_90px_-25px_rgba(0,0,0,0.95)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* رأس النافذة والصورة */}
        <div className="relative h-44 md:h-52 w-full shrink-0 overflow-hidden bg-[#141419]">
          {heroImg ? (
            <SmartImage
              src={heroImg}
              alt={item.name || BRAND.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-[radial-gradient(120%_100%_at_50%_0%,#2a220e_0%,#121216_65%,#09090b_100%)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d10] via-[#0d0d10]/35 to-black/35" />

          <button
            type="button"
            onClick={() => onClose?.()}
            aria-label="إغلاق"
            className="absolute top-3 left-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-primary/40 bg-[#08080a]/85 text-primary backdrop-blur-md hover:bg-primary/15 active:scale-95 transition"
          >
            <X size={17} />
          </button>

          {item.badge && (
            <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full border border-[#f8e7b0]/50 bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#17130a] shadow">
              <Sparkles size={11} />
              {item.badge}
            </span>
          )}

          <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-3">
            <h3 className="font-display gold-text text-xl md:text-2xl leading-tight">
              {item.name}
            </h3>
            {item.desc && (
              <p className="mt-0.5 text-[11.5px] text-white/70 line-clamp-2 leading-relaxed">
                {item.desc}
              </p>
            )}
          </div>
        </div>

        {/* المحتوى القابل للتمرير */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3.5 space-y-3">
          {baseSizes.length > 0 && (
            <Section
              title="اختر الحجم"
              hint={requiresSize ? 'مطلوب' : 'اختياري'}
              badge={activeSizeObj ? money(toNumber(activeSizeObj.price, 0)) : undefined}
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {baseSizes.map((sz, idx) => {
                  const id = sz?.id || sz?.label || `size-${idx}`
                  const label = sz?.label || sz?.name || 'حجم'
                  const price = toNumber(sz?.price, 0)
                  const active = selectedSize === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedSize(id)}
                      className={`flex items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-right text-[12px] font-bold transition ${
                        active
                          ? 'border-primary bg-primary/15 text-primary shadow-[0_0_20px_-10px_rgba(212,164,23,0.7)]'
                          : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-primary/35'
                      }`}
                    >
                      <span className="truncate">{label}</span>
                      {price > 0 && (
                        <span className="shrink-0 text-[11px] font-extrabold opacity-90">
                          {money(price)}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </Section>
          )}

          {cookingStyles.length > 0 && !item?.hideCookingStyle && (
            <Section
              title="طريقة التحضير"
              hint={requiresStyle ? 'مطلوب' : 'اختياري'}
              badge={selectedStyle || undefined}
            >
              <div className="flex flex-wrap gap-2">
                {cookingStyles.map((st) => {
                  const active = selectedStyle === st
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setSelectedStyle(st)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold transition ${
                        active
                          ? 'border-primary bg-primary/18 text-primary'
                          : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-primary/35'
                      }`}
                    >
                      {active && <Check size={13} />}
                      <span>{st}</span>
                    </button>
                  )
                })}
              </div>
            </Section>
          )}

          {extras.length > 0 && (
            <Section title="إضافات جانبية" hint="اختياري">
              <div className="space-y-1.5">
                {extras.map((ex, idx) => {
                  const id = ex?.id || ex?.label || `extra-${idx}`
                  const label = ex?.label || ex?.name || 'إضافة'
                  const price = toNumber(ex?.price, 0)
                  const active = selectedExtras.includes(id)
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleExtra(id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-right text-[12px] transition ${
                        active
                          ? 'border-primary/70 bg-primary/12 text-white'
                          : 'border-white/10 bg-white/[0.025] text-white/70 hover:border-primary/30'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className={`grid h-4 w-4 place-items-center rounded border ${
                            active
                              ? 'border-primary bg-primary text-[#17130a]'
                              : 'border-white/25 bg-transparent'
                          }`}
                        >
                          {active && <Check size={11} strokeWidth={3} />}
                        </span>
                        <span className="font-bold truncate">{label}</span>
                      </span>
                      <span className="shrink-0 font-extrabold text-primary text-[11.5px]">
                        +{money(price)}
                      </span>
                    </button>
                  )
                })}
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
              placeholder="مثال: بدون حار، تحمير زيادة، إيدام إضافي، سفرة عائلية..."
            />
          </Section>
        </div>

        {/* ثابت: الكمية وزر الإضافة لا يتحركان ولا يتداخلان */}
        <div className="shrink-0 border-t border-white/10 bg-[#0d0d10]/98 px-4 py-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)]">
          {!canSubmit && (
            <p className="text-[11px] text-amber-300/90 mb-2 text-center">
              {submitHint || 'يرجى إكمال الخيارات المطلوبة أولاً'}
            </p>
          )}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center rounded-xl border border-white/15 bg-white/[0.04] p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, (Number(q) || 1) - 1))}
                className="h-9 w-9 grid place-items-center rounded-lg text-white/75 hover:text-primary active:scale-95 transition"
                aria-label="تقليل"
              >
                <Minus size={16} />
              </button>
              <span className="min-w-7 text-center text-[13.5px] font-extrabold text-white">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => (Number(q) || 1) + 1)}
                className="h-9 w-9 grid place-items-center rounded-lg text-white/75 hover:text-primary active:scale-95 transition"
                aria-label="زيادة"
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleAdd}
              className="btn-gold flex-1 h-10 px-4 text-[13px] font-extrabold flex items-center justify-center gap-2 disabled:opacity-45 disabled:pointer-events-none active:scale-[0.99] transition"
            >
              <span>إضافة إلى السلة</span>
              <span>•</span>
              <span>{totalPrice > 0 ? money(totalPrice) : 'حسب الطلب'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )

  if (typeof document === 'undefined') return null
  return createPortal(content, document.getElementById('app-shell') || document.body)
}
