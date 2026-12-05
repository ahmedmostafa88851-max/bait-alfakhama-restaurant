import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, Loader2, ShieldCheck, LogIn, ArrowRight, LayoutGrid, Inbox, UtensilsCrossed, Settings, Tag, PieChart, Image as ImageIcon, Video } from 'lucide-react'
import { db } from '../lib/db'
import { auth } from '../lib/auth'
import OrdersTab from '../components/admin/OrdersTab'
import BookingsTab from '../components/admin/BookingsTab'
import MenuTab from '../components/admin/MenuTab'
import SettingsTab from '../components/admin/SettingsTab'
import OffersTab from '../components/admin/OffersTab'
import SummaryTab from '../components/admin/SummaryTab'
import ImagesTab from '../components/admin/ImagesTab'
import VideosTab from '../components/admin/VideosTab'

const SESSION_KEY = 'fakhama_admin_unlocked'

const TABS = [
  { key: 'orders', label: 'الطلبات', icon: Inbox },
  { key: 'bookings', label: 'الاستفسارات', icon: UtensilsCrossed },
  { key: 'menu', label: 'المنيو', icon: LayoutGrid },
  { key: 'images', label: 'الصور', icon: ImageIcon },
  { key: 'videos', label: 'الفيديوهات', icon: Video },
  { key: 'settings', label: 'الإعدادات', icon: Settings },
  { key: 'offers', label: 'العروض والخصومات', icon: Tag },
  { key: 'summary', label: 'الملخص اليومي', icon: PieChart },
]

function Gate({ onUnlock }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e?.preventDefault?.()
    if (!code.trim() || busy) return
    setBusy(true)
    setErr('')
    try {
      const row = await db.checkSecret('config', 'admin', 'code', code.trim())
      if (row) onUnlock()
      else setErr('كلمة المرور غير صحيحة')
    } catch (e2) {
      setErr(e2?.code === 'SECRET_ATTEMPTS' ? 'محاولات كثيرة — حاول بعد دقيقة' : 'تعذر التحقق الآن، حاول مرة أخرى')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-sm mx-auto w-full px-4 pt-14 pb-28">
      <div className="panel p-6 text-center">
        <div className="mx-auto h-14 w-14 grid place-items-center rounded-full bg-primary/12 border border-primary/35 text-primary">
          <Lock size={24} />
        </div>
        <h1 className="font-display gold-text text-2xl mt-3">لوحة تحكم المطعم</h1>
        <p className="text-[12px] text-white/45 mt-1.5 leading-relaxed">
          أدخل كلمة المرور للوصول إلى الطلبات والمنيو والإعدادات.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-2">
          <input
            className="field text-center tracking-[0.4em] font-extrabold"
            type="password"
            inputMode="numeric"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="•••••"
            autoFocus
          />
          {err && <p className="text-[11.5px] text-rose-300">{err}</p>}
          <button type="submit" disabled={busy} className="btn-gold w-full py-3 text-[14px] flex items-center justify-center gap-2">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />} دخول
          </button>
        </form>

        <Link to="/" className="inline-flex items-center gap-1 text-[12px] text-white/40 mt-4 hover:text-primary">
          <ArrowRight size={13} /> الرجوع للمنيو
        </Link>
      </div>
    </div>
  )
}

function SignInCard({ onContinueAsGuestAdmin }) {
  const [busy, setBusy] = useState(false)
  return (
    <div className="max-w-md mx-auto w-full px-4 pt-14 pb-28">
      <div className="panel p-6 text-center">
        <div className="mx-auto h-14 w-14 grid place-items-center rounded-full bg-primary/12 border border-primary/35 text-primary">
          <ShieldCheck size={24} />
        </div>
        <h1 className="font-display gold-text text-xl mt-3">تسجيل دخول حساب المطعم</h1>
        <p className="text-[12px] text-white/45 mt-2 leading-relaxed">
          لعرض طلبات العملاء وإدارة المنيو، سجّل الدخول بحساب المطعم نفسه الذي أنشأ هذا التطبيق.
        </p>
        <button
          type="button"
          onClick={async () => {
            setBusy(true)
            try { await auth.signIn() } finally { setBusy(false) }
          }}
          disabled={busy}
          className="btn-gold w-full py-3 mt-4 text-[14px] flex items-center justify-center gap-2"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />} تسجيل الدخول
        </button>
        {typeof onContinueAsGuestAdmin === 'function' && (
          <button
            type="button"
            onClick={onContinueAsGuestAdmin}
            className="btn-ghost w-full py-2.5 mt-2 text-[12.5px] font-bold"
          >
            الدخول للوحة بالوضع الحالي
          </button>
        )}
        <Link to="/" className="inline-flex items-center gap-1 text-[12px] text-white/40 mt-4 hover:text-primary">
          <ArrowRight size={13} /> الرجوع للمنيو
        </Link>
      </div>
    </div>
  )
}

export default function Admin() {
  const [unlocked, setUnlocked] = useState(() => {
    try { return sessionStorage.getItem(SESSION_KEY) === '1' } catch { return false }
  })
  const [owner, setOwner] = useState(() => {
    try { return auth.isAppOwner() } catch { return false }
  })
  const [bypassOwnerGate, setBypassOwnerGate] = useState(false)
  const [tab, setTab] = useState('orders')

  useEffect(() => {
    const unsub = auth.onAuthChange(() => {
      try { setOwner(auth.isAppOwner()) } catch { setOwner(false) }
    })
    return () => { if (typeof unsub === 'function') unsub() }
  }, [])

  const unlock = () => {
    try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* ignore */ }
    setUnlocked(true)
  }

  if (!unlocked) return <Gate onUnlock={unlock} />
  if (!owner && !bypassOwnerGate) {
    return <SignInCard onContinueAsGuestAdmin={() => setBypassOwnerGate(true)} />
  }

  return (
    <div className="max-w-6xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-9 w-9 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary">
          <ShieldCheck size={18} />
        </span>
        <div className="flex-1 min-w-0">
          <h1 className="font-display gold-text text-xl leading-tight">لوحة تحكم المطعم</h1>
          <p className="text-[10.5px] text-white/35">إدارة الطلبات والمنيو والإعدادات</p>
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-2.5 md:flex-wrap">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11.5px] font-bold whitespace-nowrap ${
              tab === key ? 'border-primary bg-primary/15 text-primary' : 'border-white/12 text-white/45'
            }`}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>

      {tab === 'orders' && <OrdersTab />}
      {tab === 'bookings' && <BookingsTab />}
      {tab === 'menu' && <MenuTab />}
      {tab === 'images' && <ImagesTab />}
      {tab === 'videos' && <VideosTab />}
      {tab === 'settings' && <SettingsTab />}
      {tab === 'offers' && <OffersTab />}
      {tab === 'summary' && <SummaryTab />}
    </div>
  )
}
