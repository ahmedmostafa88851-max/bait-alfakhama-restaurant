import { useEffect, useRef } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { Home, ShoppingBag, ReceiptText, ShieldCheck, Sparkles, Phone } from 'lucide-react'
import { CartProvider, useCart } from './src/hooks/useCart'
import { useSettings } from './hooks/useSite'
import { money, BRAND } from './constants'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import HomePage from './pages/Home'
import CartPage from './pages/Cart'
import CheckoutPage from './pages/Checkout'
import OrderTrackingPage from './pages/OrderTracking'
import MyOrdersPage from './pages/MyOrders'
import BookingPage from './pages/Booking'
import AdminPage from './pages/Admin'

function ScrollReset({ scrollRef }) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
  }, [pathname, scrollRef])
  return null
}

function SideNav() {
  const { count, subtotal } = useCart()
  const { settings } = useSettings()
  const links = [
    { to: '/', label: 'الرئيسية والمنيو', icon: Home, end: true },
    { to: '/cart', label: 'سلة الطلبات', icon: ShoppingBag },
    { to: '/orders', label: 'طلباتي', icon: ReceiptText },
    { to: '/booking', label: 'البوفيهات والسفر الملكية', icon: Sparkles },
    { to: '/admin', label: 'لوحة التحكم', icon: ShieldCheck },
  ]

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col gap-1 border-l border-primary/15 bg-[#0a0a0d] px-3 py-5 overflow-y-auto">
      <div className="px-2 mb-2">
        <div className="font-display gold-text text-lg leading-tight">{settings?.restaurantName || BRAND.name}</div>
        <div className="text-[10.5px] text-white/35">{settings?.tagline || BRAND.tagline}</div>
      </div>

      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-bold transition-colors ${
              isActive ? 'bg-primary/12 text-primary border border-primary/30' : 'text-white/50 border border-transparent hover:text-white/80 hover:bg-white/[0.04]'
            }`
          }
        >
          <Icon size={16} />
          <span className="flex-1">{label}</span>
          {to === '/cart' && count > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[10px] font-extrabold text-[#1a1407]">{count}</span>
          )}
        </NavLink>
      ))}
import { useEffect, useRef } from 'react'
import { HashRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { Home, ShoppingBag, ReceiptText, ShieldCheck, Sparkles, Phone } from 'lucide-react'
import { CartProvider, useCart } from './src/hooks/useCart'
import { useSettings } from './hooks/useSite'
import { money, BRAND } from './constants'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import HomePage from './pages/Home'
import CartPage from './pages/Cart'
import CheckoutPage from './pages/Checkout'
import OrderTrackingPage from './pages/OrderTracking'
import MyOrdersPage from './pages/MyOrders'
import BookingPage from './pages/Booking'
import AdminPage from './pages/Admin'

function ScrollReset({ scrollRef }) {
  const { pathname } = useLocation()
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0
    if (typeof window !== 'undefined') window.scrollTo(0, 0)
  }, [pathname, scrollRef])
  return null
}

function SideNav() {
  const { count, subtotal } = useCart()
  const { settings } = useSettings()
  const links = [
    { to: '/', label: 'الرئيسية والمنيو', icon: Home, end: true },
    { to: '/cart', label: 'سلة الطلبات', icon: ShoppingBag },
    { to: '/orders', label: 'طلباتي', icon: ReceiptText },
    { to: '/booking', label: 'البوفيهات والسفر الملكية', icon: Sparkles },
    { to: '/admin', label: 'لوحة التحكم', icon: ShieldCheck },
  ]

  return (
    <aside className="hidden md:flex w-60 shrink-0 flex-col gap-1 border-l border-primary/15 bg-[#0a0a0d] px-3 py-5 overflow-y-auto">
      <div className="px-2 mb-2">
        <div className="font-display gold-text text-lg leading-tight">{settings?.restaurantName || BRAND.name}</div>
        <div className="text-[10.5px] text-white/35">{settings?.tagline || BRAND.tagline}</div>
      </div>

      {links.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-bold transition-colors ${
              isActive ? 'bg-primary/12 text-primary border border-primary/30' : 'text-white/50 border border-transparent hover:text-white/80 hover:bg-white/[0.04]'
            }`
          }
        >
          <Icon size={16} />
          <span className="flex-1">{label}</span>
          {to === '/cart' && count > 0 && (
            <span className="rounded-full bg-primary px-1.5 text-[10px] font-extrabold text-[#1a1407]">{count}</span>
          )}
        </NavLink>
      ))}
