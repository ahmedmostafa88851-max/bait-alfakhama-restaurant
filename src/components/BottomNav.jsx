import { NavLink } from 'react-router-dom'
import { UtensilsCrossed, Flame, ShoppingBag, UserRound } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { money } from '../constants'

const tabs = [
  { to: '/', label: 'المنيو', icon: UtensilsCrossed, end: true },
  { to: '/offers', label: 'العروض', icon: Flame, isOffer: true },
  { to: '/cart', label: 'العربة', icon: ShoppingBag, isCart: true },
  { to: '/orders', label: 'حسابي', icon: UserRound },
]

export default function BottomNav() {
  const { count, subtotal } = useCart()

  return (
    <>
      <style>{`
        @keyframes offerFlamePulse {
          0%, 100% {
            transform: translateY(0px) scale(1);
            filter: drop-shadow(0 0 4px rgba(220, 174, 46, 0.35));
          }
          50% {
            transform: translateY(-2px) scale(1.1);
            filter: drop-shadow(0 0 9px rgba(246, 227, 166, 0.75));
          }
        }
        .offer-flame-motion {
          animation: offerFlamePulse 1.8s ease-in-out infinite;
        }
      `}</style>

      <nav
        aria-label="التنقل السفلي"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#09090c]/97 backdrop-blur-md border-t border-primary/30 pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-10px_30px_rgba(0,0,0,0.75)]"
      >
        <div className="grid grid-cols-4">
          {tabs.map(({ to, label, icon: Icon, end, isOffer, isCart }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 py-2 min-h-[58px] transition-all ${
                  isActive
                    ? 'text-[#f6e3a6]'
                    : isOffer
                      ? 'text-primary/90 hover:text-[#f6e3a6]'
                      : 'text-white/50 hover:text-white/85'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`relative flex items-center justify-center rounded-xl px-2.5 py-0.5 transition-colors ${
                      isActive ? 'bg-primary/15' : ''
                    }`}
                  >
                    <Icon
                      size={21}
                      strokeWidth={isActive ? 2.5 : 2}
                      className={isOffer ? 'offer-flame-motion text-[#f6e3a6]' : ''}
                    />

                    {isCart && count > 0 && (
                      <span className="absolute -top-1 -left-1.5 h-[17px] min-w-[17px] px-1 rounded-full bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] text-[10px] font-extrabold text-[#17130a] grid place-items-center shadow">
                        {count}
                      </span>
                    )}
                  </span>

                  <span
                    className={`text-[10.5px] leading-tight tracking-tight ${
                      isActive || isOffer ? 'font-extrabold' : 'font-bold'
                    }`}
                  >
                    {isCart && count > 0 ? money(subtotal) : label}
                  </span>

                  {isActive && (
                    <span className="absolute top-0 h-[2.5px] w-10 rounded-full bg-gradient-to-r from-[#bf8c0c] via-[#f6e3a6] to-[#bf8c0c]" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  )
}
