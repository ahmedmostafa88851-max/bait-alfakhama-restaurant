import { useRef, useState } from 'react'
import { ImagePlus, Loader2, Link2, Trash2, Upload, Check } from 'lucide-react'
import { storage } from '../lib/storage'

const SUPABASE_URL = 'https://hgvdfxwryrgiltjeojiw.supabase.co'
const SUPABASE_KEY = 'sb_publishable_22uvtFKPYNze_6kRmn-ilg_CL5FlJt8'
const BUCKET_NAME = 'menu-images'

// ضغط الصورة الكبيرة فقط لتسريع التحميل مع الحفاظ على باقي الصيغ والأحجام
async function prepare(file) {
  if (!file || !String(file.type || '').startsWith('image/')) {
    return {
      blob: file,
      name: file?.name || 'image',
      contentType: file?.type || 'application/octet-stream',
    }
  }

  // بعض الصيغ مثل GIF أو SVG أو WebP نرفعها كما هي بدون تحويل لتفادي فقدان الحركة أو الجودة
  const keepOriginal = ['image/gif', 'image/svg+xml', 'image/webp'].includes(
    String(file.type || '').toLowerCase()
  )
  if (keepOriginal) {
    return {
      blob: file,
      name: file.name || 'image',
      contentType: file.type || 'application/octet-stream',
    }
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('decode'))
      i.src = objectUrl
    })
    const max = 1600
    const scale = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1))
    if (scale >= 1 && file.size < 900 * 1024) {
      return {
        blob: file,
        name: file.name || 'image.jpg',
        contentType: file.type || 'image/jpeg',
      }
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round((img.naturalWidth || 1) * scale))
    canvas.height = Math.max(1, Math.round((img.naturalHeight || 1) * scale))
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', 0.85))
    if (!blob) {
      return {
        blob: file,
        name: file.name || 'image.jpg',
        contentType: file.type || 'image/jpeg',
      }
    }
    const base = String(file.name || 'image').replace(/\.[^.]+$/, '')
    return {
      blob,
      name: `${base}.jpg`,
      contentType: 'image/jpeg',
    }
  } catch {
    return {
      blob: file,
      name: file?.name || 'image',
      contentType: file?.type || 'application/octet-stream',
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

async function uploadToSupabaseBucket(blob, originalName, contentType) {
  const cleanExt = String(originalName || '')
    .split('.')
    .pop()
    ?.replace(/[^a-zA-Z0-9]/g, '')
    .toLowerCase()
  const fallbackExt =
    contentType && contentType.includes('/') ? contentType.split('/')[1].split('+')[0] : 'bin'
  const ext = cleanExt || fallbackExt || 'bin'
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const objectPath = `items/${uniqueName}`

  const uploadEndpoint = `${SUPABASE_URL}/storage/v1/object/${BUCKET_NAME}/${objectPath}`
  const res = await fetch(uploadEndpoint, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`,
      'Content-Type': contentType || 'application/octet-stream',
      'x-upsert': 'true',
    },
    body: blob,
  })

  if (!res.ok) {
    const errText = await res.text().catch(() => '')
    throw new Error(errText || `Upload failed (${res.status})`)
  }

  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${objectPath}`
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('read_failed'))
    reader.readAsDataURL(blob)
  })
}

export default function ImagePicker({ value, onChange, label, hint, square = false, disabled = false }) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [warn, setWarn] = useState('')
  const [broken, setBroken] = useState(false)
  const [urlMode, setUrlMode] = useState(false)
  const [urlDraft, setUrlDraft] = useState('')

  const pick = () => {
    setErr('')
    setWarn('')
    inputRef.current?.click()
  }

  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setErr('')
    setWarn('')
    try {
      const { blob, name, contentType } = await prepare(file)

      // 1) المحاولة الأساسية المباشرة على Supabase Storage bucket: menu-images
      try {
        const publicUrl = await uploadToSupabaseBucket(blob, name, contentType)
        if (publicUrl) {
          setBroken(false)
          setWarn('')
          onChange(publicUrl)
          return
        }
      } catch (supaErr) {
        console.warn('Supabase bucket upload error:', supaErr)
      }

      // 2) محاولة احتياطية عبر storage.upload لو كان مهيأ
      try {
        const res = await storage?.upload?.(blob, name)
        if (res?.url) {
          setBroken(false)
          setWarn('')
          onChange(res.url)
          return
        }
      } catch {
        // تجاهل والانتقال للمعاينة المؤقتة
      }

      const dataUrl = await blobToDataUrl(blob)
      if (!dataUrl) throw new Error('empty_data_url')
      setBroken(false)
      onChange(dataUrl)
      setWarn('تم عرض الصورة مؤقتًا، لكن تعذر رفعها كرابط دائم على السيرفر. جرّب مرة أخرى أو أدخل رابطًا مباشرًا.')
    } catch (e2) {
      setErr(e2?.say || 'تعذر تجهيز الصورة، جرّب صورة أخرى أو أدخل رابطًا مباشرًا')
    } finally {
      setBusy(false)
    }
  }

  const applyUrl = () => {
    const u = String(urlDraft || '').trim()
    if (!u) return
    setBroken(false)
    setErr('')
    setWarn('')
    onChange(u)
    setUrlDraft('')
    setUrlMode(false)
  }

  const clear = () => {
    setBroken(false)
    setErr('')
    setWarn('')
    onChange('')
  }

  return (
    <div>
      {label && <div className="text-[11.5px] font-bold text-white/50 mb-1.5">{label}</div>}

      <div className={`flex gap-2.5 ${square ? 'items-start' : 'flex-col'}`}>
        <div
          className={`relative overflow-hidden rounded-2xl border border-white/12 bg-gradient-to-br from-[#1c1a13] to-[#0b0b0e] shrink-0 ${
            square ? 'h-20 w-20' : 'h-32 w-full'
          }`}
        >
          {value && !broken ? (
            <img
              src={value}
              alt=""
              className="h-full w-full object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <div className="h-full w-full grid place-items-center text-white/20">
              <ImagePlus size={26} />
            </div>
          )}
          {busy && (
            <div className="absolute inset-0 grid place-items-center bg-black/65">
              <Loader2 size={20} className="animate-spin text-primary" />
            </div>
          )}
        </div>

        <div className={`${square ? 'flex-1' : ''} flex flex-wrap gap-1.5`}>
          <button
            type="button"
            onClick={pick}
            disabled={busy || disabled}
            className="btn-gold px-3 py-2 text-[12px] flex items-center gap-1.5"
          >
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
            {value ? 'تغيير الصورة' : 'رفع صورة'}
          </button>

          <button
            type="button"
            onClick={() => setUrlMode((v) => !v)}
            disabled={disabled}
            className="btn-ghost px-3 py-2 text-[12px] font-bold flex items-center gap-1.5"
          >
            <Link2 size={13} /> رابط
          </button>

          {value && (
            <button
              type="button"
              onClick={clear}
              disabled={disabled}
              className="rounded-xl border border-rose-400/35 text-rose-300 px-3 py-2 text-[12px] font-bold flex items-center gap-1.5"
            >
              <Trash2 size={13} /> إزالة
            </button>
          )}
        </div>
      </div>

      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={upload} />

      {urlMode && (
        <div className="mt-2 flex gap-1.5">
          <input
            className="field flex-1"
            dir="ltr"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://…"
          />
          <button
            type="button"
            onClick={applyUrl}
            className="btn-ghost px-3 text-[12px] font-bold flex items-center gap-1"
          >
            <Check size={13} /> تطبيق
          </button>
        </div>
      )}

      {hint && !err && !warn && <p className="mt-1.5 text-[10px] text-white/30 leading-relaxed">{hint}</p>}
      {warn && !err && <p className="mt-1.5 text-[10.5px] text-amber-200 leading-relaxed">{warn}</p>}
      {err && <p className="mt-1.5 text-[10.5px] text-rose-300">{err}</p>}
    </div>
  )
}
