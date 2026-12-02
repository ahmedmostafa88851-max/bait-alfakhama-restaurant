import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Pencil, Trash2, X, Loader2, Check } from 'lucide-react'
import { useLiveShared } from '../../lib/useLive'
import { db } from '../../lib/db'
import { CATEGORIES, money } from '../../constants'
import ImagePicker from '../ImagePicker'

function emptyItem(category) {
  return {
    id: '',
    name: '',
    desc: '',
    category: category || CATEGORIES[0].key,
    priceOnRequest: false,
    available: true,
    image: '',
    imageSize: 'normal',
    badge: '',
    sort: 99,
    basePrice: '',
    options: [{ id: 'std', label: '', price: '', group: 'size' }],
  }
}

// أنواع الخيارات داخل شاشة الصنف: الحجم / اختيار واحد / إضافات متعددة
const OPTION_GROUPS = [
  { key: 'size', label: 'الحجم' },
  { key: 'choice', label: 'اختيار' },
  { key: 'extra', label: 'إضافة' },
]

const IMAGE_SIZES = [
  { key: 'normal', label: 'عادي', hint: 'صورة صغيرة', box: 'h-8' },
  { key: 'large', label: 'كبير', hint: 'صورة أطول', box: 'h-12' },
  { key: 'wide', label: 'ملء العرض', hint: 'بطاقة عريضة', box: 'h-8 w-14' },
]

function SizePicker({ value, onChange }) {
  const current = value || 'normal'
  return (
    <div>
      <div className="text-[11.5px] font-bold text-white/50 mb-1.5">حجم صورة الصنف في المنيو</div>
      <div className="grid grid-cols-3 gap-1.5">
        {IMAGE_SIZES.map((s) => {
          const active = current === s.key
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => onChange(s.key)}
              className={`rounded-xl border px-2 py-2 flex flex-col items-center gap-1 transition ${
                active ? 'border-primary/70 bg-primary/12' : 'border-white/10 bg-white/[0.03] hover:border-primary/35'
              }`}
            >
              <span className={`w-full rounded-md ${s.box} ${active ? 'bg-primary/40' : 'bg-white/12'}`} />
              <span className={`text-[11.5px] font-bold ${active ? 'text-primary' : 'text-white/65'}`}>{s.label}</span>
              <span className="text-[9.5px] text-white/30">{s.hint}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function Toggle({ on, onChange }) {
  return (
    <button
      onClick={onChange}
      className={`h-6 w-11 rounded-full border transition-colors relative shrink-0 ${
        on ? 'bg-primary/80 border-primary' : 'bg-white/10 border-white/20'
      }`}
      aria-label="تفعيل"
    >
      <span className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white transition-all ${on ? 'left-[2px]' : 'right-[2px]'}`} />
    </button>
  )
}

export default function MenuTab() {
  const { data, loading } = useLiveShared('menu')
  const [editing, setEditing] = useState(null)
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')

  const grouped = useMemo(() => {
    const rows = data || []
    return CATEGORIES.map((c) => ({
      ...c,
      items: rows
        .filter((r) => r.category === c.key)
        .sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0)),
    }))
  }, [data])

  const save = async () => {
    if (!editing) return
    setErr('')
    if (!editing.name.trim()) return setErr('اكتب اسم الصنف')

    // لا اشتراط لأي خيارات معيّنة: إن لم تكن للصنف أحجام، يُحفظ بسعر مفرد
    // أو بخيار «السعر عند التأكيد» — دون أي مطالبة بخيار دجاج أو غيره.
    let options = (editing.options || [])
      .filter((o) => String(o.label).trim())
      .map((o) => ({ id: o.id || `o${Math.random().toString(36).slice(2, 6)}`, label: o.label.trim(), note: (o.note || '').trim(), price: Number(o.price) || 0, group: o.group || 'size' }))

    if (!options.length) {
      const base = Number(editing.basePrice)
      if (!editing.priceOnRequest && !(base > 0)) {
        return setErr('اكتب سعر الصنف، أو فعّل «السعر عند التأكيد»، أو أضف أحجامًا بأسعارها')
      }
      options = [{ id: 'std', label: 'طلب', note: '', price: base > 0 ? base : 0, group: 'size' }]
    }

    const payload = {
      name: editing.name.trim(),
      desc: (editing.desc || '').trim(),
      category: editing.category,
      priceOnRequest: !!editing.priceOnRequest,
      available: editing.available !== false,
      image: String(editing.image || '').trim(),
      imageSize: editing.imageSize || 'normal',
      badge: String(editing.badge || '').trim(),
      sort: Number(editing.sort) || 0,
      options,
    }

    setSaving(true)
    try {
      if (editing.id) {
        await db.updateShared('menu', editing.id, payload)
      } else {
        const id = `item_${Date.now().toString(36)}`
        await db.insertShared('menu', payload, id, { visibleTo: 'public' })
      }
      setEditing(null)
      setMsg('تم حفظ الصنف')
      setTimeout(() => setMsg(''), 2500)
    } catch (e) {
      setErr(e?.say || 'تعذر الحفظ — تأكد من تسجيل دخول حساب المطعم')
    } finally {
      setSaving(false)
    }
  }

  const toggleAvailable = async (item) => {
    setErr('')
    try {
      await db.updateShared('menu', item.id, { available: item.available === false })
    } catch (e) {
      setErr(e?.say || 'تعذر التحديث')
    }
  }

  const removeItem = async (item) => {
    if (!window.confirm(`حذف "${item.name}" نهائيًا من المنيو؟`)) return
    setErr('')
    try {
      await db.deleteShared('menu', item.id)
    } catch (e) {
      setErr(e?.say || 'تعذر الحذف')
    }
  }

  const shell = document.getElementById('app-shell') || document.body

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-[13px] font-bold text-white/70">إدارة المنيو</div>
        <button
          onClick={() => { setErr(''); setEditing(emptyItem('chicken')) }}
          className="btn-gold px-3 py-1.5 text-[12px] flex items-center gap-1.5"
        >
          <Plus size={14} /> صنف جديد
        </button>
      </div>

      {err && <div className="mb-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{err}</div>}
      {msg && <div className="mb-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-200 flex items-center gap-1.5"><Check size={13} /> {msg}</div>}

      {loading && !(data || []).length && <div className="h-24 rounded-2xl bg-white/[0.04] animate-pulse" />}

      <div className="space-y-3">
        {grouped.map((c) => (
          <div key={c.key} className="panel p-3">
            <div className="flex items-center justify-between mb-1.5">
              <div className="text-[12.5px] font-bold text-primary">{c.name}</div>
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] text-white/30">{c.items.length} صنف</span>
                <button
                  onClick={() => { setErr(''); setMsg(''); setEditing(emptyItem(c.key)) }}
                  className="inline-flex items-center gap-1 rounded-lg border border-primary/35 bg-primary/10 px-1.5 py-0.5 text-[10.5px] font-bold text-primary transition-colors hover:bg-primary/20"
                  aria-label={`إضافة صنف في ${c.name}`}
                >
                  <Plus size={12} /> إضافة
                </button>
              </div>
            </div>
            <div className="space-y-1">
              {c.items.map((item) => (
                <div key={item.id} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-2.5 py-2">
                  <div className="h-9 w-9 shrink-0 rounded-lg overflow-hidden border border-white/10 bg-[#0b0b0e] grid place-items-center">
                    {item.image
                      ? <img src={item.image} alt="" className="h-full w-full object-cover" />
                      : <span className="text-[9px] text-white/25">بدون</span>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-[12.5px] font-bold truncate ${item.available === false ? 'text-white/35 line-through' : ''}`}>{item.name}</div>
                    <div className="text-[10.5px] text-white/40 truncate">
                      {item.priceOnRequest
                        ? 'السعر عند التأكيد'
                        : (item.options || [])
                            .filter((o) => (o.group || 'size') === 'size')
                            .map((o) => `${o.label}: ${money(o.price)}`)
                            .join(' • ')}
                    </div>
                  </div>
                  <Toggle on={item.available !== false} onChange={() => toggleAvailable(item)} />
                  <button onClick={() => { setErr(''); setEditing({ ...item, imageSize: item.imageSize || 'normal', options: (item.options || []).map((o) => ({ ...o })) }) } } className="text-white/45 hover:text-primary p-1" aria-label="تعديل">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => removeItem(item)} className="text-white/30 hover:text-rose-400 p-1" aria-label="حذف">
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {!c.items.length && <div className="text-[11px] text-white/25 py-1">لا توجد أصناف في هذا القسم.</div>}
            </div>
          </div>
        ))}
      </div>

      {editing && createPortal(
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full md:max-w-lg bg-[#0e0e12] border-t md:border border-primary/25 rounded-t-3xl md:rounded-3xl p-4 overflow-y-auto sheet-in"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display gold-text text-lg">{editing.id ? 'تعديل صنف' : 'صنف جديد'}</h3>
              <button onClick={() => setEditing(null)} className="text-white/50 hover:text-white p-1" aria-label="إغلاق">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2.5">
              <ImagePicker
                label="صورة الصنف"
                value={editing.image || ''}
                onChange={(url) => setEditing({ ...editing, image: url })}
                hint="ارفع صورة للصنف من جهازك، أو اتركها فارغة لتظهر صورة القسم العامة."
              />
              <SizePicker
                value={editing.imageSize}
                onChange={(v) => setEditing({ ...editing, imageSize: v })}
              />
              <input className="field" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="اسم الصنف" />
              <input className="field" value={editing.desc || ''} onChange={(e) => setEditing({ ...editing, desc: e.target.value })} placeholder="وصف قصير (اختياري)" />
              <input className="field" value={editing.badge || ''} onChange={(e) => setEditing({ ...editing, badge: e.target.value })} placeholder="شارة الصنف (اختياري) — مثل: الأكثر مبيعاً" />
              <select className="field" value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.name}</option>)}
              </select>

              <div className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2">
                <span className="text-[12px] font-bold text-white/70">متوفر في المنيو</span>
                <Toggle on={editing.available !== false} onChange={() => setEditing({ ...editing, available: editing.available === false })} />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2">
                <div>
                  <span className="text-[12px] font-bold text-white/70">السعر عند التأكيد</span>
                  <div className="text-[10px] text-white/35">للأصناف التي يحدد سعرها عند التواصل (مثل بعض العصائر)</div>
                </div>
                <Toggle on={!!editing.priceOnRequest} onChange={() => setEditing({ ...editing, priceOnRequest: !editing.priceOnRequest })} />
              </div>

              {!(editing.options || []).some((o) => String(o.label || '').trim()) && (
                <input
                  className="field"
                  value={editing.basePrice ?? ''}
                  inputMode="decimal"
                  onChange={(e) => setEditing({ ...editing, basePrice: e.target.value })}
                  placeholder="سعر الصنف بالريال (إن لم يكن له أحجام وخيارات)"
                />
              )}

              <div>
                <div className="text-[11.5px] font-bold text-white/50 mb-1">الخيارات والأسعار</div>
                <div className="text-[10px] text-white/30 mb-1.5 leading-relaxed">
                  «الحجم» يحدد سعر الطبق، «اختيار» مثل نوع الرز، «إضافة» تُضاف للسعر ويقدر العميل يختار أكثر من واحدة.
                </div>
                <div className="space-y-1.5">
                  {(editing.options || []).map((o, i) => (
                    <div key={i} className="rounded-xl border border-white/10 bg-white/[0.02] p-1.5 space-y-1.5">
                      <div className="flex gap-1.5">
                        <input
                          className="field flex-1"
                          value={o.label}
                          onChange={(e) => {
                            const next = [...editing.options]
                            next[i] = { ...o, label: e.target.value }
                            setEditing({ ...editing, options: next })
                          }}
                          placeholder="الخيار (حجم، كوب، قطعة…)"
                        />
                        <input
                          className="field w-24"
                          value={o.price}
                          inputMode="decimal"
                          onChange={(e) => {
                            const next = [...editing.options]
                            next[i] = { ...o, price: e.target.value }
                            setEditing({ ...editing, options: next })
                          }}
                          placeholder="السعر"
                        />
                        <button
                          onClick={() => setEditing({ ...editing, options: editing.options.filter((_, idx) => idx !== i) })}
                          className="text-white/30 hover:text-rose-400 px-1"
                          aria-label="حذف الخيار"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <div className="flex gap-1">
                        {OPTION_GROUPS.map((g) => {
                          const active = (o.group || 'size') === g.key
                          return (
                            <button
                              key={g.key}
                              type="button"
                              onClick={() => {
                                const next = [...editing.options]
                                next[i] = { ...o, group: g.key }
                                setEditing({ ...editing, options: next })
                              }}
                              className={`flex-1 rounded-lg border py-1 text-[10.5px] font-bold transition ${
                                active ? 'border-primary/70 bg-primary/15 text-primary' : 'border-white/10 text-white/45'
                              }`}
                            >
                              {g.label}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => setEditing({ ...editing, options: [...(editing.options || []), { id: `o${Date.now().toString(36)}`, label: '', price: '', group: 'size' }] })}
                  className="btn-ghost w-full py-2 mt-1.5 text-[12px] font-bold flex items-center justify-center gap-1.5"
                >
                  <Plus size={13} /> إضافة خيار
                </button>
              </div>

              <input
                className="field"
                value={editing.sort ?? 0}
                inputMode="numeric"
                onChange={(e) => setEditing({ ...editing, sort: e.target.value })}
                placeholder="ترتيب الظهور داخل القسم"
              />
            </div>

            {err && <p className="mt-2 text-[11.5px] text-rose-300">{err}</p>}

            <button onClick={save} disabled={saving} className="btn-gold w-full py-3 mt-3 text-[14px] flex items-center justify-center gap-2">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} حفظ الصنف
            </button>
          </div>
        </div>,
        shell,
      )}
    </div>
  )
}
