import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { auth } from './lib/auth'
import { CartProvider } from './hooks/useCart'
import { ToastProvider } from './hooks/useToast'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import RoyalSplash from './components/RoyalSplash'
import HomePage from './pages/Home'
import OffersPage from './pages/Offers'
import CartPage from './pages/Cart'
import AccountPage from './pages/Account'
import BookingPage from './pages/Booking'
import AdminPage from './pages/Admin'
import LoginPage from './pages/Login'
import RegisterPage from './pages/Register'
import ForgotPasswordPage from './pages/ForgotPassword'
import ResetPasswordPage from './pages/ResetPassword'

const isAdminPath = (pathname) => pathname === '/admin' || pathname.startsWith('/admin/')

function ProtectedAccountRoute({ children }) {
  const location = useLocation()
  const [user, setUser] = useState(() => auth.getCurrentUser())
  const [ready, setReady] = useState(() => !auth.isLoading?.())

  useEffect(() => {
    setUser(auth.getCurrentUser())
    const unsub = auth.onAuthChange?.((nextUser) => {
      setUser(nextUser ?? auth.getCurrentUser())
      setReady(true)
    })
    const timer = setTimeout(() => setReady(true), 1200)
    return () => {
      clearTimeout(timer)
      if (typeof unsub === 'function') unsub()
    }
  }, [location.pathname])

  if (!ready) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="panel px-6 py-5 text-center text-xs text-white/65">
          جاري التحقق من الجلسة...
        </div>
      </div>
    )
  }

  if (!user) {
    const next = `${location.pathname}${location.search || ''}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }

  return children
}

function ProtectedAdminRoute({ children }) {
  const location = useLocation()
  const [user, setUser] = useState(() => auth.getCurrentUser())
  const [isOwner, setIsOwner] = useState(() => {
    try { return Boolean(auth.isAppOwner?.()) } catch { return false }
  })
  const [ready, setReady] = useState(() => !auth.isLoading?.())

  useEffect(() => {
    const syncAuth = (nextUser) => {
      const current = nextUser ?? auth.getCurrentUser()
      setUser(current)
      try { setIsOwner(Boolean(auth.isAppOwner?.())) } catch { setIsOwner(false) }
      setReady(true)
    }

    syncAuth()
    const unsub = auth.onAuthChange?.(syncAuth)
    const timer = setTimeout(() => setReady(true), 1500)
    return () => {
      clearTimeout(timer)
      if (typeof unsub === 'function') unsub()
    }
  }, [location.pathname])

  if (!ready) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="panel px-6 py-5 text-center text-xs text-white/65">
          جاري التحقق من صلاحيات الإدارة...
        </div>
      </div>
    )
  }

  if (!user) {
    const next = `${location.pathname}${location.search || ''}`
    return <Navigate to={`/login?next=${encodeURIComponent(next)}`} replace />
  }

  if (!isOwner) {
    return <Navigate to="/account" replace />
  }

  return children
}

function AppShell() {
  const location = useLocation()
  const [splashDone, setSplashDone] = useState(false)
  const adminRoute = isAdminPath(location.pathname)

  const handleSplashFinish = useCallback(() => {
    setSplashDone(true)
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [location.pathname])

  return (
    <div className="min-h-screen flex flex-col bg-bg text-ink selection:bg-primary/30 selection:text-primary">
      {!splashDone && <RoyalSplash onFinish={handleSplashFinish} />}

      {!adminRoute && <Header />}

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/booking" element={<BookingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route
            path="/account"
            element={
              <ProtectedAccountRoute>
                <AccountPage />
              </ProtectedAccountRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminPage />
              </ProtectedAdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {!adminRoute && <BottomNav />}
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <CartProvider>
        <BrowserRouter>
          <AppShell />
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: '#141418',
                color: '#fff',
                border: '1px solid rgba(212, 164, 23, 0.35)',
                fontSize: '13px',
              },
            }}
          />
        </BrowserRouter>
      </CartProvider>
    </ToastProvider>
  )
      }
