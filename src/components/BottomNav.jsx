import { NavLink } from 'react-router-dom'
import { UtensilsCrossed, Sparkles, ShoppingBag, User } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { money } from '../constants'

const tabs = [
  { to: '/', label: 'المنيو', icon: UtensilsCrossed },
  { to: '/booking', label: 'العروض', icon: Sparkles },
  { to: '/cart', label: 'العربة', icon: ShoppingBag },
  { to: '/orders', label: 'حسابي', icon: User },
]

export default function BottomNav() {
  const { count, subtotal } = useCart()

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0b0b0e]/97 backdrop-blur-md border-t border-primary/25 pb-[env(safe-area-inset-bottom,0px)] shadow-[0_-8px_28px_rgba(0,0,0,0.65)]">
      <div className="grid grid-cols-4">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[58px] transition-colors ${
                isActive ? 'text-primary' : 'text-white/50 hover:text-white/80'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative flex items-center justify-center">
                  <Icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
                  {to === '/cart' && count > 0 && (
                    <span className="absolute -top-1.5 -left-2.5 h-[17px] min-w-[17px] px-1 rounded-full bg-primary text-[10px] font-extrabold text-[#1a1407] grid place-items-center shadow">
                      {count}
                    </span>
                  )}
                </span>
                <span className="text-[10.5px] font-bold leading-tight">
                  {to === '/cart' && count > 0 ? money(subtotal) : label}
                </span>
                {isActive && (
                  <span className="absolute top-0 h-[2.5px] w-9 rounded-full bg-primary" />
                )}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
