// OffersTab.jsx
import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Pencil, Trash2, X, Loader2, Check, Tag, Sparkles } from 'lucide-react'
import { useBanners, useCoupons } from '../../hooks/useSite'
import { db } from '../../lib/db'
import { money } from '../../constants'
import ImagePicker from '../ImagePicker'

const LOCAL_BANNERS_KEY = 'fakhama_local_banners_v1'
const DELETED_BANNERS_KEY = 'fakhama_deleted_banners_v1'
const LOCAL_COUPONS_KEY = 'fakhama_local_coupons_v1'
const DELETED_COUPONS_KEY = 'fakhama_deleted_coupons_v1'

function readLocalList(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function writeLocalList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
    window.dispatchEvent(new Event('storage'))
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function Toggle({ on, onChange }) {
  return (
    <button
      type="button"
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

const BANNER_TYPES = [
  { key: 'buffet', label: 'بوفيه (يفتح نموذج الاستفسار)' },
  { key: 'royal', label: 'سفر ملكية (يفتح نموذج الاستفسار)' },
  { key: 'menu', label: 'المنيو (يعود للرئيسية)' },
]

export default function OffersTab() {
  const { allBanners, banners: activeBanners, refetch: refetchBanners } = useBanners()
  const { coupons: baseCoupons } = useCoupons()

  const [localBanners, setLocalBanners] = useState(() => readLocalList(LOCAL_BANNERS_KEY))
  const [deletedBannerIds, setDeletedBannerIds] = useState(() => readLocalList(DELETED_BANNERS_KEY).map(String))
  const [localCoupons, setLocalCoupons] = useState(() => readLocalList(LOCAL_COUPONS_KEY))
  const [deletedCouponIds, setDeletedCouponIds] = useState(() => readLocalList(DELETED_COUPONS_KEY).map(String))

  const [draft, setDraft] = useState(null)
  const [kind, setKind] = useState('banner')
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const sync = () => {
      setLocalBanners(readLocalList(LOCAL_BANNERS_KEY))
      setDeletedBannerIds(readLocalList(DELETED_BANNERS_KEY).map(String))
      setLocalCoupons(readLocalList(LOCAL_COUPONS_KEY))
      setDeletedCouponIds(readLocalList(DELETED_COUPONS_KEY).map(String))
    }
    const onStorage = (e) => {
      if (
        !e || !e.key ||
        [LOCAL_BANNERS_KEY, DELETED_BANNERS_KEY, LOCAL_COUPONS_KEY, DELETED_COUPONS_KEY].includes(e.key)
      ) {
        sync()
      }
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', sync)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', sync)
    }
  }, [])

  const banners = useMemo(() => {
    const sourceList = Array.isArray(allBanners) ? allBanners : (Array.isArray(activeBanners) ? activeBanners : [])
    const deletedSet = new Set(deletedBannerIds.map(String))
    const map = new Map()
    for (const r of sourceList) {
      if (r?.id != null && !deletedSet.has(String(r.id))) {
        map.set(String(r.id), r)
      }
    }
    for (const loc of localBanners) {
      if (loc?.id != null && !deletedSet.has(String(loc.id))) {
        const key = String(loc.id)
        const prev = map.get(key)
        map.set(key, prev ? { ...prev, ...loc } : loc)
      }
    }
    return Array.from(map.values()).sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0))
  }, [allBanners, activeBanners, localBanners, deletedBannerIds])

  const coupons = useMemo(() => {
    const sourceList = Array.isArray(baseCoupons) ? baseCoupons : []
    const deletedSet = new Set(deletedCouponIds.map(String))
    const map = new Map()
    for (const r of sourceList) {
      if (r?.id != null && !deletedSet.has(String(r.id))) {
        map.set(String(r.id), r)
      }
    }
    for (const loc of localCoupons) {
      if (loc?.id != null && !deletedSet.has(String(loc.id))) {
        const key = String(loc.id)
        const prev = map.get(key)
        map.set(key, prev ? { ...prev, ...loc } : loc)
      }
    }
    return Array.from(map.values())
  }, [baseCoupons, localCoupons, deletedCouponIds])

  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 3000) }

  const save = async () => {
    if (!draft) return
    setErr('')
    setSaving(true)
    try {
      if (kind === 'banner') {
        const isEdit = Boolean(draft.id)
        const bannerId = draft.id || `banner_${Date.now().toString(36)}`
        const cleanImg = String(draft.image || '').trim()
        if (cleanImg.startsWith('blob:')) {
          throw new Error('الرابط مؤقت (blob:) — انتظر اكتمال رفع الصورة أو استخدم رابطاً دائماً')
        }

        const maxSort = banners.reduce((max, b) => Math.max(max, Number(b?.sort) || 0), 0)
        const resolvedSort = isEdit
          ? (Number(draft.sort) || 1)
          : (Number(draft.sort) > 0 ? Number(draft.sort) : maxSort + 1)

        const payload = {
          id: bannerId,
          title: String(draft.title || '').trim(),
          subtitle: String(draft.subtitle || '').trim(),
          cta: String(draft.cta || '').trim(),
          type: draft.type || 'buffet',
          image: cleanImg,
          overlay: Number(draft.overlay ?? 42),
          sort: resolvedSort,
          active: draft.active !== false,
        }
        if (!payload.title) throw new Error('اكتب عنوان الشريحة')

        // الحفاظ على جميع البنرات السابقة دون استبدال أو حذف
        const mergedLocalMap = new Map()
        for (const existingBanner of banners) {
          if (existingBanner?.id != null) {
            mergedLocalMap.set(String(existingBanner.id), existingBanner)
          }
        }
        for (const loc of localBanners) {
          if (loc?.id != null) {
            const prev = mergedLocalMap.get(String(loc.id))
            mergedLocalMap.set(String(loc.id), prev ? { ...prev, ...loc } : loc)
          }
        }
        mergedLocalMap.set(String(bannerId), {
          ...(mergedLocalMap.get(String(bannerId)) || {}),
          ...payload,
        })

        const updatedLocalList = Array.from(mergedLocalMap.values()).sort(
          (a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0)
        )
        writeLocalList(LOCAL_BANNERS_KEY, updatedLocalList)
        setLocalBanners(updatedLocalList)

        const nextDeleted = deletedBannerIds.filter((x) => String(x) !== String(bannerId))
        writeLocalList(DELETED_BANNERS_KEY, nextDeleted)
        setDeletedBannerIds(nextDeleted)

        try {
          if (isEdit) await db.updateShared('banners', draft.id, payload)
          else await db.insertShared('banners', payload, bannerId, { visibleTo: 'public' })
          await refetchBanners?.()
        } catch (dbErr) {
          throw new Error(`تم الحفظ على جهازك فقط، لكن تعذر التحديث للعملاء: ${dbErr?.message || 'تحقق من الاتصال أو الصلاحيات'}`)
        }
      } else {
        const couponId = draft.id || `coupon_${Date.now().toString(36)}`
        const payload = {
          id: couponId,
          code: String(draft.code || '').trim().toUpperCase(),
          type: draft.type || 'percent',
          value: Number(draft.value) || 0,
          desc: String(draft.desc || '').trim(),
          active: draft.active !== false,
        }
        if (!payload.code) throw new Error('اكتب كود الخصم')

        const exists = localCoupons.some((x) => String(x.id) === String(couponId))
        const updated = exists
          ? localCoupons.map((x) => (String(x.id) === String(couponId) ? { ...x, ...payload } : x))
          : [...localCoupons, payload]
        writeLocalList(LOCAL_COUPONS_KEY, updated)
        setLocalCoupons(updated)

        const nextDeleted = deletedCouponIds.filter((x) => String(x) !== String(couponId))
        writeLocalList(DELETED_COUPONS_KEY, nextDeleted)
        setDeletedCouponIds(nextDeleted)

        try {
          if (draft.id) await db.updateShared('coupons', draft.id, payload)
          else await db.insertShared('coupons', payload, couponId, { visibleTo: 'public' })
        } catch (dbErr) {
          throw new Error(`تم الحفظ على جهازك فقط، لكن تعذر التحديث للعملاء: ${dbErr?.message || 'تحقق من الاتصال أو الصلاحيات'}`)
        }
      }
      setDraft(null)
      flash('تم الحفظ ونشر التحديث للعملاء')
    } catch (e) {
      setErr(e?.message || 'تعذر الحفظ')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (coll, row, label) => {
    if (!window.confirm(`حذف "${label}"؟`)) return
    setErr('')
    const idStr = String(row.id)
    if (coll === 'banners') {
      const filtered = localBanners.filter((x) => String(x.id) !== idStr)
      writeLocalList(LOCAL_BANNERS_KEY, filtered)
      setLocalBanners(filtered)

      const nextDeleted = Array.from(new Set([...deletedBannerIds, idStr]))
      writeLocalList(DELETED_BANNERS_KEY, nextDeleted)
      setDeletedBannerIds(nextDeleted)
    } else {
      const filtered = localCoupons.filter((x) => String(x.id) !== idStr)
      writeLocalList(LOCAL_COUPONS_KEY, filtered)
      setLocalCoupons(filtered)

      const nextDeleted = Array.from(new Set([...deletedCouponIds, idStr]))
      writeLocalList(DELETED_COUPONS_KEY, nextDeleted)
      setDeletedCouponIds(nextDeleted)
    }

    try {
      await db.deleteShared(coll, row.id)
      if (coll === 'banners') await refetchBanners?.()
      flash('تم الحذف من التطبيق للعملاء')
    } catch (dbErr) {
      setErr(`تم الحذف من جهازك فقط، لكن تعذر الحذف من السيرفر: ${dbErr?.message || 'تحقق من الصلاحيات'}`)
    }
  }

  const shell = document.getElementById('app-shell') || document.body

  return (
    <div className="space-y-4">
      {err && <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{err}</div>}
      {msg && <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-200 flex items-center gap-1.5"><Check size={13} /> {msg}</div>}

      {/* الشرائح */}
      <div className="panel p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[12.5px] font-bold text-white/70 flex items-center gap-1.5"><Sparkles size={14} className="text-primary" /> شرائح البوفيهات والسفر الملكية ({banners.length})</div>
          <button
            type="button"
            onClick={() => {
              const maxSort = banners.reduce((max, b) => Math.max(max, Number(b?.sort) || 0), 0)
              setKind('banner')
              setErr('')
              setDraft({ title: '', subtitle: '', cta: 'احجز الآن', type: 'buffet', image: '', overlay: 42, sort: maxSort + 1, active: true })
            }}
            className="btn-gold px-2.5 py-1 text-[11px] flex items-center gap-1"
          >
            <Plus size={12} /> جديد
          </button>
        </div>
        <div className="space-y-1.5">
          {banners.map((b) => (
            <div key={b.id} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-2.5 py-2">
              <div className="h-9 w-14 shrink-0 rounded-lg overflow-hidden border border-white/10 bg-[#0b0b0e] grid place-items-center">
                {b.image
                  ? <img src={b.image} alt="" className="h-full w-full object-cover" />
                  : <span className="text-[9px] text-white/25">بدون</span>}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`text-[12.5px] font-bold truncate ${b.active === false ? 'text-white/35 line-through' : ''}`}>{b.title}</div>
                <div className="text-[10.5px] text-white/40 truncate">{b.subtitle}</div>
              </div>
              <button type="button" onClick={() => { setKind('banner'); setErr(''); setDraft({ ...b }) }} className="text-white/45 hover:text-primary p-1" aria-label="تعديل">
                <Pencil size={14} />
              </button>
              <button type="button" onClick={() => remove('banners', b, b.title)} className="text-white/30 hover:text-rose-400 p-1" aria-label="حذف">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {!banners.length && <div className="text-[11px] text-white/25 py-1">لا توجد شرائح.</div>}
        </div>
      </div>

      {/* أكواد الخصم */}
      <div className="panel p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[12.5px] font-bold text-white/70 flex items-center gap-1.5"><Tag size={14} className="text-primary" /> أكواد الخصم</div>
          <button
            type="button"
            onClick={() => { setKind('coupon'); setErr(''); setDraft({ code: '', type: 'percent', value: 10, desc: '', active: true }) }}
            className="btn-gold px-2.5 py-1 text-[11px] flex items-center gap-1"
          >
            <Plus size={12} /> جديد
          </button>
        </div>
        <div className="space-y-1.5">
          {coupons.map((c) => (
            <div key={c.id} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-2.5 py-2">
              <div className="flex-1 min-w-0">
                <div className={`text-[12.5px] font-bold ${c.active === false ? 'text-white/35 line-through' : ''}`} dir="ltr">{c.code}</div>
                <div className="text-[10.5px] text-white/40">
                  {c.type === 'percent' ? `خصم ${c.value}%` : `خصم ${money(c.value)}`}
                </div>
              </div>
              <button type="button" onClick={() => { setKind('coupon'); setErr(''); setDraft({ ...c }) }} className="text-white/45 hover:text-primary p-1" aria-label="تعديل">
                <Pencil size={14} />
              </button>
              <button type="button" onClick={() => remove('coupons', c, c.code)} className="text-white/30 hover:text-rose-400 p-1" aria-label="حذف">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {!coupons.length && <div className="text-[11px] text-white/25 py-1">لا توجد أكواد خصم.</div>}
        </div>
      </div>

      {draft && createPortal(
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setDraft(null)}
        >
          <div
            className="w-full md:max-w-lg bg-[#0e0e12] border-t md:border border-primary/25 rounded-t-3xl md:rounded-3xl p-4 overflow-y-auto sheet-in"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display gold-text text-lg">
                {kind === 'banner' ? (draft.id ? 'تعديل الشريحة' : 'شريحة جديدة') : (draft.id ? 'تعديل الكود' : 'كود خصم جديد')}
              </h3>
              <button type="button" onClick={() => setDraft(null)} className="text-white/50 hover:text-white p-1" aria-label="إغلاق">
                <X size={18} />
              </button>
            </div>

            {kind === 'banner' ? (
              <div className="space-y-2.5">
                <input className="field" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="العنوان" />
                <textarea className="field" rows={2} value={draft.subtitle || ''} onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })} placeholder="سطر وصفي مختصر (يفضل أقل من 40 حرفًا)" />
                <input className="field" value={draft.cta || ''} onChange={(e) => setDraft({ ...draft, cta: e.target.value })} placeholder="نص الزر" />
                <select className="field" value={draft.type || 'buffet'} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>
                  {BANNER_TYPES.map((t) => <option key={t.key} value={t.key}>{t.label}</option>)}
                </select>
                <ImagePicker
                  label="صورة الشريحة"
                  value={draft.image || ''}
                  onChange={(url) => setDraft({ ...draft, image: url })}
                  hint="صورة عريضة (يفضل 1600×800) — ارفعها من جهازك أو الصق رابطها."
                />
                <div className="rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11.5px] font-bold text-white/70">تعتيم خلف النص فقط</span>
                    <span className="text-[11px] font-bold text-primary">{Number(draft.overlay ?? 42)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="85"
                    step="5"
                    value={Number(draft.overlay ?? 42)}
                    onChange={(e) => setDraft({ ...draft, overlay: Number(e.target.value) })}
                    className="w-full accent-[#d4a417]"
                    aria-label="تعتيم خلف نص الشريحة"
                  />
                  <p className="text-[10px] text-white/35 mt-1 leading-relaxed">
                    0% = الصورة مكشوفة تمامًا (يُعتمد على ظل النص) — زد الرقم لو احتجت قراءة أوضح فوق صورة فاتحة.
                  </p>
                </div>
                <input className="field" value={draft.sort ?? 1} inputMode="numeric" onChange={(e) => setDraft({ ...draft, sort: e.target.value })} placeholder="الترتيب" />
                <div className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2">
                  <span className="text-[12px] font-bold text-white/70">ظاهرة في التطبيق</span>
                  <Toggle on={draft.active !== false} onChange={() => setDraft({ ...draft, active: draft.active === false })} />
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <input className="field" value={draft.code || ''} onChange={(e) => setDraft({ ...draft, code: e.target.value.toUpperCase() })} placeholder="الكود مثال: FAKHAMA10" dir="ltr" />
                <select className="field" value={draft.type || 'percent'} onChange={(e) => setDraft({ ...draft, type: e.target.value })}>
                  <option value="percent">نسبة مئوية %</option>
                  <option value="amount">مبلغ ثابت ر.س</option>
                </select>
                <input className="field" value={draft.value ?? ''} inputMode="decimal" onChange={(e) => setDraft({ ...draft, value: e.target.value })} placeholder="القيمة" />
                <input className="field" value={draft.desc || ''} onChange={(e) => setDraft({ ...draft, desc: e.target.value })} placeholder="وصف يظهر للعميل (اختياري)" />
                <div className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2">
                  <span className="text-[12px] font-bold text-white/70">الكود مفعّل</span>
                  <Toggle on={draft.active !== false} onChange={() => setDraft({ ...draft, active: draft.active === false })} />
                </div>
              </div>
            )}

            {err && <p className="mt-2 text-[11.5px] text-rose-300">{err}</p>}

            <button type="button" onClick={save} disabled={saving} className="btn-gold w-full py-3 mt-3 text-[14px] flex items-center justify-center gap-2">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} حفظ
            </button>
          </div>
        </div>,
        shell,
      )}
    </div>
  )
                                            }
