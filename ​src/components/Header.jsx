import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PhoneCall, ShoppingBag } from 'lucide-react'
import { BRAND, money, customLogo } from '../constants'
import LogoMark from './LogoMark'
import { useCart } from '../hooks/useCart'
import { useSettings } from '../hooks/useSite'
import ContactSheet from './ContactSheet'

export default function Header() {
  const [contactOpen, setContactOpen] = useState(false)
  const [logoBroken, setLogoBroken] = useState(false)
  const { count, subtotal } = useCart()
  const { settings } = useSettings()
  const open = settings?.isOpen !== false
  const logoUrl = customLogo(settings)

  return (
    <>
      <header className="shrink-0 z-30 bg-[#08080a]/96 backdrop-blur-md border-b border-primary/20 pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto w-full px-3 md:px-8">
          <div className="flex items-center gap-2.5 py-2.5">
            <Link to="/" className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="relative shrink-0">
                <div className="absolute inset-0 rounded-full bg-primary/25 blur-md" />
                {logoUrl && !logoBroken ? (
                  <img
                    src={logoUrl}
                    alt="شعار بيت الفخامة"
                    className="relative h-11 w-11 md:h-12 md:w-12 rounded-full object-cover ring-1 ring-primary/40"
                    onError={() => setLogoBroken(true)}
                  />
                ) : (
                  <LogoMark className="relative h-11 w-11 md:h-12 md:w-12" />
                )}
              </div>
              <div className="min-w-0">
                <div className="font-display gold-text text-[17px] md:text-2xl leading-tight truncate">
                  {settings?.restaurantName || BRAND.name}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-[1px] text-[10px] font-bold ${
                    open
                      ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                      : 'border-rose-400/40 bg-rose-400/10 text-rose-300'
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-400 pulse-dot' : 'bg-rose-400'}`} />
                    {open ? 'مفتوح الآن' : 'مغلق'}
                  </span>
                  <span className="hidden sm:inline text-[10px] text-white/35 truncate">
                    توصيل {settings?.deliveryTime}
                  </span>
                </div>
              </div>
            </Link>

            <button
              onClick={() => setContactOpen(true)}
              className="btn-ghost flex items-center justify-center h-10 w-10 shrink-0"
              aria-label="أرقام التواصل"
            >
              <PhoneCall size={18} />
            </button>

            <Link
              to="/cart"
              className="relative flex items-center gap-2 rounded-xl bg-primary/15 border border-primary/40 px-3 h-10 shrink-0 text-primary"
              aria-label="السلة"
            >
              <ShoppingBag size={18} />
              <span className="text-[12px] font-extrabold hidden md:inline">
                {count > 0 ? money(subtotal) : 'السلة'}
              </span>
              {count > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-5 min-w-5 px-1 rounded-full bg-primary text-[11px] font-extrabold text-[#1a1407] grid place-items-center">
                  {count}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      <ContactSheet open={contactOpen} onClose={() => setContactOpen(false)} settings={settings} />
    </>
  )
}
