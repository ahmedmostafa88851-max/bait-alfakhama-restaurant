// useSite.js
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLiveShared } from '../lib/useLive'
import { BRAND, CATEGORIES, PHONE_NUMBERS, WHATSAPP_NUMBERS } from '../constants'

export const PRIMARY_CONTACT_PHONE = '0558507929'
export const RESTAURANT_CONTACT_PHONE = '0539747778'
export const PRIMARY_WHATSAPP_NUMBER = '966558507929'
export const RESTAURANT_WHATSAPP_NUMBER = '966539747778'

const BLOCKED_NUMBERS = new Set([
  '0538496663',
  '966538496663',
  '0539737778',
  '966539737778',
  '0558286866',
  '966558286866',
])

const LOCAL_SETTINGS_KEY = 'fakhama_local_settings_v1'

function normalizeDigits(val = '') {
  const digits = String(val || '').replace(/\D/g, '')
  if (!digits) return ''
  if (digits.startsWith('966') && digits.length === 12) {
    return '0' + digits.slice(3)
  }
  return digits
}

function sanitizePhones(list, fallback = [PRIMARY_CONTACT_PHONE, RESTAURANT_CONTACT_PHONE]) {
  const arr = Array.isArray(list) ? list : []
  const cleaned = arr
    .map((p) => {
      const raw = String(p || '').trim()
      const digits = raw.replace(/\D/g, '')
      const norm = normalizeDigits(raw)
      if (digits === '0539737778' || norm === '0539737778') {
        return RESTAURANT_CONTACT_PHONE
      }
      return raw
    })
    .filter((str) => {
      const digits = str.replace(/\D/g, '')
      const norm = normalizeDigits(str)
      if (!digits) return false
      if (BLOCKED_NUMBERS.has(digits) || BLOCKED_NUMBERS.has(norm)) return false
      return true
    })

  const unique = Array.from(new Set(cleaned))
  if (unique.length > 0) return unique
  return Array.isArray(fallback) && fallback.length ? fallback : [PRIMARY_CONTACT_PHONE, RESTAURANT_CONTACT_PHONE]
}

function sanitizeWhatsapps(list, fallback = [PRIMARY_WHATSAPP_NUMBER, RESTAURANT_WHATSAPP_NUMBER]) {
  const arr = Array.isArray(list) ? list : []
  const cleaned = arr
    .map((w) => {
      const digits = String(w || '').replace(/\D/g, '')
      if (digits === '966539737778' || digits === '0539737778') {
        return RESTAURANT_WHATSAPP_NUMBER
      }
      return digits
    })
    .filter((num) => {
      if (!num) return false
      const norm = normalizeDigits(num)
      if (BLOCKED_NUMBERS.has(num) || BLOCKED_NUMBERS.has(norm)) return false
      return true
    })

  const unique = Array.from(new Set(cleaned))
  if (unique.length > 0) return unique
  return Array.isArray(fallback) && fallback.length ? fallback : [PRIMARY_WHATSAPP_NUMBER, RESTAURANT_WHATSAPP_NUMBER]
}

function readLocalSettingsOverride() {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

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
  whatsapp: sanitizeWhatsapps(WHATSAPP_NUMBERS, [PRIMARY_WHATSAPP_NUMBER, RESTAURANT_WHATSAPP_NUMBER]),
  phones: sanitizePhones(PHONE_NUMBERS, [PRIMARY_CONTACT_PHONE, RESTAURANT_CONTACT_PHONE]),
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

function parseStorageArray(raw) {
  try {
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function useSyncedStorage(localKey, deletedKey) {
  const rawRef = useRef({
    local: null,
    deleted: null,
  })

  const [state, setState] = useState(() => {
    let localRaw = '[]'
    let deletedRaw = '[]'
    try {
      localRaw = localStorage.getItem(localKey) ?? '[]'
      deletedRaw = deletedKey ? (localStorage.getItem(deletedKey) ?? '[]') : '[]'
    } catch {
      // تجاهل
    }
    rawRef.current = { local: localRaw, deleted: deletedRaw }
    return {
      localItems: parseStorageArray(localRaw),
      deletedIds: deletedKey ? parseStorageArray(deletedRaw).map(String) : [],
    }
  })

  useEffect(() => {
    const syncIfChanged = () => {
      try {
        const nextLocalRaw = localStorage.getItem(localKey) ?? '[]'
        const nextDeletedRaw = deletedKey ? (localStorage.getItem(deletedKey) ?? '[]') : '[]'
        if (
          nextLocalRaw === rawRef.current.local &&
          nextDeletedRaw === rawRef.current.deleted
        ) {
          return
        }
        rawRef.current = { local: nextLocalRaw, deleted: nextDeletedRaw }
        setState({
          localItems: parseStorageArray(nextLocalRaw),
          deletedIds: deletedKey ? parseStorageArray(nextDeletedRaw).map(String) : [],
        })
      } catch {
        // تجاهل
      }
    }

    const onStorage = (e) => {
      if (!e || !e.key || e.key === localKey || (deletedKey && e.key === deletedKey)) {
        syncIfChanged()
      }
    }

    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
    }
  }, [localKey, deletedKey])

  return state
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
  const merged = {
    ...inner,
    ...row,
    id: inner.id ?? row.id,
    category: String(rawCategory).trim().toLowerCase(),
    image: String(inner.image ?? row.image ?? '').trim(),
  }
  return merged.id != null ? merged : null
}

function normalizeList(rows) {
  if (!Array.isArray(rows)) return []
  const result = []
  for (let i = 0; i < rows.length; i += 1) {
    const item = normalizeRow(rows[i])
    if (item) result.push(item)
  }
  return result
}

function useFallbackJson(url, shouldLoad = true) {
  const [items, setItems] = useState([])
  const [loadingFallback, setLoadingFallback] = useState(!!shouldLoad)

  useEffect(() => {
    if (!shouldLoad) {
      setLoadingFallback(false)
      return
    }
    let active = true
    setLoadingFallback(true)
    fetch(url)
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
  const [localOverride, setLocalOverride] = useState(() => readLocalSettingsOverride())

  useEffect(() => {
    const syncLocal = () => {
      setLocalOverride(readLocalSettingsOverride())
    }
    const onStorage = (e) => {
      if (!e || !e.key || e.key === LOCAL_SETTINGS_KEY) {
        syncLocal()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const liveNormalized = useMemo(() => normalizeList(data), [data])
  const liveFound = useMemo(
    () => liveNormalized.find((r) => r && r.id === 'site') || liveNormalized[0] || null,
    [liveNormalized],
  )

  const needFallback = !loading && !liveFound
  const { fallbackItems, loadingFallback } = useFallbackJson('/data/settings.json', needFallback)
  const fallbackFound = useMemo(
    () => fallbackItems.find((r) => r && r.id === 'site') || fallbackItems[0] || null,
    [fallbackItems],
  )

  const found = liveFound || fallbackFound

  const settings = useMemo(() => {
    const base = found ? { ...DEFAULT_SETTINGS, ...found } : { ...DEFAULT_SETTINGS }
    const combined = {
      ...base,
      ...(localOverride || {}),
    }

    const candidatePhones =
      Array.isArray(localOverride?.phones) && localOverride.phones.length
        ? localOverride.phones
        : Array.isArray(found?.phones) && found.phones.length
          ? found.phones
          : DEFAULT_SETTINGS.phones

    const candidateWhatsapps =
      Array.isArray(localOverride?.whatsapp) && localOverride.whatsapp.length
        ? localOverride.whatsapp
        : Array.isArray(found?.whatsapp) && found.whatsapp.length
          ? found.whatsapp
          : DEFAULT_SETTINGS.whatsapp

    return {
      ...combined,
      phones: sanitizePhones(candidatePhones, [PRIMARY_CONTACT_PHONE, RESTAURANT_CONTACT_PHONE]),
      whatsapp: sanitizeWhatsapps(candidateWhatsapps, [PRIMARY_WHATSAPP_NUMBER, RESTAURANT_WHATSAPP_NUMBER]),
      categoryImages: {
        ...DEFAULT_SETTINGS.categoryImages,
        ...(found?.categoryImages && typeof found.categoryImages === 'object'
          ? found.categoryImages
          : {}),
        ...(localOverride?.categoryImages && typeof localOverride.categoryImages === 'object'
          ? localOverride.categoryImages
          : {}),
      },
    }
  }, [found, localOverride])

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
  const { fallbackItems, loadingFallback } = useFallbackJson('/data/menu.json', !loading && !liveRows.length)
  const { localItems, deletedIds } = useSyncedStorage(KEYS.localMenu, KEYS.deletedMenu)
  const normalizedLocal = useMemo(() => normalizeList(localItems), [localItems])

  const combinedRemote = liveRows.length ? liveRows : fallbackItems
  const merged = useMemo(
    () => mergeById(combinedRemote, normalizedLocal, deletedIds),
    [combinedRemote, normalizedLocal, deletedIds],
  )
  const sortedMenu = useMemo(() => sortMenu(merged), [merged])

  return {
    menu: sortedMenu,
    loading: loading && loadingFallback,
    refetch,
    count: merged.length,
  }
}

export function useBanners() {
  const { data, loading, refetch } = useLiveShared('banners')
  const liveRows = useMemo(() => normalizeList(data), [data])
  const { fallbackItems, loadingFallback } = useFallbackJson('/data/banners.json', !loading && !liveRows.length)
  const { localItems, deletedIds } = useSyncedStorage(KEYS.localBanners, KEYS.deletedBanners)
  const normalizedLocal = useMemo(() => normalizeList(localItems), [localItems])

  const combinedRemote = liveRows.length ? liveRows : fallbackItems
  const merged = useMemo(
    () => mergeById(combinedRemote, normalizedLocal, deletedIds),
    [combinedRemote, normalizedLocal, deletedIds],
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
  const normalizedLocal = useMemo(() => normalizeList(localItems), [localItems])

  const merged = useMemo(
    () => mergeById(liveRows, normalizedLocal, deletedIds),
    [liveRows, normalizedLocal, deletedIds],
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
  const normalizedLocal = useMemo(() => normalizeList(localItems), [localItems])

  const merged = useMemo(() => {
    const combined = [...DEFAULT_COUPONS, ...liveRows]
    return mergeById(combined, normalizedLocal, deletedIds)
  }, [liveRows, normalizedLocal, deletedIds])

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
