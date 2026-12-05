import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Lock, ShieldCheck, ArrowRight, LogOut, LayoutGrid, Inbox,
  UtensilsCrossed, Settings, Tag, PieChart, Image as ImageIcon, Video, RefreshCw,
} from 'lucide-react'
import OrdersTab from '../components/admin/OrdersTab'
import BookingsTab from '../components/admin/BookingsTab'
import MenuTab from '../components/admin/MenuTab'
import SettingsTab from '../components/admin/SettingsTab'
import OffersTab from '../components/admin/OffersTab'
import SummaryTab from '../components/admin/SummaryTab'
import ImagesTab from '../components/admin/ImagesTab'
import VideosTab from '../components/admin/VideosTab'
import { useSettings } from '../hooks/useSite'

// غيّر القيمة دي إلى كلمة المرور الخاصة بك
const ADMIN_PASSCODE = '1234'
const SESSION_KEY = 'fakhama_admin_unlocked_v1'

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
  const [err, setErr] = useState('')

  const submit = (e) => {
    e?.preventDefault?.()
    const clean = String(code || '').trim()
    if (!clean) {
      setErr('الرجاء إدخال كلمة المرور')
      return
    }
    if (clean === ADMIN_PASSCODE) {
      setErr('')
      onUnlock()
    } else {
      setErr('كلمة المرور غير صحيحة')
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
          أدخل كلمة المرور الخاصة بالإدارة للوصول إلى الطلبات والمنيو والإعدادات.
        </p>

        <form onSubmit={submit} className="mt-4 space-y-2">
          <input
            className="field text-center tracking-[0.35em] font-extrabold"
            type="password"
            value={code}
            onChange={(e) => {
              setCode(e.target.value)
              if (err) setErr('')
            }}
            placeholder="••••"
            autoFocus
          />
          {err && <p className="text-[11.5px] text-rose-300">{err}</p>}
          <button type="submit" className="btn-gold w-full py-3 text-[14px] flex items-center justify-center gap-2">
            <ShieldCheck size={16} /> دخول
          </button>
        </form>

        <Link to="/" className="inline-flex items-center gap-1 text-[12px] text-white/40 mt-4 hover:text-primary">
          <ArrowRight size={13} /> الرجوع للمنيو
        </Link>
      </div>
    </div>
  )
}

export default function Admin() {
  const { settings } = useSettings()
  const [unlocked, setUnlocked] = useState(() => {
    try { return sessionStorage.getItem(SESSION_KEY) === '1' } catch { return false }
  })
  const [tab, setTab] = useState('orders')
  const [refreshKey, setRefreshKey] = useState(0)

  const unlock = () => {
    try { sessionStorage.setItem(SESSION_KEY, '1') } catch { /* ignore */ }
    setUnlocked(true)
  }

  const lock = () => {
    try { sessionStorage.removeItem(SESSION_KEY) } catch { /* ignore */ }
    setUnlocked(false)
  }

  if (!unlocked) return <Gate onUnlock={unlock} />

  return (
    <div key={refreshKey} className="max-w-6xl mx-auto w-full px-3 md:px-6 pt-4 pb-28 md:pb-12">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-9 w-9 grid place-items-center rounded-xl bg-primary/12 border border-primary/30 text-primary">
          <ShieldCheck size={18} />
        </span>
        <div className="flex-1 min-w-0">
          <h1 className="font-display gold-text text-xl leading-tight">لوحة تحكم المطعم</h1>
          <p className="text-[10.5px] text-white/35">إدارة الطلبات والمنيو والإعدادات • وضع التخزين المحلي مفعّل</p>
        </div>
        <button
          type="button"
          onClick={() => setRefreshKey((k) => k + 1)}
          className="btn-ghost px-2.5 py-1.5 text-[11.5px] font-bold inline-flex items-center gap-1 text-white/65 hover:text-primary"
          title="تحديث عرض التبويب"
        >
          <RefreshCw size={13} /> تحديث
        </button>
        <button
          type="button"
          onClick={lock}
          className="btn-ghost px-3 py-1.5 text-[11.5px] font-bold inline-flex items-center gap-1.5 text-white/65 hover:text-rose-300"
        >
          <LogOut size={13} /> قفل اللوحة
        </button>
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

      {tab === 'orders' && <OrdersTab settings={settings} />}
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
