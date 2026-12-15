// App.jsx
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Home, ShoppingBag, User, ShieldCheck, Sparkles, Phone, Video, Monitor, Edit3, Check, X } from 'lucide-react'
import { CartProvider, useCart } from './hooks/useCart'
import { useSettings } from './hooks/useSite'
import { auth } from './lib/auth'
import { money, BRAND } from './constants'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import WelcomeIntroModal from './components/WelcomeIntroModal'
import CashierOrdersView from './components/CashierOrdersView'
import HomePage from './pages/Home'

const OffersPage = lazy(() => import('./pages/Offers'))
const BuffetsPage = lazy(() => import('./pages/Buffets'))
const CartPage = lazy(() => import('./pages/Cart'))
const CheckoutPage = lazy(() => import('./pages/Checkout'))
const OrderTrackingPage = lazy(() => import('./pages/OrderTracking'))
const MyOrdersPage = lazy(() => import('./pages/MyOrders'))
const BookingPage = lazy(() => import('./pages/Booking'))
const AdminPage = lazy(() => import('./pages/Admin'))

const WHATSAPP_MARKETING_PHONE = '966558507929'
const CASHIER_MODE_KEY = 'fakhama_cashier_mode_v1'
const TEMP_CUSTOMER_VIEW_KEY = 'fakhama_temp_customer_view_v1'
const DEVICE_NAME_KEY = 'fakhama_device_name_v1'

function readCashierMode() {
  try {
    return localStorage.getItem(CASHIER_MODE_KEY) === '1'
  } catch {
    return false
  }
}

function writeCashierMode(enabled) {
  try {
    if (enabled) {
      localStorage.setItem(CASHIER_MODE_KEY, '1')
    } else {
      localStorage.removeItem(CASHIER_MODE_KEY)
    }
  } catch {
    // ignore storage quota errors
  }
}

function readTempCustomerView() {
  try {
    return sessionStorage.getItem(TEMP_CUSTOMER_VIEW_KEY) === '1'
  } catch {
    return false
  }
}

function writeTempCustomerView(enabled) {
  try {
    if (enabled) {
      sessionStorage.setItem(TEMP_CUSTOMER_VIEW_KEY, '1')
    } else {
      sessionStorage.removeItem(TEMP_CUSTOMER_VIEW_KEY)
    }
  } catch {
    // ignore storage errors
  }
}

function readDeviceName() {
  try {
    const saved = localStorage.getItem(DEVICE_NAME_KEY)
    return saved && saved.trim() ? saved.trim() : 'جهاز الكاشير'
  } catch {
    return 'جهاز الكاشير'
  }
}

function writeDeviceName(name) {
  const clean = String(name || '').trim() || 'جهاز الكاشير'
  try {
    localStorage.setItem(DEVICE_NAME_KEY, clean)
  } catch {
    // ignore storage quota errors
  }
  return clean
}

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

function RouteFallback() {
  return (
    <div className="min-h-[45dvh] flex items-center justify-center px-4 text-[12.5px] text-white/45">
      جاري فتح الصفحة...
    </div>
  )
}

function ScrollReset({ scrollRef }) {
  const { pathname, hash } = useLocation()
  const prevPathRef = useRef(pathname)

  useEffect(() => {
    if (prevPathRef.current === pathname) return
    prevPathRef.current = pathname
    if (hash && hash.length > 1) return

    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
    window.scrollTo(0, 0)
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

      const el = target.closest('a[href="#/orders"], button')
      if (!el) return

      const href = el.getAttribute('href') || ''
      const hitAccount = href === '#/orders' || (el.textContent || '').includes('حسابي')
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
  const { pathname, search } = useLocation()
  const { settings } = useSettings()
  const isOwner = useIsAppOwner()

  const [cashierMode, setCashierMode] = useState(() => readCashierMode())
  const [tempCustomerView, setTempCustomerView] = useState(() => readTempCustomerView())
  const [deviceName, setDeviceName] = useState(() => readDeviceName())
  const [editingDevice, setEditingDevice] = useState(false)
  const [deviceDraft, setDeviceDraft] = useState(() => readDeviceName())

  const params = new URLSearchParams(search || window.location.search || '')
  const isExplicitCashierRoute =
    pathname.toLowerCase() === '/cashier' || params.get('cashier') === '1'
  const queryDevice = params.get('device')

  useEffect(() => {
    if (queryDevice && queryDevice.trim()) {
      const saved = writeDeviceName(decodeURIComponent(queryDevice))
      setDeviceName(saved)
      setDeviceDraft(saved)
    }
  }, [queryDevice])

  useEffect(() => {
    if (isExplicitCashierRoute) {
      setCashierMode(true)
      writeCashierMode(true)
      setTempCustomerView(false)
      writeTempCustomerView(false)
    }
  }, [isExplicitCashierRoute])

  const isCashierScreen = isExplicitCashierRoute || (cashierMode && !tempCustomerView)

  useEffect(() => {
    document.documentElement.lang = 'ar'
    document.documentElement.dir = 'rtl'
    document.title = isCashierScreen
      ? `${deviceName} — ${settings?.restaurantName || BRAND.name || 'مطاعم بيت الفخامة'}`
      : settings?.restaurantName || BRAND.name || 'مطاعم بيت الفخامة'
  }, [settings?.restaurantName, isCashierScreen, deviceName])

  const handleSaveDeviceName = () => {
    const saved = writeDeviceName(deviceDraft)
    setDeviceName(saved)
    setDeviceDraft(saved)
    setEditingDevice(false)
  }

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

  const previewCustomerMenu = () => {
    setTempCustomerView(true)
    writeTempCustomerView(true)
    navigate('/')
  }

  const returnToCashier = () => {
    setCashierMode(true)
    writeCashierMode(true)
    setTempCustomerView(false)
    writeTempCustomerView(false)
    navigate('/cashier')
  }

  const disableCashierMode = () => {
    setCashierMode(false)
    writeCashierMode(false)
    setTempCustomerView(false)
    writeTempCustomerView(false)
    navigate('/')
  }

  if (isCashierScreen) {
    return (
      <div id="app-shell" className="min-h-dvh bg-[#08080a] text-[#f3ecdd]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/20 bg-[#0c0c10] px-3 sm:px-5 py-2 text-[11.5px]">
          <div className="flex items-center gap-2 min-w-0">
            <Monitor size={14} className="text-amber-300 shrink-0" />
            {editingDevice ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={deviceDraft}
                  onChange={(e) => setDeviceDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSaveDeviceName()
                    if (e.key === 'Escape') {
                      setDeviceDraft(deviceName)
                      setEditingDevice(false)
                    }
                  }}
                  placeholder="مثال: كاشير 1"
                  className="rounded-lg border border-primary/40 bg-[#14141b] px-2 py-0.5 text-[11.5px] text-white focus:outline-none"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={handleSaveDeviceName}
                  className="rounded-md bg-primary/20 p-1 text-primary hover:bg-primary/30 cursor-pointer"
                  aria-label="حفظ اسم الجهاز"
                >
                  <Check size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeviceDraft(deviceName)
                    setEditingDevice(false)
                  }}
                  className="rounded-md bg-white/10 p-1 text-white/60 hover:text-white cursor-pointer"
                  aria-label="إلغاء"
                >
                  <X size={13} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-amber-300 font-bold truncate">{deviceName}</span>
                <span className="text-white/35 hidden sm:inline">• وضع الكاشير مفعّل</span>
                <button
                  type="button"
                  onClick={() => {
                    setDeviceDraft(deviceName)
                    setEditingDevice(true)
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10.5px] text-white/70 hover:text-primary cursor-pointer"
                >
                  <Edit3 size={11} /> اسم الجهاز
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={previewCustomerMenu}
              className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1 text-white/75 hover:text-white cursor-pointer"
            >
              معاينة المنيو
            </button>
            <button
              type="button"
              onClick={disableCashierMode}
              className="rounded-lg border border-rose-400/25 bg-rose-500/10 px-2 py-1 text-[10.5px] text-rose-200/85 hover:text-rose-200 cursor-pointer"
            >
              إلغاء الكاشير
            </button>
          </div>
        </div>
        <CashierOrdersView />
      </div>
    )
  }

  return (
    <div
      id="app-shell"
      className="min-h-dvh flex flex-col bg-[#08080a] text-[#f3ecdd]"
    >
      {cashierMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/25 bg-[#141007] px-3 sm:px-5 py-2 text-[11.5px]">
          <span className="text-amber-300 font-bold">
            معاينة العملاء ({deviceName} محفوظ كوضع كاشير)
          </span>
          <button
            type="button"
            onClick={returnToCashier}
            className="rounded-lg border border-amber-400/40 bg-amber-400/15 px-2.5 py-1 font-bold text-amber-200 hover:bg-amber-400/25 cursor-pointer"
          >
            العودة لشاشة الكاشير
          </button>
        </div>
      )}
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
          className="flex-1 min-w-0 touch-pan-y"
        >
          <ScrollReset scrollRef={scrollRef} />
          <Suspense fallback={<RouteFallback />}>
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
              <Route path="/cashier" element={<CashierOrdersView />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </Suspense>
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
