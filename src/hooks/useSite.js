import { useEffect, useState } from 'react'
import { useLiveShared } from '../lib/useLive'
import { BRAND, CATEGORIES, PHONE_NUMBERS, WHATSAPP_NUMBERS } from '../constants'

export const DEFAULT_SETTINGS = {
  id: 'site',
  restaurantName: BRAND.name,
  tagline: BRAND.tagline,
  isOpen: true,
  deliveryFee: 10,
  minOrder: 0,
  deliveryTime: '45 - 60 دقيقة',
  pickupTime: '20 - 30 دقيقة',
  deliveryNote: 'رسوم التوصيل تُضاف تلقائيًا عند اختيار التوصيل.',
  whatsapp: WHATSAPP_NUMBERS,
  phones: PHONE_NUMBERS,
  address: 'المملكة العربية السعودية',
  closedMessage: 'المطعم مغلق حاليًا، تستطيع تصفح المنيو.',
  logo: '',
  coverImage: '',
  // شدّة تعتيم خلفية الواجهة (0 = صورة مكشوفة تمامًا، 100 = تعتيم كامل)
  coverOpacity: 32,
  // تأطير صورة الواجهة: top | center | bottom
  coverPosition: 'center',
  // تدرج تعتيم من الأعلى (شفاف) إلى الأسفل (أقصى كثافة = coverOpacity)
  coverGradient: true,
  categoryImages: {},
}

export const DEFAULT_COUPONS = [
  {
    id: 'fakhama10',
    code: 'FAKHAMA10',
    type: 'percent',
    value: 10,
    active: true,
  },
]

// توحيد شكل السجل سواء كانت الحقول مباشرة على العنصر أو داخل .data
function normalizeRow(row) {
  if (!row || typeof row !== 'object') return null
  const inner = row.data && typeof row.data === 'object' ? row.data : {}
  const merged = {
    ...inner,
    ...row,
    name: inner.name ?? row.name,
    desc: inner.desc ?? row.desc,
    image: inner.image ?? row.image,
    price: inner.price ?? row.price,
    options: inner.options ?? row.options,
    category: inner.category ?? row.category,
    available: inner.available ?? row.available,
    sort: inner.sort ?? row.sort,
    badge: inner.badge ?? row.badge,
    priceOnRequest: inner.priceOnRequest ?? row.priceOnRequest,
    active: inner.active ?? row.active,
    code: inner.code ?? row.code,
    type: inner.type ?? row.type,
    value: inner.value ?? row.value,
    videoUrl: inner.videoUrl ?? row.videoUrl,
    restaurantName: inner.restaurantName ?? row.restaurantName,
    tagline: inner.tagline ?? row.tagline,
    isOpen: inner.isOpen ?? row.isOpen,
    deliveryFee: inner.deliveryFee ?? row.deliveryFee,
    minOrder: inner.minOrder ?? row.minOrder,
    deliveryTime: inner.deliveryTime ?? row.deliveryTime,
    pickupTime: inner.pickupTime ?? row.pickupTime,
    deliveryNote: inner.deliveryNote ?? row.deliveryNote,
    whatsapp: inner.whatsapp ?? row.whatsapp,
    phones: inner.phones ?? row.phones,
    address: inner.address ?? row.address,
    closedMessage: inner.closedMessage ?? row.closedMessage,
    logo: inner.logo ?? row.logo,
    coverImage: inner.coverImage ?? row.coverImage,
    coverOpacity: inner.coverOpacity ?? row.coverOpacity,
    coverPosition: inner.coverPosition ?? row.coverPosition,
    coverGradient: inner.coverGradient ?? row.coverGradient,
    categoryImages: inner.categoryImages ?? row.categoryImages,
  }
  merged.id = inner.id || row.id
  return merged
}

function normalizeList(rows) {
  if (!Array.isArray(rows)) return []
  return rows.map(normalizeRow).filter(Boolean)
}

function useFallbackJson(url, shouldLoad) {
  const [items, setItems] = useState([])
  const [loadingFallback, setLoadingFallback] = useState(false)

  useEffect(() => {
    if (!shouldLoad) {
      setItems([])
      setLoadingFallback(false)
      return
    }
    let active = true
    setLoadingFallback(true)
    fetch(url, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : []))
      .then((json) => {
        if (!active) return
        setItems(normalizeList(json))
      })
      .catch(() => {
        if (active) setItems([])
      })
      .finally(() => {
        if (active) setLoadingFallback(false)
      })

    return () => {
      active = false
    }
  }, [url, shouldLoad])

  return { fallbackItems: items, loadingFallback }
}

export function useSettings() {
  const { data, loading, refetch } = useLiveShared('settings')
  const liveNormalized = normalizeList(data)
  const liveFound = liveNormalized.find((r) => r && r.id === 'site') || null

  const needFallback = !loading && !liveFound
  const { fallbackItems, loadingFallback } = useFallbackJson('/data/settings.json', needFallback)
  const fallbackFound = fallbackItems.find((r) => r && r.id === 'site') || fallbackItems[0] || null

  const found = liveFound || fallbackFound

  const settings = found
    ? {
        ...DEFAULT_SETTINGS,
        ...found,
        whatsapp:
          Array.isArray(found.whatsapp) && found.whatsapp.length
            ? found.whatsapp
            : DEFAULT_SETTINGS.whatsapp,
        phones:
          Array.isArray(found.phones) && found.phones.length
            ? found.phones
            : DEFAULT_SETTINGS.phones,
        categoryImages:
          found.categoryImages && typeof found.categoryImages === 'object'
            ? { ...DEFAULT_SETTINGS.categoryImages, ...found.categoryImages }
            : DEFAULT_SETTINGS.categoryImages,
      }
    : DEFAULT_SETTINGS

  return {
    settings,
    loading: loading || (needFallback && loadingFallback),
    refetch,
  }
}

const CATEGORY_ORDER = CATEGORIES.map((c) => c.key)

function categoryRank(category) {
  const idx = CATEGORY_ORDER.indexOf(category)
  return idx === -1 ? CATEGORY_ORDER.length + 1 : idx
}

export function sortMenu(rows) {
  const list = Array.isArray(rows) ? rows : []
  return [...list].sort((a, b) => {
    const ca = categoryRank(a?.category)
    const cb = categoryRank(b?.category)
    if (ca !== cb) return ca - cb
    return (Number(a?.sort) || 0) - (Number(b?.sort) || 0)
  })
}

export function useMenu() {
  const { data, loading, refetch } = useLiveShared('menu')
  const liveRows = normalizeList(data)
  const needFallback = !loading && liveRows.length === 0
  const { fallbackItems, loadingFallback } = useFallbackJson('/data/menu.json', needFallback)

  const rows = liveRows.length ? liveRows : fallbackItems
  return {
    menu: sortMenu(rows),
    loading: loading || (needFallback && loadingFallback),
    refetch,
    count: rows.length,
  }
}

export function useBanners() {
  const { data, loading } = useLiveShared('banners')
  const liveRows = normalizeList(data)
  const needFallback = !loading && liveRows.length === 0
  const { fallbackItems } = useFallbackJson('/data/banners.json', needFallback)

  const sourceRows = liveRows.length ? liveRows : fallbackItems
  const rows = sourceRows
    .filter((b) => b && b.active !== false)
    .sort((a, b) => (Number(a?.sort) || 0) - (Number(b?.sort) || 0))
  return { banners: rows, loading }
}

export function useVideos() {
  const { data, loading, refetch } = useLiveShared('videos')
  const rows = normalizeList(data)
    .filter((v) => v && v.active !== false && String(v.videoUrl || '').trim())
    .sort((a, b) => (Number(a?.sort) || 0) - (Number(b?.sort) || 0))
  return { videos: rows, loading, refetch }
}

export function useCoupons() {
  const { data, loading } = useLiveShared('coupons')
  const liveRows = normalizeList(data)
  const byCode = new Map()

  for (const item of DEFAULT_COUPONS) {
    const key = String(item?.code || '').trim().toUpperCase()
    if (key) byCode.set(key, item)
  }

  for (const item of liveRows) {
    const key = String(item?.code || '').trim().toUpperCase()
    if (key) byCode.set(key, item)
  }

  return { coupons: Array.from(byCode.values()), loading }
}

export function findCoupon(coupons, code) {
  const wanted = String(code || '').trim().toUpperCase()
  if (!wanted) return null
  return (
    (Array.isArray(coupons) ? coupons : []).find(
      (c) => c && c.active !== false && String(c.code || '').trim().toUpperCase() === wanted,
    ) || null
  )
}
