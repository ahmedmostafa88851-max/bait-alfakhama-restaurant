import { useEffect, useMemo, useState } from 'react'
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
  coverOpacity: 32,
  coverPosition: 'center',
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

const KEYS = {
  localMenu: 'fakhama_local_menu_v1',
  deletedMenu: 'fakhama_deleted_menu_v1',
  localBanners: 'fakhama_local_banners_v1',
  deletedBanners: 'fakhama_deleted_banners_v1',
  localCoupons: 'fakhama_local_coupons_v1',
  deletedCoupons: 'fakhama_deleted_coupons_v1',
  localVideos: 'fakhama_local_videos_v1',
  deletedVideos: 'fakhama_deleted_videos_v1',
}

function readStorageArray(key) {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function useSyncedStorage(localKey, deletedKey) {
  const [localItems, setLocalItems] = useState(() => readStorageArray(localKey))
  const [deletedIds, setDeletedIds] = useState(() =>
    deletedKey ? readStorageArray(deletedKey).map(String) : [],
  )

  useEffect(() => {
    const sync = () => {
      setLocalItems(readStorageArray(localKey))
      if (deletedKey) setDeletedIds(readStorageArray(deletedKey).map(String))
    }
    const onStorage = (e) => {
      if (!e || !e.key || e.key === localKey || (deletedKey && e.key === deletedKey)) {
        sync()
      }
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', sync)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', sync)
    }
  }, [localKey, deletedKey])

  return { localItems, deletedIds }
}

function mergeById(remoteList, localList, deletedIds) {
  const deletedSet = new Set((deletedIds || []).map(String))
  const map = new Map()

  for (const row of Array.isArray(remoteList) ? remoteList : []) {
    if (!row || row.id == null) continue
    const idStr = String(row.id)
    if (!deletedSet.has(idStr)) {
      map.set(idStr, row)
    }
  }

  for (const loc of Array.isArray(localList) ? localList : []) {
    if (!loc || loc.id == null) continue
    const idStr = String(loc.id)
    if (!deletedSet.has(idStr)) {
      const prev = map.get(idStr)
      const resolvedImg =
        String(loc.image || '').trim() || String(prev?.image || '').trim() || ''
      map.set(idStr, prev ? { ...prev, ...loc, image: resolvedImg } : loc)
    }
  }

  return Array.from(map.values())
}

function normalizeRow(row) {
  if (!row || typeof row !== 'object') return null
  const inner = row.data && typeof row.data === 'object' ? row.data : {}
  const rawCategory = inner.category ?? row.category ?? ''
  const cleanCategory = String(rawCategory).trim().toLowerCase()

  const merged = {
    ...inner,
    ...row,
    name: inner.name ?? row.name,
    desc: inner.desc ?? row.desc,
    image: String(inner.image ?? row.image ?? '').trim(),
    price: inner.price ?? row.price,
    options: inner.options ?? row.options,
    category: cleanCategory,
    available: inner.available ?? row.available ?? true,
    sort: inner.sort ?? row.sort ?? 0,
    badge: inner.badge ?? row.badge ?? '',
    priceOnRequest: inner.priceOnRequest ?? row.priceOnRequest ?? false,
    active: inner.active ?? row.active ?? true,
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

function useFallbackJson(url, shouldLoad = true) {
  const [items, setItems] = useState([])
  const [loadingFallback, setLoadingFallback] = useState(!!shouldLoad)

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
  const liveNormalized = useMemo(() => normalizeList(data), [data])
  const liveFound = useMemo(
    () => liveNormalized.find((r) => r && r.id === 'site') || liveNormalized[0] || null,
    [liveNormalized],
  )

  const needFallback = !loading && !liveFound
  const { fallbackItems, loadingFallback } = useFallbackJson('/data/settings.json', needFallback)
  const fallbackFound = fallbackItems.find((r) => r && r.id === 'site') || fallbackItems[0] || null

  const found = liveFound || fallbackFound

  const settings = useMemo(() => {
    if (!found) return DEFAULT_SETTINGS
    return {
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
  }, [found])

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
  const liveRows = useMemo(() => normalizeList(data), [data])
  // تحميل /data/menu.json دائماً لضمان عدم ضياع أي قسم في حال كانت بيانات السيرفر جزئية
  const { fallbackItems, loadingFallback } = useFallbackJson('/data/menu.json', true)
  const { localItems, deletedIds } = useSyncedStorage(KEYS.localMenu, KEYS.deletedMenu)

  const combinedRemote = useMemo(() => {
    const map = new Map()
    for (const item of fallbackItems) {
      if (item?.id != null) map.set(String(item.id), item)
    }
    for (const row of liveRows) {
      if (row?.id != null) {
        const key = String(row.id)
        const prev = map.get(key)
        const resolvedImg =
          String(row.image || '').trim() || String(prev?.image || '').trim() || ''
        map.set(key, prev ? { ...prev, ...row, image: resolvedImg } : row)
      }
    }
    return Array.from(map.values())
  }, [fallbackItems, liveRows])

  const merged = useMemo(
    () => mergeById(combinedRemote, normalizeList(localItems), deletedIds),
    [combinedRemote, localItems, deletedIds],
  )

  return {
    menu: useMemo(() => sortMenu(merged), [merged]),
    loading: loading && loadingFallback,
    refetch,
    count: merged.length,
  }
}

export function useBanners() {
  const { data, loading, refetch } = useLiveShared('banners')
  const liveRows = useMemo(() => normalizeList(data), [data])
  const { fallbackItems, loadingFallback } = useFallbackJson('/data/banners.json', true)
  const { localItems, deletedIds } = useSyncedStorage(KEYS.localBanners, KEYS.deletedBanners)

  const combinedRemote = useMemo(() => {
    const map = new Map()
    for (const item of fallbackItems) {
      if (item?.id != null) map.set(String(item.id), item)
    }
    for (const row of liveRows) {
      if (row?.id != null) {
        const key = String(row.id)
        const prev = map.get(key)
        map.set(key, prev ? { ...prev, ...row } : row)
      }
    }
    return Array.from(map.values())
  }, [fallbackItems, liveRows])

  const merged = useMemo(
    () => mergeById(combinedRemote, normalizeList(localItems), deletedIds),
    [combinedRemote, localItems, deletedIds],
  )

  const rows = useMemo(
    () =>
      merged
        .filter((b) => b && b.active !== false)
        .sort((a, b) => (Number(a?.sort) || 0) - (Number(b?.sort) || 0)),
    [merged],
  )

  return {
    banners: rows,
    allBanners: merged,
    loading: loading && loadingFallback,
    refetch,
  }
}

export function useVideos() {
  const { data, loading, refetch } = useLiveShared('videos')
  const liveRows = useMemo(() => normalizeList(data), [data])
  const { localItems, deletedIds } = useSyncedStorage(KEYS.localVideos, KEYS.deletedVideos)

  const merged = useMemo(
    () => mergeById(liveRows, normalizeList(localItems), deletedIds),
    [liveRows, localItems, deletedIds],
  )

  const rows = useMemo(
    () =>
      merged
        .filter((v) => v && v.active !== false && String(v.videoUrl || '').trim())
        .sort((a, b) => (Number(a?.sort) || 0) - (Number(b?.sort) || 0)),
    [merged],
  )

  return { videos: rows, allVideos: merged, loading, refetch }
}

export function useCoupons() {
  const { data, loading, refetch } = useLiveShared('coupons')
  const liveRows = useMemo(() => normalizeList(data), [data])
  const { localItems, deletedIds } = useSyncedStorage(KEYS.localCoupons, KEYS.deletedCoupons)

  const merged = useMemo(() => {
    const combined = [...DEFAULT_COUPONS, ...liveRows]
    return mergeById(combined, normalizeList(localItems), deletedIds)
  }, [liveRows, localItems, deletedIds])

  const coupons = useMemo(() => {
    const byCode = new Map()
    for (const item of merged) {
      const key = String(item?.code || '').trim().toUpperCase()
      if (key) byCode.set(key, item)
    }
    return Array.from(byCode.values())
  }, [merged])

  return { coupons, loading, refetch }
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
