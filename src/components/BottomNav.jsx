import { NavLink } from 'react-router-dom'
import { Home, ShoppingBag, ReceiptText, ShieldCheck } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { money } from '../constants'

const tabs = [
  { to: '/', label: 'الرئيسية', icon: Home },
  { to: '/cart', label: 'السلة', icon: ShoppingBag },
  { to: '/orders', label: 'طلباتي', icon: ReceiptText },
  { to: '/admin', label: 'الإدارة', icon: ShieldCheck },
]

export default function BottomNav() {
  const { count, subtotal } = useCart()
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0b0b0e]/97 backdrop-blur-md border-t border-primary/20 pb-[env(safe-area-inset-bottom,0px)]">
      <div className="grid grid-cols-4">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[56px] transition-colors ${
                isActive ? 'text-primary' : 'text-white/45'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="relative">
                  <Icon size={21} strokeWidth={isActive ? 2.4 : 1.9} />
                  {to === '/cart' && count > 0 && (
                    <span className="absolute -top-1.5 -left-2 h-[17px] min-w-[17px] px-1 rounded-full bg-primary text-[10px] font-extrabold text-[#1a1407] grid place-items-center">
                      {count}
                    </span>
                  )}
                </span>
                <span className="text-[10.5px] font-bold">{to === '/cart' && count > 0 ? money(subtotal) : label}</span>
                {isActive && <span className="absolute top-0 h-[2px] w-8 rounded-full bg-primary" />}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
