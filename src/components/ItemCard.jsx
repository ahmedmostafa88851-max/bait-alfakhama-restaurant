// ItemCard.jsx
import { useEffect, useState } from 'react'
import { Plus, UtensilsCrossed, Flame } from 'lucide-react'
import { itemPriceLabel } from '../constants'
import { getCardCaloriesText } from '../lib/calories'
import ItemSheet from './ItemSheet'
import SmartImage from './SmartImage'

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

  const cleanImage = typeof image === 'string' ? image.trim() : ''

  useEffect(() => {
    setExhausted(false)
  }, [cleanImage, item?.id])

  if (!item) return null

  const isUnavailable = item.available === false
  const isMeatCard = item.category === 'meat'
  const showImage = Boolean(cleanImage) && !exhausted
  const sizeKey = SIZES[item?.imageSize] ? item.imageSize : 'normal'
  const size = SIZES[sizeKey]
  const isWide = sizeKey === 'wide'
  const showBestSeller = hasBestSellerBadge(item) && !isUnavailable
  const caloriesText = !isUnavailable ? getCardCaloriesText(item) : ''

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!isUnavailable) setOpen(true)
        }}
        disabled={isUnavailable}
        aria-disabled={isUnavailable}
        aria-label={
          item.name
            ? `${item.name}${isUnavailable ? ' - غير متاح حالياً' : ''}`
            : 'عرض تفاصيل الصنف'
        }
        style={{ overflowAnchor: 'none' }}
        className={`group panel !bg-black border overflow-hidden text-right flex touch-pan-y ${size.span} ${
          isWide ? 'flex-row items-stretch' : 'flex-col'
        } ${
          isUnavailable
            ? 'opacity-80 cursor-not-allowed border-primary/35'
            : 'border-white/10 hover:border-primary/45'
        }`}
      >
        <div
          className={`relative bg-black overflow-hidden shrink-0 ${
            isWide ? 'w-2/5 min-h-[7rem] h-auto' : `w-full ${size.box}`
          }`}
        >
          {showImage ? (
            <SmartImage
              src={cleanImage}
              alt={item.name || ''}
              loading="eager"
              onError={() => setExhausted(true)}
              onAllFailed={() => setExhausted(true)}
              className={`h-full w-full ${FIT[sizeKey]} object-center opacity-100 ${
                isUnavailable
                  ? 'grayscale-[35%] brightness-[0.68]'
                  : 'brightness-[1.08] saturate-[1.08]'
              }`}
            />
          ) : (
            <div className="absolute inset-0 bg-black grid place-items-center text-primary/30">
              <UtensilsCrossed size={30} />
            </div>
          )}

          {isUnavailable && (
            <div className="absolute inset-0 bg-black/55 flex items-center justify-center p-2">
              <span className="rounded-xl border border-primary/80 bg-[#141109]/95 px-3 py-1 text-[11px] font-extrabold text-primary shadow-[0_6px_18px_rgba(0,0,0,0.9)]">
                غير متاح حالياً
              </span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/65 to-transparent" />
          <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10 rounded-t-[inherit]" />

          {!isUnavailable && item.priceOnRequest && (
            <span className="absolute top-1.5 right-1.5 rounded-full bg-black/90 border border-primary/50 px-1.5 py-[2px] text-[9px] font-bold text-primary">
              سعر عند التأكيد
            </span>
          )}
        </div>

        <div className={`p-2.5 bg-black flex-1 flex flex-col ${isWide ? 'justify-center' : ''}`}>
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`font-bold leading-snug ${
                isWide ? 'text-[14.5px]' : 'text-[13.5px]'
              } ${isUnavailable ? 'text-white/70' : 'text-white'}`}
            >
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
            <div className={`text-[10.5px] text-white/45 mt-0.5 ${isWide ? 'line-clamp-2' : 'line-clamp-1'}`}>
              {item.desc}
            </div>
          )}

          {caloriesText && (
            <div className="mt-1 flex items-center">
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/25 bg-amber-400/[0.08] px-1.5 py-[1px] text-[10px] font-bold text-amber-200/90 tabular-nums leading-tight">
                <Flame size={10} className="text-amber-300 shrink-0" />
                <span>{caloriesText}</span>
              </span>
            </div>
          )}

          <div className={`flex items-end justify-between gap-1.5 ${isWide ? 'mt-2' : 'mt-auto pt-2'}`}>
            <span className="text-[11px] font-extrabold text-primary leading-tight">
              {isUnavailable
                ? 'غير متاح حالياً'
                : isMeatCard
                  ? 'اختر الحجم والنوع'
                  : itemPriceLabel(item)}
            </span>
            <span
              className={`shrink-0 h-7 w-7 grid place-items-center rounded-lg border ${
                isUnavailable
                  ? 'bg-white/[0.04] border-white/15 text-white/30'
                  : 'bg-primary/15 border-primary/40 text-primary'
              }`}
            >
              <Plus size={14} strokeWidth={2.6} />
            </span>
          </div>
        </div>
      </button>

      {open && !isUnavailable && <ItemSheet item={item} image={cleanImage} onClose={() => setOpen(false)} />}
    </>
  )
}
