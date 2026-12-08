import { useCallback, useEffect, useState } from 'react'
import { Flame, Sparkles, Tag, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { db } from '../lib/db'
import { money } from '../constants'

const LOCAL_OFFERS_KEY = 'fakhama_offers_v1'
const DELETED_OFFERS_KEY = 'fakhama_deleted_offers_v1'

function readOffers(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function cleanImageUrl(row) {
  if (!row || typeof row !== 'object') return ''
  const raw =
    row.image ||
    row.imageUrl ||
    row.image_url ||
    row.url ||
    row.data?.image ||
    row.data?.imageUrl ||
    ''
  const str = typeof raw === 'string' ? raw.trim() : ''
  if (!str || str.startsWith('blob:')) return ''
  return str
}

function normalizeOffer(row) {
  if (!row || typeof row !== 'object') return null
  const base = row.data && typeof row.data === 'object' ? { ...row.data, ...row } : row
  const id = base.id != null ? String(base.id).trim() : ''
  const title = String(base.title || base.name || '').trim()
  if (!id && !title) return null

  return {
    id: id || title,
    title,
    desc: String(base.desc || base.description || '').trim(),
    badge: String(base.badge || '').trim(),
    price: base.price !== '' && base.price != null ? Number(base.price) : null,
    oldPrice: base.oldPrice !== '' && base.oldPrice != null ? Number(base.oldPrice) : null,
    image: cleanImageUrl(base),
    sort: Number(base.sort) || 0,
    active: base.active !== false,
  }
}

export default function OffersPage() {
  const [remoteOffers, setRemoteOffers] = useState([])
  const [localOffers, setLocalOffers] = useState(() => readOffers(LOCAL_OFFERS_KEY))
  const [deletedIds, setDeletedIds] = useState(() => readOffers(DELETED_OFFERS_KEY).map(String))
  const [brokenImages, setBrokenImages] = useState({})
  const [loading, setLoading] = useState(true)

  const loadOffers = useCallback(async () => {
    setLoading(true)
    try {
      if (typeof db?.listShared === 'function') {
        const rows = await db.listShared('offers')
        if (Array.isArray(rows)) {
          setRemoteOffers(rows.map(normalizeOffer).filter(Boolean))
        }
      }
    } catch {
      // الاعتماد على المتاح محلياً عند تعذر الجلب
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOffers()
  }, [loadOffers])

  useEffect(() => {
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LOCAL_OFFERS_KEY) setLocalOffers(readOffers(LOCAL_OFFERS_KEY))
      if (!e || !e.key || e.key === DELETED_OFFERS_KEY) setDeletedIds(readOffers(DELETED_OFFERS_KEY).map(String))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const offers = (() => {
    const deletedSet = new Set(deletedIds.map(String))
    const map = new Map()

    for (const r of remoteOffers) {
      if (!r || deletedSet.has(String(r.id))) continue
      map.set(String(r.id), r)
    }

    for (const loc of localOffers) {
      const norm = normalizeOffer(loc)
      if (!norm || deletedSet.has(String(norm.id))) continue
      const prev = map.get(String(norm.id))
      map.set(String(norm.id), prev ? { ...prev, ...norm, image: norm.image || prev.image } : norm)
    }

    return Array.from(map.values())
      .filter((o) => o.active !== false)
      .sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0))
  })()

  return (
    <div className="px-4 py-4 pb-24 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div>
          <h1 className="font-display gold-text text-xl md:text-2xl flex items-center gap-2">
            <Flame size={20} className="text-primary" />
            العروض والباقات
          </h1>
          <p className="text-[11.5px] text-white/45 mt-0.5">
            أحدث العروض المتاحة من بيت الفخامة
          </p>
        </div>

        <Link
          to="/"
          className="btn-ghost px-3 py-1.5 text-[12px] font-bold inline-flex items-center gap-1.5"
        >
          <span>المنيو</span>
          <ArrowLeft size={14} />
        </Link>
      </div>

      {loading && !offers.length ? (
        <div className="space-y-3">
          <div className="h-44 rounded-2xl bg-white/[0.04] animate-pulse" />
          <div className="h-44 rounded-2xl bg-white/[0.04] animate-pulse" />
        </div>
      ) : offers.length === 0 ? (
        <div className="panel p-8 text-center rounded-3xl border border-primary/20 bg-[#101015]">
          <div className="mx-auto mb-3 h-12 w-12 rounded-2xl border border-primary/30 bg-primary/10 text-primary grid place-items-center">
            <Sparkles size={22} />
          </div>
          <h2 className="text-[15px] font-extrabold text-white">لا توجد عروض مضافة حالياً</h2>
          <p className="text-[12px] text-white/45 mt-1 max-w-sm mx-auto leading-relaxed">
            سيتم نشر العروض الجديدة هنا فور إضافتها وتفعيلها من لوحة الإدارة.
          </p>
          <Link
            to="/"
            className="btn-gold inline-flex items-center gap-1.5 px-4 py-2.5 mt-4 text-[12.5px] font-extrabold rounded-xl"
          >
            تصفح المنيو الآن
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {offers.map((offer) => {
            const hasImg = Boolean(offer.image) && !brokenImages[offer.id]
            return (
              <article
                key={offer.id}
                className="rounded-2xl border border-primary/20 bg-[#121217] overflow-hidden flex flex-col shadow-[0_14px_34px_-18px_rgba(0,0,0,0.85)]"
              >
                <div className="relative h-48 w-full bg-[#0b0b0e] overflow-hidden border-b border-white/8">
                  {hasImg ? (
                    <img
                      src={offer.image}
                      alt={offer.title}
                      loading="lazy"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [offer.id]: true }))
                      }
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full bg-[radial-gradient(120%_100%_at_50%_0%,#2a220e_0%,#121216_70%,#09090b_100%)] flex flex-col items-center justify-center p-4 text-center">
                      <Tag size={24} className="text-primary/80 mb-1.5" />
                      <span className="font-display gold-text text-lg">{offer.title}</span>
                    </div>
                  )}

                  {offer.badge && (
                    <span className="absolute top-2.5 right-2.5 rounded-full border border-[#f8e7b0]/60 bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#17130a] shadow">
                      {offer.badge}
                    </span>
                  )}
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h2 className="text-[15px] font-extrabold text-white leading-snug">
                      {offer.title}
                    </h2>
                    {offer.desc && (
                      <p className="text-[12px] text-white/60 mt-1 leading-relaxed">
                        {offer.desc}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-white/8">
                    <div className="flex items-baseline gap-2">
                      {offer.price != null && offer.price > 0 && (
                        <span className="text-[14px] font-extrabold text-primary">
                          {money(offer.price)}
                        </span>
                      )}
                      {offer.oldPrice != null && offer.oldPrice > 0 && (
                        <span className="text-[11.5px] text-white/35 line-through">
                          {money(offer.oldPrice)}
                        </span>
                      )}
                    </div>

                    <Link
                      to="/"
                      className="text-[11.5px] font-bold text-primary hover:underline"
                    >
                      اطلب من المنيو
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
