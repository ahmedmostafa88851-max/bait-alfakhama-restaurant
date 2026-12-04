import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { Play, X, Video as VideoIcon, Film, Sparkles } from 'lucide-react'
import { useVideos } from '../hooks/useSite'
import SmartImage from './SmartImage'

// تحويل رابط الفيديو إلى مصدر قابل للتشغيل:
// • يوتيوب / فيميو → مشغّل مدمج (iframe) يُحمّل فقط عند الضغط
// • رابط ملف مباشر (mp4 / webm / mov) → مشغّل الفيديو الأصلي
function resolveVideo(url) {
  const raw = String(url || '').trim()
  if (!raw) return null

  const yt =
    raw.match(/(?:youtube\.com\/watch\?[^#]*v=)([\w-]{6,})/i) ||
    raw.match(/youtu\.be\/([\w-]{6,})/i) ||
    raw.match(/youtube\.com\/(?:shorts|embed|live)\/([\w-]{6,})/i)
  if (yt) {
    return {
      kind: 'iframe',
      src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0&playsinline=1&modestbranding=1`,
    }
  }

  const vimeo = raw.match(/vimeo\.com\/(?:video\/)?(\d+)/i)
  if (vimeo) {
    return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1` }
  }

  if (/\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(raw) || /^https?:\/\//i.test(raw)) {
    return { kind: 'video', src: raw }
  }
  return null
}

function Poster({ src, title }) {
  const cleanSrc = typeof src === 'string' ? src.trim() : ''
  const [state, setState] = useState(cleanSrc ? 'loading' : 'missing')

  useEffect(() => {
    setState(cleanSrc ? 'loading' : 'missing')
  }, [cleanSrc])

  return (
    <div className="absolute inset-0 z-0">
      {state === 'loading' && (
        <div className="absolute inset-0 bg-[#121216] animate-pulse" />
      )}
      {cleanSrc && state !== 'error' && (
        <SmartImage
          src={cleanSrc}
          alt=""
          loading="lazy"
          decoding="async"
          onLoad={() => setState('ok')}
          onAllFailed={() => setState('error')}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04] ${state === 'ok' ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      {state !== 'ok' && (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(120%_100%_at_50%_0%,#241d10_0%,#121216_60%,#0a0a0c_100%)]">
          <Film size={26} className="text-primary/45" strokeWidth={1.6} />
          {title && state === 'missing' && (
            <span className="sr-only">{title}</span>
          )}
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-[#08080a] via-[#08080a]/35 to-transparent" />
    </div>
  )
}

// اتجاه المقطع: إجباري من لوحة التحكم، أو تخمين تلقائي أولي
function initialOrientation(item) {
  const forced = item?.orientation
  if (forced === 'portrait' || forced === 'landscape') return forced
  const url = String(item?.videoUrl || '')
  if (/youtube\.com\/(?:shorts|live)\//i.test(url)) return 'portrait'
  if (/^\/\/.*shorts/i.test(url)) return 'portrait'
  return null
}

function Lightbox({ item, onClose }) {
  const navigate = useNavigate()
  const resolved = resolveVideo(item.videoUrl)
  const [ready, setReady] = useState(false)
  const forced = item?.orientation === 'portrait' || item?.orientation === 'landscape'
  const [orientation, setOrientation] = useState(() => initialOrientation(item))

  const isPortrait = orientation === 'portrait'
  const orient = (next) => { if (!forced) setOrientation((prev) => (prev === next ? prev : next)) }

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  useEffect(() => {
    if (forced || orientation || !item.poster) return
    let alive = true
    const probe = new Image()
    probe.onload = () => {
      if (!alive) return
      if (probe.naturalHeight > probe.naturalWidth * 1.04) orient('portrait')
    }
    probe.src = item.poster
    return () => { alive = false }
  }, [item.poster, forced, orientation])

  if (!resolved) return null

  const frameStyle = isPortrait
    ? {
        aspectRatio: '9 / 16',
        width: 'min(100%, 430px, max(170px, calc((var(--visual-height, 100dvh) - 11.25rem) * 9 / 16)))',
      }
    : {
        aspectRatio: '16 / 9',
        width: 'min(100%, max(260px, calc((var(--visual-height, 100dvh) - 10rem) * 16 / 9)))',
      }

  const bookingKind = item?.bookingType === 'royal' ? 'royal' : 'buffet'

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex flex-col p-3 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] pt-[calc(env(safe-area-inset-top,0px)+0.75rem)] md:p-8"
      style={{ height: 'var(--visual-height, 100dvh)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={item.title || 'مقطع فيديو'}
    >
      <div
        className="flex h-full w-full flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* الترويسة: العنوان والوصف وزر الإغلاق — تبقى ظاهرة دائمًا */}
        <div className="shrink-0 flex items-start justify-between gap-3 pb-2 md:pb-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-display gold-text text-[15px] md:text-xl leading-snug line-clamp-2">{item.title}</h3>
            {item.caption && (
              <p className="mt-0.5 text-[11px] md:text-[12px] text-white/55 leading-snug line-clamp-1">
                {item.caption}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="shrink-0 grid h-10 w-10 place-items-center rounded-full border border-primary/45 bg-[#0d0d10]/95 text-primary hover:bg-primary/15 active:scale-95 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* منطقة المقطع: تتوسّط المساحة المتبقية وتتكيّف مع اتجاه الفيديو */}
        <div className="flex-1 min-h-0 flex items-center justify-center">
          <div
            style={frameStyle}
            className={`relative max-h-full overflow-hidden rounded-2xl border border-primary/30 bg-black shadow-[0_30px_70px_-30px_rgba(0,0,0,1)] transition-[width] duration-200 ${
              isPortrait ? '' : 'max-w-3xl'
            }`}
          >
            {!ready && (
              <div className="absolute inset-0 z-[1] grid place-items-center bg-[#0c0c10]">
                <span className="text-[11.5px] text-white/45">جارٍ تحميل المقطع…</span>
              </div>
            )}
            {resolved.kind === 'iframe' ? (
              <iframe
                src={resolved.src}
                title={item.title || 'مقطع فيديو'}
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                onLoad={() => setReady(true)}
              />
            ) : (
              <video
                src={resolved.src}
                poster={item.poster || undefined}
                controls
                autoPlay
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget
                  if (v.videoHeight > v.videoWidth * 1.04) orient('portrait')
                  else if (v.videoWidth > v.videoHeight * 1.04) orient('landscape')
                }}
                onLoadedData={() => setReady(true)}
                className="absolute inset-0 h-full w-full bg-black object-contain"
              />
            )}
          </div>
        </div>

        <div className="shrink-0 pt-2 flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onClose()
              navigate(`/booking?type=${bookingKind}`)
            }}
            className="btn-gold px-4 py-2 text-[12px] inline-flex items-center gap-1.5"
          >
            <Sparkles size={13} /> احجز بوفيهك أو سفرتك الملكية الآن
          </button>
          <p className="text-center text-[10.5px] text-white/35 leading-snug">
            اضغط خارج المقطع أو زر الإغلاق للرجوع للمنيو
          </p>
        </div>
      </div>
    </div>,
    document.getElementById('app-shell') || document.body,
  )
}

export default function VideoShowcase() {
  const { videos } = useVideos()
  const [playing, setPlaying] = useState(null)

  return (
    <section id="buffet-videos" className="mt-12 md:mt-16">
      {/* فاصل ذهبي متناسق مع بقية الأقسام */}
      <div className="mb-4 flex items-center gap-2.5">
        <span className="h-px flex-1 gold-line opacity-80" />
        <span className="h-1.5 w-1.5 rotate-45 bg-primary/70 shadow-[0_0_10px_rgba(212,164,23,0.7)]" />
        <span className="h-px flex-1 gold-line opacity-80" />
      </div>

      <div className="flex items-center gap-2 mb-3">
        <span className="h-9 w-9 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary shrink-0">
          <VideoIcon size={17} />
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-xl md:text-2xl gold-text leading-tight">مقاطع فيديو البوفيهات المفتوحة</h2>
          <p className="text-[11px] md:text-[12px] text-white/50 leading-relaxed">
            لقطات حقيقية من بوفيهاتنا المفتوحة، والسفر الملكية، وتجهيز المناسبات — شاهد قبل تحجز.
          </p>
        </div>
      </div>

      {!videos.length ? (
        <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-[linear-gradient(160deg,rgba(255,255,255,0.045)_0%,rgba(255,255,255,0.01)_55%,rgba(212,164,23,0.06)_100%)] px-4 py-8 text-center">
          <div className="mx-auto mb-2 grid h-12 w-12 place-items-center rounded-full border border-primary/35 bg-primary/10 text-primary">
            <Film size={20} />
          </div>
          <p className="font-display gold-text text-[15px]">قريبًا… مقاطع البوفيهات المفتوحة</p>
          <p className="mt-1 text-[11.5px] text-white/50 leading-relaxed max-w-md mx-auto">
            نجهّز لكم لقطات من البوفيهات والسفر الملكية. للاستفسار والحجز الآن تواصل معنا على أرقام المطعم بالأسفل.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {videos.map((v) => {
            const linkable = !!resolveVideo(v.videoUrl)
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => linkable && setPlaying(v)}
                className={`group relative aspect-video w-full overflow-hidden rounded-2xl border border-primary/25 bg-[#0d0d10] text-right transition-colors ${
                  linkable ? 'hover:border-primary/55 active:scale-[0.99]' : 'opacity-70'
                }`}
              >
                <Poster src={v.poster} title={v.title} />

                {/* زر التشغيل الذهبي */}
                <span className="absolute inset-0 z-[2] grid place-items-center">
                  <span className="grid h-12 w-12 place-items-center rounded-full border border-[#f8e7b0]/55 bg-[#08080a]/55 text-primary backdrop-blur-[2px] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.95)] transition-transform group-hover:scale-110">
                    <Play size={18} className="translate-x-[1px]" fill="currentColor" strokeWidth={1.5} />
                  </span>
                </span>

                <span className="absolute inset-x-0 bottom-0 z-[2] p-2.5">
                  <span className="block text-[12.5px] md:text-[13px] font-bold text-white leading-snug line-clamp-1">
                    {v.title}
                  </span>
                  {v.caption && (
                    <span className="mt-0.5 block text-[10.5px] text-white/60 leading-snug line-clamp-2">
                      {v.caption}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      )}

      {playing && <Lightbox item={playing} onClose={() => setPlaying(null)} />}
    </section>
  )
}
