import { useCallback, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Pencil, Trash2, X, Loader2, Check, Utensils } from 'lucide-react'
import { useMenu } from '../../hooks/useSite'
import { db } from '../../lib/db'
import { CATEGORIES, money } from '../../constants'
import ImagePicker from '../ImagePicker'

const LOCAL_MENU_KEY = 'fakhama_local_menu_v1'
const DELETED_MENU_KEY = 'fakhama_deleted_menu_v1'
const LOCAL_EXTRAS_KEY = 'fakhama_side_extras_v1'
const DELETED_EXTRAS_KEY = 'fakhama_deleted_side_extras_v1'
const BEST_SELLER_BADGE = 'الأكثر مبيعا 🔥'

const INITIAL_SIDE_EXTRAS = [
  { id: 'kashna-onion', name: 'كشنة بصل', label: 'كشنة بصل', price: 3, promoTag: 'مناسبة للولائم', image: '', sort: 1, available: true },
  { id: 'daqqah-hot', name: 'دقة / صوص حار', label: 'دقة / صوص حار', price: 3, promoTag: 'مناسبة للولائم', image: '', sort: 2, available: true },
  { id: 'salad-spicy', name: 'سلطة حار', label: 'سلطة حار', price: 4, promoTag: 'مناسبة للولائم', image: '', sort: 3, available: true },
  { id: 'cucumber-yogurt', name: 'خيار باللبن', label: 'خيار باللبن', price: 5, promoTag: 'مناسبة للولائم', image: '', sort: 4, available: true },
  { id: 'edam-sm', name: 'إيدام – صغير', label: 'إيدام – صغير', price: 4, promoTag: '', image: '', sort: 5, available: true },
  { id: 'edam-lg', name: 'إيدام – كبير', label: 'إيدام – كبير', price: 6, promoTag: 'مناسبة للولائم', image: '', sort: 6, available: true },
  { id: 'dessert-sm', name: 'حلى صغير', label: 'حلى صغير', price: 3, promoTag: '', image: '', sort: 7, available: true },
  { id: 'dessert-lg', name: 'حلى كبير', label: 'حلى كبير', price: 6, promoTag: 'مناسبة للولائم', image: '', sort: 8, available: true },
]

function readList(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function writeList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function extractExtraImage(row) {
  if (!row || typeof row !== 'object') return ''
  const raw =
    row.image ||
    row.imageUrl ||
    row.image_url ||
    row.url ||
    row.img ||
    row.data?.image ||
    row.data?.imageUrl ||
    row.data?.url ||
    ''
  return typeof raw === 'string' ? raw.trim() : ''
}

function normalizeExtraRow(row) {
  if (!row || typeof row !== 'object') return null
  const base = row.data && typeof row.data === 'object' ? { ...row.data, ...row } : row
  const id = base.id != null ? String(base.id).trim() : ''
  const title = String(base.name || base.label || '').trim()
  if (!id && !title) return null
  const img = extractExtraImage(base)
  return {
    ...base,
    id: id || title,
    name: title,
    label: title,
    price: Number(base.price ?? base.amount) || 0,
    promoTag: String(base.promoTag ?? '').trim(),
    image: img,
    imageUrl: img,
    sort: Number(base.sort) || 0,
    available: base.available !== false,
  }
}

function isItemBestSeller(item) {
  return Boolean(item?.bestSeller) || String(item?.badge || '').includes('الأكثر مبيع')
}

function emptyItem(category) {
  return {
    id: '',
    name: '',
    desc: '',
    category: category || CATEGORIES[0].key,
    priceOnRequest: false,
    available: true,
    bestSeller: false,
    image: '',
    imageSize: 'normal',
    badge: '',
    sort: 99,
    basePrice: '',
    options: [{ id: 'std', label: '', price: '', group: 'size' }],
  }
}

function emptyExtra() {
  return {
    id: '',
    name: '',
    label: '',
    price: '',
    promoTag: 'مناسبة للولائم',
    image: '',
    sort: 99,
    available: true,
  }
}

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

export default function MenuTab() {
  const { menu: baseMenu, loading, refetch } = useMenu()
  const [localItems, setLocalItems] = useState(() => readList(LOCAL_MENU_KEY))
  const [deletedIds, setDeletedIds] = useState(() => readList(DELETED_MENU_KEY).map(String))
  const [remoteExtras, setRemoteExtras] = useState([])
  const [localExtras, setLocalExtras] = useState(() => readList(LOCAL_EXTRAS_KEY))
  const [deletedExtraIds, setDeletedExtraIds] = useState(() => readList(DELETED_EXTRAS_KEY).map(String))
  const [editing, setEditing] = useState(null)
  const [editingExtra, setEditingExtra] = useState(null)
  const [saving, setSaving] = useState(false)
  const [savingExtra, setSavingExtra] = useState(false)
  const [err, setErr] = useState('')
  const [warn, setWarn] = useState('')
  const [msg, setMsg] = useState('')

  const loadSideExtras = useCallback(async () => {
    if (typeof db?.listShared !== 'function') return []
    try {
      const rows = await db.listShared('side_extras')
      if (Array.isArray(rows)) {
        const normalized = rows.map(normalizeExtraRow).filter(Boolean)
        setRemoteExtras(normalized)
        return normalized
      }
    } catch {
      // الاعتماد على النسخة المحلية في حال تعذر الجلب من السيرفر
    }
    return []
  }, [])

  useEffect(() => {
    loadSideExtras()
  }, [loadSideExtras])

  useEffect(() => {
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LOCAL_MENU_KEY) setLocalItems(readList(LOCAL_MENU_KEY))
      if (!e || !e.key || e.key === DELETED_MENU_KEY) setDeletedIds(readList(DELETED_MENU_KEY).map(String))
      if (!e || !e.key || e.key === LOCAL_EXTRAS_KEY) setLocalExtras(readList(LOCAL_EXTRAS_KEY))
      if (!e || !e.key || e.key === DELETED_EXTRAS_KEY) setDeletedExtraIds(readList(DELETED_EXTRAS_KEY).map(String))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const mergedExtras = useMemo(() => {
    const deletedSet = new Set(deletedExtraIds.map(String))
    const hasCustomData = remoteExtras.length > 0 || localExtras.length > 0
    const sourceList = hasCustomData
      ? [...remoteExtras, ...localExtras]
      : INITIAL_SIDE_EXTRAS

    const map = new Map()
    for (const rawRow of sourceList) {
      const r = normalizeExtraRow(rawRow)
      if (!r) continue
      const key = String(r.id)
      if (deletedSet.has(key)) continue
      const prev = map.get(key)
      const resolvedImg = extractExtraImage(r) || extractExtraImage(prev)
      const title = String(r.name || r.label || prev?.name || '').trim()
      const promoTag = String(r.promoTag ?? prev?.promoTag ?? '').trim()
      map.set(key, prev
        ? { ...prev, ...r, name: title, label: title, promoTag, image: resolvedImg, imageUrl: resolvedImg }
        : { ...r, name: title, label: title, promoTag, image: resolvedImg, imageUrl: resolvedImg })
    }
    return Array.from(map.values()).sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0))
  }, [remoteExtras, localExtras, deletedExtraIds])

  const saveExtra = async () => {
    if (!editingExtra) return
    setErr('')
    setWarn('')
    setMsg('')

    const title = String(editingExtra.name || editingExtra.label || '').trim()
    if (!title) return setErr('اكتب اسم الإضافة الجانبية')

    const parsedPrice = Number(editingExtra.price)
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return setErr('اكتب سعرًا صحيحًا للإضافة الجانبية')
    }

    const baseExtrasList = (remoteExtras.length > 0 || localExtras.length > 0)
      ? localExtras
      : INITIAL_SIDE_EXTRAS

    const extraId = String(editingExtra.id || `extra_${Date.now().toString(36)}`).trim()
    const cleanImage = String(editingExtra.image || '').trim()

    if (cleanImage.startsWith('blob:')) {
      return setErr('رابط الصورة مؤقت من المتصفح، استخدم رابطًا مباشرًا يبدأ بـ https:// أو ارفع الصورة أولاً')
    }

    const payload = {
      id: extraId,
      name: title,
      label: title,
      price: parsedPrice,
      promoTag: String(editingExtra.promoTag || '').trim(),
      image: cleanImage,
      imageUrl: cleanImage,
      sort: Number(editingExtra.sort) || 0,
      available: editingExtra.available !== false,
    }

    setSavingExtra(true)
    try {
      // 1. تحديث النسخة المحلية فوراً
      const exists = baseExtrasList.some((x) => String(x.id) === extraId)
      const updated = exists
        ? baseExtrasList.map((x) => (String(x.id) === extraId ? { ...x, ...payload } : x))
        : [...baseExtrasList, payload]
      writeList(LOCAL_EXTRAS_KEY, updated)
      setLocalExtras(updated)

      const nextDeleted = deletedExtraIds.filter((x) => String(x) !== extraId)
      writeList(DELETED_EXTRAS_KEY, nextDeleted)
      setDeletedExtraIds(nextDeleted)

      // 2. تثبيت فعلي في قاعدة البيانات المشتركة والتحقق منه
      let verifiedOnServer = false
      let serverError = ''

      try {
        const existsOnServer = remoteExtras.some((r) => String(r.id) === extraId)
        if (existsOnServer && typeof db?.updateShared === 'function') {
          await db.updateShared('side_extras', extraId, payload)
        } else if (typeof db?.insertShared === 'function') {
          await db.insertShared('side_extras', payload, extraId, { visibleTo: 'public' })
        }
      } catch (e1) {
        serverError = e1?.message || ''
        try {
          if (typeof db?.insertShared === 'function') {
            await db.insertShared('side_extras', payload, extraId, { visibleTo: 'public' })
            serverError = ''
          }
        } catch (e2) {
          serverError = e2?.message || serverError
        }
      }

      // 3. إعادة الجلب من السيرفر للتأكد من أن الصف محفوظ فعلاً ليراه العملاء
      const latestRemote = await loadSideExtras()
      const savedRow = latestRemote.find((r) => String(r.id) === extraId || String(r.name) === title)
      if (savedRow && (!cleanImage || extractExtraImage(savedRow) === cleanImage)) {
        verifiedOnServer = true
      } else if (typeof db?.insertShared === 'function') {
        // محاولة أخيرة عبر حذف القديم وإدراج جديد
        try {
          if (typeof db?.deleteShared === 'function') {
            await db.deleteShared('side_extras', extraId).catch(() => {})
          }
          await db.insertShared('side_extras', payload, extraId, { visibleTo: 'public' })
          const retryRemote = await loadSideExtras()
          const retryRow = retryRemote.find((r) => String(r.id) === extraId || String(r.name) === title)
          if (retryRow && (!cleanImage || extractExtraImage(retryRow) === cleanImage)) {
            verifiedOnServer = true
          }
        } catch (e3) {
          serverError = e3?.message || serverError
        }
      }

      setEditingExtra(null)
      if (verifiedOnServer) {
        setMsg('تم حفظ الإضافة الجانبية وتثبيتها على السيرفر لجميع العملاء بنجاح ✓')
        setTimeout(() => setMsg(''), 4000)
      } else {
        setWarn(
          serverError
            ? `تم الحفظ على جهازك فقط، ولم يصل للسيرفر: ${serverError}`
            : 'تم الحفظ على جهازك فقط، لكن السيرفر لم يؤكد حفظ الصورة — تأكد من تسجيل الدخول بصلاحية الإدارة.',
        )
      }
    } finally {
      setSavingExtra(false)
    }
  }

  const removeExtra = async (extra) => {
    const title = extra.name || extra.label || 'الإضافة'
    if (!window.confirm(`حذف "${title}" من الإضافات الجانبية؟`)) return
    setErr('')
    setWarn('')
    const idStr = String(extra.id)
    const baseExtrasList = (remoteExtras.length > 0 || localExtras.length > 0)
      ? localExtras
      : INITIAL_SIDE_EXTRAS
    const filteredLocal = baseExtrasList.filter((x) => String(x.id) !== idStr)
    writeList(LOCAL_EXTRAS_KEY, filteredLocal)
    setLocalExtras(filteredLocal)

    const nextDeleted = Array.from(new Set([...deletedExtraIds, idStr]))
    writeList(DELETED_EXTRAS_KEY, nextDeleted)
    setDeletedExtraIds(nextDeleted)

    try {
      if (typeof db?.deleteShared === 'function') {
        await db.deleteShared('side_extras', extra.id)
      }
      await loadSideExtras()
    } catch (e) {
      setWarn(
        e?.message
          ? `تم الحذف محليًا، لكن تعذر حذفه من السيرفر: ${e.message}`
          : 'تم الحذف محليًا، لكن تعذر حذفه من السيرفر.',
      )
    }
  }

  const mergedItems = useMemo(() => {
    const remoteList = Array.isArray(baseMenu) ? baseMenu.filter(Boolean) : []
    const deletedSet = new Set(deletedIds.map(String))
    const map = new Map()

    for (const r of remoteList) {
      if (r?.id != null && !deletedSet.has(String(r.id))) {
        map.set(String(r.id), r)
      }
    }
    for (const loc of localItems) {
      if (loc?.id != null && !deletedSet.has(String(loc.id))) {
        const key = String(loc.id)
        const prev = map.get(key)
        const resolvedImg = String(loc.image || '').trim() || String(prev?.image || '').trim()
        map.set(key, prev ? { ...prev, ...loc, image: resolvedImg } : loc)
      }
    }
    return Array.from(map.values())
  }, [baseMenu, localItems, deletedIds])

  const grouped = useMemo(() => {
    return CATEGORIES.map((c) => ({
      ...c,
      items: mergedItems
        .filter((r) => r.category === c.key)
        .sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0)),
    }))
  }, [mergedItems])

  const save = async () => {
    if (!editing) return
    setErr('')
    setWarn('')
    if (!editing.name.trim()) return setErr('اكتب اسم الصنف')

    let options = (editing.options || [])
      .filter((o) => String(o.label).trim())
      .map((o) => ({
        id: o.id || `o${Math.random().toString(36).slice(2, 6)}`,
        label: o.label.trim(),
        note: (o.note || '').trim(),
        price: Number(o.price) || 0,
        group: o.group || 'size',
      }))

    if (!options.length) {
      const base = Number(editing.basePrice)
      if (!editing.priceOnRequest && !(base > 0)) {
        return setErr('اكتب سعر الصنف، أو فعّل «السعر عند التأكيد»، أو أضف أحجامًا بأسعارها')
      }
      options = [{ id: 'std', label: 'طلب', note: '', price: base > 0 ? base : 0, group: 'size' }]
    }

    const bestSeller = Boolean(editing.bestSeller)
    const rawBadge = String(editing.badge || '').trim()
    const resolvedBadge = bestSeller
      ? (rawBadge || BEST_SELLER_BADGE)
      : (rawBadge.includes('الأكثر مبيع') ? '' : rawBadge)

    const itemId = editing.id || `item_${Date.now().toString(36)}`
    const payload = {
      id: itemId,
      name: editing.name.trim(),
      desc: (editing.desc || '').trim(),
      category: editing.category,
      priceOnRequest: !!editing.priceOnRequest,
      available: editing.available !== false,
      bestSeller,
      image: String(editing.image || '').trim(),
      imageSize: editing.imageSize || 'normal',
      badge: resolvedBadge,
      sort: Number(editing.sort) || 0,
      options,
    }

    setSaving(true)
    try {
      const exists = localItems.some((x) => String(x.id) === String(itemId))
      const updated = exists
        ? localItems.map((x) => (String(x.id) === String(itemId) ? { ...x, ...payload } : x))
        : [...localItems, payload]
      writeList(LOCAL_MENU_KEY, updated)
      setLocalItems(updated)

      const nextDeleted = deletedIds.filter((x) => String(x) !== String(itemId))
      writeList(DELETED_MENU_KEY, nextDeleted)
      setDeletedIds(nextDeleted)

      let syncedRemote = false
      try {
        if (editing.id) {
          const updRes = await db.updateShared('menu', editing.id, payload)
          if (!updRes || (Array.isArray(updRes) && updRes.length === 0)) {
            await db.insertShared('menu', payload, itemId, { visibleTo: 'public' })
          }
        } else {
          await db.insertShared('menu', payload, itemId, { visibleTo: 'public' })
        }
        syncedRemote = true
        if (typeof refetch === 'function') {
          await refetch()
        }
      } catch (e) {
        try {
          await db.insertShared('menu', payload, itemId, { visibleTo: 'public' })
          syncedRemote = true
          if (typeof refetch === 'function') {
            await refetch()
          }
        } catch (e2) {
          setWarn(
            e2?.message || e?.message
              ? `تم حفظ الصنف محليًا، لكن تعذر تثبيته على السيرفر: ${e2?.message || e?.message}`
              : 'تم حفظ الصنف محليًا، لكن تعذر تثبيته على السيرفر.',
          )
        }
      }

      setEditing(null)
      if (syncedRemote) {
        setMsg('تم حفظ الصنف وتثبيته على السيرفر بنجاح')
        setTimeout(() => setMsg(''), 3000)
      }
    } finally {
      setSaving(false)
    }
  }

  const toggleAvailable = async (item) => {
    setErr('')
    setWarn('')
    const nextAvail = item.available === false
    const updatedItem = { ...item, available: nextAvail }
    const exists = localItems.some((x) => String(x.id) === String(item.id))
    const next = exists
      ? localItems.map((x) => (String(x.id) === String(item.id) ? updatedItem : x))
      : [...localItems, updatedItem]
    writeList(LOCAL_MENU_KEY, next)
    setLocalItems(next)

    try {
      await db.updateShared('menu', item.id, { available: nextAvail })
      if (typeof refetch === 'function') {
        await refetch()
      }
    } catch {
      try {
        await db.insertShared('menu', updatedItem, String(item.id), { visibleTo: 'public' })
      } catch (e) {
        setWarn(
          e?.message
            ? `تم تحديث التوفر محليًا، لكن تعذر تثبيته على السيرفر: ${e.message}`
            : 'تم تحديث التوفر محليًا، لكن تعذر تثبيته على السيرفر.',
        )
      }
    }
  }

  const removeItem = async (item) => {
    if (!window.confirm(`حذف "${item.name}" نهائيًا من المنيو؟`)) return
    setErr('')
    setWarn('')
    const idStr = String(item.id)
    const filteredLocal = localItems.filter((x) => String(x.id) !== idStr)
    writeList(LOCAL_MENU_KEY, filteredLocal)
    setLocalItems(filteredLocal)

    const nextDeleted = Array.from(new Set([...deletedIds, idStr]))
    writeList(DELETED_MENU_KEY, nextDeleted)
    setDeletedIds(nextDeleted)

    try {
      await db.deleteShared('menu', item.id)
      if (typeof refetch === 'function') {
        await refetch()
      }
    } catch (e) {
      setWarn(
        e?.message
          ? `تم الحذف محليًا، لكن تعذر حذفه من السيرفر: ${e.message}`
          : 'تم الحذف محليًا، لكن تعذر حذفه من السيرفر.',
      )
    }
  }

  const shell = document.getElementById('app-shell') || document.body

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="text-[13px] font-bold text-white/70">إدارة المنيو</div>
        <button
          type="button"
          onClick={() => { setErr(''); setWarn(''); setEditing(emptyItem('chicken')) }}
          className="btn-gold px-3 py-1.5 text-[12px] flex items-center gap-1.5"
        >
          <Plus size={14} /> صنف جديد
        </button>
      </div>

      {err && <div className="mb-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{err}</div>}
      {warn && <div className="mb-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-200">{warn}</div>}
      {msg && <div className="mb-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-200 flex items-center gap-1.5"><Check size={13} /> {msg}</div>}

      {loading && !mergedItems.length && <div className="h-24 rounded-2xl bg-white/[0.04] animate-pulse" />}

      <div className="panel p-3 mb-3">
        <div className="flex items-center justify-between mb-1.5">
          <div className="text-[12.5px] font-bold text-primary flex items-center gap-1.5">
            <Utensils size={13} /> إضافات جانبية
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] text-white/30">{mergedExtras.length} إضافة</span>
            <button
              type="button"
              onClick={() => { setErr(''); setWarn(''); setMsg(''); setEditingExtra(emptyExtra()) }}
              className="inline-flex items-center gap-1 rounded-lg border border-primary/35 bg-primary/10 px-1.5 py-0.5 text-[10.5px] font-bold text-primary transition-colors hover:bg-primary/20"
              aria-label="إضافة إضافة جانبية"
            >
              <Plus size={12} /> إضافة
            </button>
          </div>
        </div>
        <div className="space-y-1">
          {mergedExtras.map((ex) => {
            const title = ex.name || ex.label || 'إضافة'
            const promo = String(ex.promoTag || '').trim()
            return (
              <div key={ex.id} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-2.5 py-2">
                <div className="h-9 w-9 shrink-0 rounded-lg overflow-hidden border border-white/10 bg-[#0b0b0e] grid place-items-center">
                  {ex.image
                    ? <img src={ex.image} alt="" className="h-full w-full object-cover" />
                    : <span className="text-[9px] text-white/25">بدون</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12.5px] font-bold truncate">{title}</div>
                  <div className="flex items-center gap-2 flex-wrap text-[10.5px]">
                    <span className="text-primary/80 font-bold">{money(Number(ex.price) || 0)}</span>
                    {promo && (
                      <span className="italic font-semibold text-amber-300/90">• {promo}</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setErr('')
                    setWarn('')
                    setEditingExtra({
                      ...ex,
                      name: title,
                      price: ex.price ?? '',
                      promoTag: promo,
                      image: ex.image || '',
                      sort: ex.sort ?? 99,
                    })
                  }}
                  className="text-white/45 hover:text-primary p-1"
                  aria-label="تعديل الإضافة"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => removeExtra(ex)}
                  className="text-white/30 hover:text-rose-400 p-1"
                  aria-label="حذف الإضافة"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            )
          })}
          {!mergedExtras.length && (
            <div className="text-[11px] text-white/25 py-1">لا توجد إضافات جانبية مضافة بعد.</div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {grouped.map((c) => (
          <div key={c.key} className="panel p-3">
            <div className="flex items-center justify-between mb-1.5">
              <div className="text-[12.5px] font-bold text-primary">{c.name}</div>
              <div className="flex items-center gap-2">
                <span className="text-[10.5px] text-white/30">{c.items.length} صنف</span>
                <button
                  type="button"
                  onClick={() => { setErr(''); setWarn(''); setMsg(''); setEditing(emptyItem(c.key)) }}
                  className="inline-flex items-center gap-1 rounded-lg border border-primary/35 bg-primary/10 px-1.5 py-0.5 text-[10.5px] font-bold text-primary transition-colors hover:bg-primary/20"
                  aria-label={`إضافة صنف في ${c.name}`}
                >
                  <Plus size={12} /> إضافة
                </button>
              </div>
            </div>
            <div className="space-y-1">
              {c.items.map((item) => {
                const best = isItemBestSeller(item)
                return (
                  <div key={item.id} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-2.5 py-2">
                    <div className="h-9 w-9 shrink-0 rounded-lg overflow-hidden border border-white/10 bg-[#0b0b0e] grid place-items-center">
                      {item.image
                        ? <img src={item.image} alt="" className="h-full w-full object-cover" />
                        : <span className="text-[9px] text-white/25">بدون</span>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-[12.5px] font-bold truncate flex items-center gap-1 ${item.available === false ? 'text-white/35 line-through' : ''}`}>
                        <span className="truncate">{item.name}</span>
                        {best && <span className="shrink-0 text-[11px]" title="الأكثر مبيعاً">🔥</span>}
                      </div>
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
                    <button
                      type="button"
                      onClick={() => {
                        setErr('')
                        setWarn('')
                        setEditing({
                          ...item,
                          bestSeller: isItemBestSeller(item),
                          imageSize: item.imageSize || 'normal',
                          options: (item.options || []).map((o) => ({ ...o })),
                        })
                      }}
                      className="text-white/45 hover:text-primary p-1"
                      aria-label="تعديل"
                    >
                      <Pencil size={14} />
                    </button>
                    <button type="button" onClick={() => removeItem(item)} className="text-white/30 hover:text-rose-400 p-1" aria-label="حذف">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )
              })}
              {!c.items.length && <div className="text-[11px] text-white/25 py-1">لا توجد أصناف في هذا القسم.</div>}
            </div>
          </div>
        ))}
      </div>

      {editingExtra && createPortal(
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end md:items-center justify-center"
          style={{ height: 'var(--visual-height, 100dvh)' }}
          onClick={() => setEditingExtra(null)}
        >
          <div
            className="w-full md:max-w-lg bg-[#0e0e12] border-t md:border border-primary/25 rounded-t-3xl md:rounded-3xl p-4 overflow-y-auto sheet-in"
            style={{ maxHeight: 'calc(var(--visual-height, 100dvh) - 1.5rem)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display gold-text text-lg">
                {editingExtra.id ? 'تعديل إضافة جانبية' : 'إضافة جانبية جديدة'}
              </h3>
              <button type="button" onClick={() => setEditingExtra(null)} className="text-white/50 hover:text-white p-1" aria-label="إغلاق">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2.5">
              <ImagePicker
                label="صورة الإضافة الجانبية"
                value={editingExtra.image || ''}
                onChange={(url) => setEditingExtra((prev) => (prev ? { ...prev, image: url } : prev))}
                hint="ارفع صورة ثابتة وواضحة للإضافة الجانبية."
              />
              <input
                className="field"
                value={editingExtra.name || ''}
                onChange={(e) => setEditingExtra({ ...editingExtra, name: e.target.value })}
                placeholder="اسم الإضافة (مثال: سلطة حار، خيار باللبن، كشنة بصل)"
              />
              <input
                className="field"
                value={editingExtra.price ?? ''}
                inputMode="decimal"
                onChange={(e) => setEditingExtra({ ...editingExtra, price: e.target.value })}
                placeholder="سعر الإضافة بالريال"
              />
              <input
                className="field"
                value={editingExtra.promoTag || ''}
                onChange={(e) => setEditingExtra({ ...editingExtra, promoTag: e.target.value })}
                placeholder="عبارة تسويقية (اختياري) — مثل: مناسبة للولائم"
              />
              <input
                className="field"
                value={editingExtra.sort ?? 0}
                inputMode="numeric"
                onChange={(e) => setEditingExtra({ ...editingExtra, sort: e.target.value })}
                placeholder="ترتيب الظهور"
              />
            </div>

            {err && <p className="mt-2 text-[11.5px] text-rose-300">{err}</p>}

            <button
              type="button"
              onClick={saveExtra}
              disabled={savingExtra}
              className="btn-gold w-full py-3 mt-3 text-[14px] flex items-center justify-center gap-2"
            >
              {savingExtra ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} حفظ الإضافة الجانبية
            </button>
          </div>
        </div>,
        shell,
      )}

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
              <button type="button" onClick={() => setEditing(null)} className="text-white/50 hover:text-white p-1" aria-label="إغلاق">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2.5">
              <ImagePicker
                label="صورة الصنف"
                value={editing.image || ''}
                onChange={(url) => setEditing((prev) => (prev ? { ...prev, image: url } : prev))}
                hint="ارفع صورة للصنف من جهازك، أو اتركها فارغة لتظهر صورة القسم العامة."
              />
              <SizePicker
                value={editing.imageSize}
                onChange={(v) => setEditing((prev) => (prev ? { ...prev, imageSize: v } : prev))}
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

              <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/[0.05] px-3 py-2">
                <div>
                  <span className="text-[12px] font-bold text-primary">🔥 الأكثر مبيعاً</span>
                  <div className="text-[10px] text-white/40">يُظهر شارة «الأكثر مبيعا 🔥» على الصنف في المنيو</div>
                </div>
                <Toggle
                  on={!!editing.bestSeller}
                  onChange={() => {
                    const nextBest = !editing.bestSeller
                    const currentBadge = String(editing.badge || '').trim()
                    const nextBadge = nextBest
                      ? (currentBadge || BEST_SELLER_BADGE)
                      : (currentBadge.includes('الأكثر مبيع') ? '' : currentBadge)
                    setEditing({ ...editing, bestSeller: nextBest, badge: nextBadge })
                  }}
                />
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
                    <div key={i} className="rounded-xl border border-white/10 bg-white/[0.02] p-2 space-y-1.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          className="field flex-[2.2] min-w-0 text-[12.5px]"
                          value={o.label}
                          onChange={(e) => {
                            const next = [...editing.options]
                            next[i] = { ...o, label: e.target.value }
                            setEditing({ ...editing, options: next })
                          }}
                          placeholder="اسم الخيار (حجم، كوب، نص حبة…)"
                        />
                        <input
                          className="field flex-1 min-w-[4.25rem] max-w-[5.5rem] text-center text-[12.5px]"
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
                          type="button"
                          onClick={() => setEditing({ ...editing, options: editing.options.filter((_, idx) => idx !== i) })}
                          className="shrink-0 text-white/30 hover:text-rose-400 px-1"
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
                  type="button"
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

            <button type="button" onClick={save} disabled={saving} className="btn-gold w-full py-3 mt-3 text-[14px] flex items-center justify-center gap-2">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} حفظ الصنف
            </button>
          </div>
        </div>,
        shell,
      )}
    </div>
  )
}
