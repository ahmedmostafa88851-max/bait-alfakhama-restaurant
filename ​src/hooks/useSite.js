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

export function useSettings() {
  const { data, loading, refetch } = useLiveShared('settings')
  const found = Array.isArray(data) ? data.find((r) => r && r.id === 'site') : null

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

  return { settings, loading, refetch }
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
  const rows = Array.isArray(data) ? data : []
  return { menu: sortMenu(rows), loading, refetch, count: rows.length }
}

export function useBanners() {
  const { data, loading } = useLiveShared('banners')
  const rows = (Array.isArray(data) ? data : [])
    .filter((b) => b && b.active !== false)
    .sort((a, b) => (Number(a?.sort) || 0) - (Number(b?.sort) || 0))
  return { banners: rows, loading }
}

export function useVideos() {
  const { data, loading, refetch } = useLiveShared('videos')
  const rows = (Array.isArray(data) ? data : [])
    .filter((v) => v && v.active !== false && String(v.videoUrl || '').trim())
    .sort((a, b) => (Number(a?.sort) || 0) - (Number(b?.sort) || 0))
  return { videos: rows, loading, refetch }
}

export function useCoupons() {
  const { data, loading } = useLiveShared('coupons')
  return { coupons: Array.isArray(data) ? data : [], loading }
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
