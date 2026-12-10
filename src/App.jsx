// App.jsx
import { useEffect, useRef, useState } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Home, ShoppingBag, User, ShieldCheck, Sparkles, Phone, Video } from 'lucide-react'
import { CartProvider, useCart } from './hooks/useCart'
import { useSettings } from './hooks/useSite'
import { auth } from './lib/auth'
import { money, BRAND } from './constants'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import WelcomeIntroModal from './components/WelcomeIntroModal'
import HomePage from './pages/Home'
import OffersPage from './pages/Offers'
import BuffetsPage from './pages/Buffets'
import CartPage from './pages/Cart'
import CheckoutPage from './pages/Checkout'
import OrderTrackingPage from './pages/OrderTracking'
import MyOrdersPage from './pages/MyOrders'
import BookingPage from './pages/Booking'
import AdminPage from './pages/Admin'

const WHATSAPP_MARKETING_PHONE = '966558507929'

function useIsAppOwner() {
  const [isOwner, setIsOwner] = useState(() => {
    try {
      return Boolean(auth.isAppOwner?.())
    } catch {
      return false
    }
  })

  useEffect(() => {
    const sync = () => {
      try {
        setIsOwner(Boolean(auth.isAppOwner?.()))
      } catch {
        setIsOwner(false)
      }
    }
    sync()
    const unsub = auth.onAuthChange?.(() => sync())
    return () => {
      if (typeof unsub === 'function') unsub()
    }
  }, [])

  return isOwner
}

function ScrollReset({ scrollRef }) {
  const { pathname, hash } = useLocation()
  const prevPathRef = useRef(pathname)

  useEffect(() => {
    if (prevPathRef.current === pathname) return
    prevPathRef.current = pathname

    if (hash && hash.length > 1) return

    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTo({ top: 0, behavior: 'auto' })
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
      }
    })
  }, [pathname, hash, scrollRef])

  return null
}

function SideNav({ isOwner }) {
  const { count, subtotal } = useCart()
  const { settings } = useSettings()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const links = [
    { to: '/', label: 'الرئيسية والمنيو', icon: Home, end: true },
    { to: '/offers', label: 'العروض', icon: Sparkles },
    { to: '/buffets', label: 'بوفيهات وسفر ملكية', icon: Sparkles },
    { to: '/cart', label: 'سلة الطلبات', icon: ShoppingBag },
    { to: '/orders', label: 'حسابي', icon: User },
    { to: '/booking', label: 'حجز المناسبات', icon: Sparkles },
    ...(isOwner ? [{ to: '/admin', label: 'لوحة التحكم', icon: ShieldCheck }] : []),
  ]

  const addressText = settings?.address || BRAND?.address || ''

  const goVideos = () => {
    if (pathname === '/') {
      const el = document.getElementById('buffet-videos')
      if (el) {
        el.scrollIntoView({ behavior: 'auto', block: 'start' })
        return
      }
    }
    navigate('/buffets')
  }

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col gap-1 border-l border-primary/15 bg-[#0a0a0d] px-3 py-5 overflow-y-auto">
      <div className="px-2 mb-2">
        <div className="font-display gold-text text-lg leading-tight">
          {settings?.restaurantName || BRAND.name}
        </div>
        <div className="text-[10.5px] text-white/35">
          {settings?.tagline || BRAND.tagline}
        </div>
      </div>

      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-bold transition-colors ${
              isActive
                ? 'bg-primary/12 text-primary border border-primary/30'
                : 'text-white/50 border border-transparent hover:text-white/80 hover:bg-white/[0.04]'
            }`
          }
        >
          <Icon size={16} />
          <span className="flex-1">{label}</span>
          {to === '/cart' && count > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[10px] font-extrabold text-[#1a1407]">
              {count}
            </span>
          )}
        </NavLink>
      ))}

      <button
        type="button"
        onClick={goVideos}
        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-bold text-white/50 border border-transparent hover:text-primary hover:bg-primary/8 transition-colors text-right"
      >
        <Video size={16} />
        <span className="flex-1">فيديو البوفيهات</span>
      </button>

      {count > 0 && (
        <div className="mt-2 rounded-xl border border-primary/25 bg-primary/8 px-3 py-2 text-[11.5px] font-bold text-primary">
          إجمالي السلة: {money(subtotal)}
        </div>
      )}

      <div className="mt-auto pt-4 border-t border-white/8">
        <div className="text-[10.5px] font-bold text-white/40 mb-1.5">أرقام التواصل</div>
        <div className="space-y-1">
          {(settings?.phones || []).map((p) => (
            <a
              key={p}
              href={`tel:${p}`}
              className="flex items-center gap-1.5 text-[11.5px] text-white/55 hover:text-primary"
              dir="ltr"
            >
              <Phone size={11} /> {p}
            </a>
          ))}
        </div>
        {addressText && (
          <p className="text-[10px] text-white/25 mt-3 leading-relaxed">
            {addressText}
          </p>
        )}
      </div>
    </aside>
  )
}

function SecretAdminTrigger() {
  const navigate = useNavigate()
  const tapsRef = useRef({ count: 0, timer: null })

  useEffect(() => {
    const handleClick = (e) => {
      const target = e.target
      if (!target || typeof target.closest !== 'function') return

      const el = target.closest('a[href="#/orders"], nav a, aside a, button')
      if (!el) return

      const href = el.getAttribute('href') || ''
      const text = (el.textContent || '').trim()
      const hitAccount = href === '#/orders' || text.includes('حسابي')
      if (!hitAccount) return

      const state = tapsRef.current
      state.count += 1
      if (state.timer) clearTimeout(state.timer)

      if (state.count >= 5) {
        state.count = 0
        navigate('/admin')
        return
      }

      state.timer = setTimeout(() => {
        state.count = 0
      }, 2000)
    }

    document.addEventListener('click', handleClick, { passive: true })
    return () => {
      document.removeEventListener('click', handleClick)
      if (tapsRef.current.timer) clearTimeout(tapsRef.current.timer)
    }
  }, [navigate])

  return null
}

function Shell() {
  const scrollRef = useRef(null)
  const navigate = useNavigate()
  const { settings } = useSettings()
  const isOwner = useIsAppOwner()

  useEffect(() => {
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
    document.documentElement.style.overflowAnchor = 'none'
    document.documentElement.style.overscrollBehaviorY = 'none'
    document.body.style.overflowAnchor = 'none'
    document.body.style.overscrollBehaviorY = 'none'
    document.title = settings?.restaurantName || BRAND.name || 'مطاعم بيت الفخامة'
  }, [settings?.restaurantName])

  const handleStartMenu = () => {
    navigate('/')
  }

  const handleSelectCatering = () => {
    navigate('/buffets')
  }

  const handleContactMarketing = () => {
    const text = encodeURIComponent(
      'السلام عليكم، أرغب بالاستفسار عن بناء وتطوير منصة طلبات وتسويق رقمي لمشروعي بعد مشاهدة تطبيق بيت الفخامة.'
    )
    window.open(`https://wa.me/${WHATSAPP_MARKETING_PHONE}?text=${text}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <div
      id="app-shell"
      style={{ overflowAnchor: 'none', overscrollBehaviorY: 'none' }}
      className="min-h-dvh flex flex-col bg-[#08080a] text-[#f3ecdd]"
    >
      <SecretAdminTrigger />
      <WelcomeIntroModal
        onStartMenu={handleStartMenu}
        onSelectCatering={handleSelectCatering}
        onContactMarketing={handleContactMarketing}
      />
      <Header />
      <div className="flex-1 flex">
        <SideNav isOwner={isOwner} />
        <main
          ref={scrollRef}
          style={{ overflowAnchor: 'none', overscrollBehaviorY: 'none' }}
          className="flex-1 min-w-0 touch-pan-y"
        >
          <ScrollReset scrollRef={scrollRef} />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/buffets" element={<BuffetsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order/:id" element={<OrderTrackingPage />} />
            <Route path="/orders" element={<MyOrdersPage />} />
            <Route path="/booking" element={<BookingPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </main>
      </div>
      <BottomNav />
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <CartProvider>
        <Shell />
      </CartProvider>
    </HashRouter>
  )
}
