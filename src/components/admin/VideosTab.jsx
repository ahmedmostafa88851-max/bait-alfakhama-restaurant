import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Pencil, Trash2, X, Loader2, Check, Video as VideoIcon, Upload, Link2, Film } from 'lucide-react'
import { useLiveShared } from '../../lib/useLive'
import { db } from '../../lib/db'
import { storage } from '../../lib/storage'
import ImagePicker from '../ImagePicker'

const LOCAL_VIDEOS_KEY = 'fakhama_local_videos_v1'

function readLocalVideos() {
  try {
    const raw = localStorage.getItem(LOCAL_VIDEOS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function writeLocalVideos(list) {
  try {
    localStorage.setItem(LOCAL_VIDEOS_KEY, JSON.stringify(list))
  } catch {
    // تجاهل أخطاء التخزين المحلي
  }
}

function Toggle({ on, onChange }) {
  return (
    <button
      onClick={onChange}
      type="button"
      className={`h-6 w-11 rounded-full border transition-colors relative shrink-0 ${
        on ? 'bg-primary/80 border-primary' : 'bg-white/10 border-white/20'
      }`}
      aria-label="تفعيل"
    >
      <span className={`absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white transition-all ${on ? 'left-[2px]' : 'right-[2px]'}`} />
    </button>
  )
}

const EMPTY = { title: '', caption: '', poster: '', videoUrl: '', sort: 1, active: true, orientation: 'auto' }

export default function VideosTab() {
  const { data, refetch } = useLiveShared('videos')
  const [localVideos, setLocalVideos] = useState(() => readLocalVideos())
  const [deletedIds, setDeletedIds] = useState([])
  const [draft, setDraft] = useState(null)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [err, setErr] = useState('')
  const [warn, setWarn] = useState('')
  const [msg, setMsg] = useState('')
  const fileRef = useRef(null)

  useEffect(() => {
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LOCAL_VIDEOS_KEY) setLocalVideos(readLocalVideos())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const videos = useMemo(() => {
    const remoteList = Array.isArray(data) ? data.filter(Boolean) : []
    const map = new Map()

    for (const r of remoteList) {
      if (r?.id && !deletedIds.includes(String(r.id))) {
        map.set(String(r.id), r)
      }
    }
    for (const loc of localVideos) {
      if (loc?.id && !deletedIds.includes(String(loc.id))) {
        const prev = map.get(String(loc.id))
        map.set(String(loc.id), prev ? { ...prev, ...loc } : loc)
      }
    }

    return Array.from(map.values()).sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0))
  }, [data, localVideos, deletedIds])

  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2500) }

  const save = async () => {
    if (!draft) return
    setErr('')
    setWarn('')
    const videoId = draft.id || `video_${Date.now().toString(36)}`
    const payload = {
      id: videoId,
      title: String(draft.title || '').trim(),
      caption: String(draft.caption || '').trim(),
      poster: String(draft.poster || '').trim(),
      videoUrl: String(draft.videoUrl || '').trim(),
      sort: Number(draft.sort) || 0,
      active: draft.active !== false,
      orientation: ['portrait', 'landscape'].includes(draft.orientation) ? draft.orientation : 'auto',
    }
    if (!payload.title) return setErr('اكتب عنوان المقطع')
    if (!payload.videoUrl) return setErr('أضف رابط المقطع أو ارفع ملف فيديو')

    setSaving(true)
    try {
      const nextLocal = (() => {
        const exists = localVideos.some((x) => String(x.id) === String(videoId))
        const updated = exists
          ? localVideos.map((x) => (String(x.id) === String(videoId) ? { ...x, ...payload } : x))
          : [...localVideos, payload]
        writeLocalVideos(updated)
        return updated
      })()
      setLocalVideos(nextLocal)
      setDeletedIds((prev) => prev.filter((x) => String(x) !== String(videoId)))

      let syncedRemote = false
      try {
        if (draft.id) await db.updateShared('videos', draft.id, payload)
        else await db.insertShared('videos', payload, videoId, { visibleTo: 'public' })
        syncedRemote = true
        if (typeof refetch === 'function') {
          await refetch()
        }
      } catch (e) {
        setWarn(
          e?.message
            ? `تم حفظ المقطع محليًا، لكن تعذر تثبيته على السيرفر: ${e.message}`
            : 'تم حفظ المقطع محليًا، لكن تعذر تثبيته على السيرفر.',
        )
      }

      setDraft(null)
      if (syncedRemote) {
        flash('تم حفظ المقطع وتثبيته على السيرفر')
      }
    } finally {
      setSaving(false)
    }
  }

  const remove = async (row) => {
    if (!window.confirm(`حذف "${row.title}"؟`)) return
    setErr('')
    setWarn('')
    const filteredLocal = localVideos.filter((x) => String(x.id) !== String(row.id))
    writeLocalVideos(filteredLocal)
    setLocalVideos(filteredLocal)
    setDeletedIds((prev) => [...prev, String(row.id)])

    try {
      await db.deleteShared('videos', row.id)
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

  const uploadClip = async (file) => {
    if (!file) return
    setErr('')
    setWarn('')
    setUploading(true)
    try {
      const name = String(file.name || 'clip.mp4').replace(/[^\w.\-]+/g, '_')
      const { url } = await storage.upload(file, name)
      setDraft((d) => ({ ...(d || EMPTY), videoUrl: url }))
      flash('تم رفع المقطع')
    } catch (e) {
      setErr(
        e?.code === 'PAYLOAD_TOO_LARGE'
          ? 'حجم المقطع أكبر من الحد المسموح — اضغط المقطع أو قصّره قبل الرفع (يفضل أقل من 25 ميجابايت).'
          : e?.say || 'تعذر رفع المقطع، يمكنك لصق رابط مباشر للفيديو أو يوتيوب.',
      )
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const shell = document.getElementById('app-shell') || document.body

  return (
    <div className="space-y-4">
      {err && !draft && <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{err}</div>}
      {warn && <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-200">{warn}</div>}
      {msg && <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-200 flex items-center gap-1.5"><Check size={13} /> {msg}</div>}

      <div className="panel p-3">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="text-[12.5px] font-bold text-white/70 flex items-center gap-1.5">
            <VideoIcon size={14} className="text-primary" /> مقاطع البوفيهات المفتوحة ({videos.length})
          </div>
          <button
            type="button"
            onClick={() => { setErr(''); setWarn(''); setDraft({ ...EMPTY, sort: videos.length + 1 }) }}
            className="btn-gold px-2.5 py-1 text-[11px] flex items-center gap-1 shrink-0"
          >
            <Plus size={12} /> مقطع جديد
          </button>
        </div>

        <div className="mb-2.5 rounded-xl border border-primary/20 bg-primary/[0.06] px-3 py-2 text-[10.5px] text-white/55 leading-relaxed flex items-start gap-1.5">
          <Film size={12} className="text-primary mt-[2px] shrink-0" />
          <span>
            المقطع لا يعمل إلا بعد ضغط العميل على الصورة (تحميل خفيف ولا يستهلك باقة البيانات).
            يفضّل مقطع قصير مضغوط (10–30 ثانية)، أو رابط يوتيوب/فيميو بدل رفع مقطع كبير.
          </span>
        </div>

        <div className="space-y-1.5">
          {videos.map((v) => (
            <div key={v.id} className="flex items-center gap-2 rounded-xl border border-white/8 bg-white/[0.02] px-2.5 py-2">
              <div className="h-10 w-16 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0b0b0e] grid place-items-center">
                {v.poster
                  ? <img src={v.poster} alt="" loading="lazy" className="h-full w-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  : <Film size={14} className="text-primary/40" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`text-[12.5px] font-bold truncate ${v.active === false ? 'text-white/35 line-through' : ''}`}>{v.title}</div>
                <div className="text-[10.5px] text-white/40 truncate" dir="ltr">{v.videoUrl}</div>
              </div>
              <button type="button" onClick={() => { setErr(''); setWarn(''); setDraft({ ...v }) }} className="text-white/45 hover:text-primary p-1" aria-label="تعديل">
                <Pencil size={14} />
              </button>
              <button type="button" onClick={() => remove(v)} className="text-white/30 hover:text-rose-400 p-1" aria-label="حذف">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          {!videos.length && <div className="text-[11px] text-white/25 py-1">لا توجد مقاطع بعد.</div>}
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
              <h3 className="font-display gold-text text-lg">{draft.id ? 'تعديل المقطع' : 'مقطع جديد'}</h3>
              <button type="button" onClick={() => setDraft(null)} className="text-white/50 hover:text-white p-1" aria-label="إغلاق">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2.5">
              <input className="field" value={draft.title || ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="عنوان المقطع (مثال: بوفيه مفتوح — ليلة عرس)" />
              <textarea className="field" rows={2} value={draft.caption || ''} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} placeholder="وصف مختصر يظهر تحت العنوان (اختياري)" />

              <ImagePicker
                label="صورة الغلاف (تظهر قبل التشغيل)"
                value={draft.poster || ''}
                onChange={(url) => setDraft({ ...draft, poster: url })}
                hint="صورة عريضة من داخل البوفيه — تُحمّل بسرعة ولا تُشغّل الفيديو إلا عند الضغط."
              />

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5 space-y-2">
                <div className="text-[11.5px] font-bold text-white/70 flex items-center gap-1.5">
                  <Link2 size={13} className="text-primary" /> رابط المقطع
                </div>
                <input
                  className="field text-[12px]"
                  dir="ltr"
                  value={draft.videoUrl || ''}
                  onChange={(e) => setDraft({ ...draft, videoUrl: e.target.value })}
                  placeholder="https://youtu.be/… أو https://…/clip.mp4"
                />
                <div className="text-[10px] text-white/35 leading-relaxed">
                  يقبل روابط يوتيوب وفيميو وملفات MP4/WebM المباشرة.
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-[11px] font-bold text-primary disabled:opacity-60"
                  >
                    {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                    {uploading ? 'جارٍ الرفع…' : 'رفع مقطع من الجهاز'}
                  </button>
                  <span className="text-[10px] text-white/30">يفضل أقل من 25 ميجابايت</span>
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(e) => uploadClip(e.target.files?.[0])}
                />
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
                <div className="text-[11.5px] font-bold text-white/70 mb-1.5">اتجاه المقطع (طريقة العرض)</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { key: 'auto', label: 'تلقائي' },
                    { key: 'portrait', label: 'طولي ٩:١٦' },
                    { key: 'landscape', label: 'عريض ١٦:٩' },
                  ].map((opt) => {
                    const active = (draft.orientation || 'auto') === opt.key
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setDraft({ ...draft, orientation: opt.key })}
                        className={`rounded-lg border px-1.5 py-2 text-[11px] font-bold transition-colors ${
                          active
                            ? 'border-primary bg-primary/15 text-primary'
                            : 'border-white/12 bg-white/[0.02] text-white/55'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
                <div className="mt-1.5 text-[10px] text-white/35 leading-relaxed">
                  «تلقائي» يختار الاتجاه من المقطع أو صورة الغلاف تلقائيًا — غيّره فقط لو ظهر المقطع بأبعاد غير مناسبة.
                </div>
              </div>

              <input className="field" value={draft.sort ?? 1} inputMode="numeric" onChange={(e) => setDraft({ ...draft, sort: e.target.value })} placeholder="الترتيب" />

              <div className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2">
                <span className="text-[12px] font-bold text-white/70">ظاهر في التطبيق</span>
                <Toggle on={draft.active !== false} onChange={() => setDraft({ ...draft, active: draft.active === false })} />
              </div>
            </div>

            {err && <p className="mt-2 text-[11.5px] text-rose-300">{err}</p>}

            <button type="button" onClick={save} disabled={saving || uploading} className="btn-gold w-full py-3 mt-3 text-[14px] flex items-center justify-center gap-2">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} حفظ
            </button>
          </div>
        </div>,
        shell,
      )}
    </div>
  )
}
