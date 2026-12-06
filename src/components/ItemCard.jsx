import { useEffect, useState } from 'react'
import { Plus, UtensilsCrossed } from 'lucide-react'
import { itemPriceLabel } from '../constants'
import ItemSheet from './ItemSheet'
import SmartImage from './SmartImage'

// أحجام صورة الصنف — لكل صنف حجمه المستقل المحفوظ من لوحة التحكم
const SIZES = {
  normal: { box: 'h-28 sm:h-32', span: '' },
  large: { box: 'h-40 sm:h-48', span: '' },
  wide: { box: 'h-32 sm:h-40', span: 'col-span-2' },
}

const FIT = {
  normal: 'object-cover',
  large: 'object-cover',
  wide: 'object-cover',
}

function hasBestSellerBadge(item) {
  if (Boolean(item?.bestSeller)) return true
  const badgeText = String(item?.badge || '').trim()
  if (!badgeText || badgeText.includes('سعر عند التأكيد')) return false
  return badgeText.includes('🔥') || badgeText.includes('الأكثر مبيع') || badgeText.includes('الأفضل مبيع')
}

export default function ItemCard({ item, image }) {
  const [open, setOpen] = useState(false)
  const [exhausted, setExhausted] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const cleanImage = typeof image === 'string' ? image.trim() : ''

  useEffect(() => {
    setExhausted(false)
    setLoaded(false)
  }, [cleanImage, item?.id])

  if (!item) return null

  const showImage = Boolean(cleanImage) && !exhausted
  const sizeKey = SIZES[item?.imageSize] ? item.imageSize : 'normal'
  const size = SIZES[sizeKey]
  const isWide = sizeKey === 'wide'
  const showBestSeller = hasBestSellerBadge(item)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={item.name ? `عرض تفاصيل ${item.name}` : 'عرض تفاصيل الصنف'}
        className={`group panel overflow-hidden text-right flex hover:border-primary/45 transition-colors active:scale-[0.99] ${size.span} ${
          isWide ? 'flex-row items-stretch' : 'flex-col'
        }`}
      >
        <div
          className={`relative bg-gradient-to-br from-[#201d13] to-[#0b0b0e] overflow-hidden shrink-0 ${
            isWide ? 'w-2/5 min-h-[7rem] h-auto' : `w-full ${size.box}`
          }`}
        >
          {showImage && (
            <>
              {!loaded && (
                <div className="absolute inset-0 bg-gradient-to-br from-[#242014] to-[#0c0c10] animate-pulse" />
              )}
              <SmartImage
                src={cleanImage}
                alt={item.name || ''}
                loading="lazy"
                onLoad={() => setLoaded(true)}
                onAllFailed={() => setExhausted(true)}
                className={`h-full w-full ${FIT[sizeKey]} object-center brightness-[1.12] saturate-[1.08] transition-transform duration-500 group-hover:scale-[1.05] ${
                  loaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </>
          )}

          {!showImage && (
            <div className="absolute inset-0 grid place-items-center text-primary/25">
              <UtensilsCrossed size={30} />
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-black/25 to-transparent" />
          <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10 rounded-t-[inherit]" />

          {item.priceOnRequest && (
            <span className="absolute top-1.5 right-1.5 rounded-full bg-black/75 border border-primary/50 px-1.5 py-[2px] text-[9px] font-bold text-primary backdrop-blur-sm">
              سعر عند التأكيد
            </span>
          )}
        </div>

        <div className={`p-2.5 flex-1 flex flex-col ${isWide ? 'justify-center' : ''}`}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`font-bold leading-snug ${isWide ? 'text-[14.5px]' : 'text-[13.5px]'}`}>
              {item.name}
            </span>
            {showBestSeller && (
              <span className="inline-flex items-center gap-0.5 rounded-full border border-primary/40 bg-primary/15 px-1.5 py-[1px] text-[9.5px] font-extrabold text-primary leading-tight">
                <span>الأفضل مبيعاً</span>
                <span>🔥</span>
              </span>
            )}
          </div>
          {item.desc && (
            <div className={`text-[10.5px] text-white/40 mt-0.5 ${isWide ? 'line-clamp-2' : 'line-clamp-1'}`}>
              {item.desc}
            </div>
          )}
          <div className={`flex items-end justify-between gap-1.5 ${isWide ? 'mt-2' : 'mt-auto pt-2'}`}>
            <span className="text-[11px] font-extrabold text-primary leading-tight">
              {itemPriceLabel(item)}
            </span>
            <span className="shrink-0 h-7 w-7 grid place-items-center rounded-lg bg-primary/15 border border-primary/40 text-primary">
              <Plus size={14} strokeWidth={2.6} />
            </span>
          </div>
        </div>
      </button>

      {open && <ItemSheet item={item} image={cleanImage} onClose={() => setOpen(false)} />}
    </>
  )
}
