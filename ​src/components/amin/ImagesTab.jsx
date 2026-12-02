import { useMemo, useState } from 'react'
import { Check, Image as ImageIcon, Sparkles, UtensilsCrossed, Loader2, LayoutGrid, Frame, RotateCcw, ArrowDown } from 'lucide-react'
import { useLiveShared } from '../../lib/useLive'
import { useSettings } from '../../hooks/useSite'
import { db } from '../../lib/db'
import { CATEGORIES, customLogo } from '../../constants'
import ImagePicker from '../ImagePicker'
import LogoMark from '../LogoMark'

export default function ImagesTab() {
  const { settings } = useSettings()
  const { data: bannersData } = useLiveShared('banners')
  const { data: menuData } = useLiveShared('menu')
  const [saving, setSaving] = useState('')
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [coverDark, setCoverDark] = useState(null)

  const logoUrl = customLogo(settings)
  const coverDarkValue = coverDark ?? Number(settings?.coverOpacity ?? 32)
  const coverPosition = settings?.coverPosition || 'center'
  const coverGradient = settings?.coverGradient !== false

  const banners = useMemo(
    () => (bannersData || []).slice().sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0)),
    [bannersData],
  )

  const grouped = useMemo(() => {
    const rows = menuData || []
    return CATEGORIES.map((c) => ({
      ...c,
      items: rows
        .filter((r) => r.category === c.key)
        .sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0)),
    })).filter((c) => c.items.length)
  }, [menuData])

  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2500) }

  const saveSetting = async (field, value, key) => {
    setErr('')
    setSaving(key)
    try {
      await db.updateShared('settings', 'site', { [field]: value })
      flash('تم حفظ الإعدادات')
    } catch (e) {
      setErr(e?.say || 'تعذر الحفظ — تأكد من تسجيل دخول حساب المطعم')
    } finally {
      setSaving('')
    }
  }

  const saveSettingsImage = async (field, url, key) => {
    setErr('')
    setSaving(key)
    try {
      await db.updateShared('settings', 'site', { [field]: String(url || '').trim() })
      flash('تم تحديث الصورة')
    } catch (e) {
      setErr(e?.say || 'تعذر الحفظ — تأكد من تسجيل دخول حساب المطعم')
    } finally {
      setSaving('')
    }
  }

  const saveCategoryImage = async (key, url) => {
    setErr('')
    setSaving(`cat-${key}`)
    try {
      const next = { ...(settings?.categoryImages || {}) }
      const clean = String(url || '').trim()
      if (clean) next[key] = clean
      else delete next[key]
      await db.updateShared('settings', 'site', { categoryImages: next })
      flash('تم تحديث صورة القسم')
    } catch (e) {
      setErr(e?.say || 'تعذر الحفظ — تأكد من تسجيل دخول حساب المطعم')
    } finally {
      setSaving('')
    }
  }

  const saveImage = async (coll, id, url, key) => {
    setErr('')
    setSaving(key)
    try {
      await db.updateShared(coll, id, { image: String(url || '').trim() })
      flash('تم تحديث الصورة')
    } catch (e) {
      setErr(e?.say || 'تعذر الحفظ — تأكد من تسجيل دخول حساب المطعم')
    } finally {
      setSaving('')
    }
  }

  return (
    <div className="space-y-3">
      {err && <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3 py-2 text-[12px] text-rose-200">{err}</div>}
      {msg && <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[12px] text-emerald-200 flex items-center gap-1.5"><Check size={13} /> {msg}</div>}

      <div className="rounded-xl border border-primary/25 bg-primary/[0.06] px-3 py-2 text-[11px] text-white/55 leading-relaxed flex items-start gap-1.5">
        <ImageIcon size={13} className="text-primary mt-[2px] shrink-0" />
        <span>
          ارفع الصور من معرض جهازك أو من الكاميرا مباشرة، أو الصق رابط صورة — التغييرات تظهر فورًا لجميع العملاء بعد الحفظ.
          <br />
          <span className="text-white/35">أيقونة التطبيق التي تظهر على شاشة الهاتف ليست داخل التطبيق: تُغيَّر من تبويب «App» ثم بطاقة التطبيق (الاسم والأيقونة).</span>
        </span>
      </div>

      {/* الشعار */}
      <div className="panel p-3">
        <div className="text-[12.5px] font-bold text-white/70 mb-2 flex items-center gap-1.5">
          <Sparkles size={14} className="text-primary" /> شعار المطعم
          {saving === 'logo' && <Loader2 size={12} className="animate-spin text-primary" />}
        </div>
        <div className="flex items-center gap-3">
          <div className="h-16 w-16 shrink-0 grid place-items-center">
            {logoUrl
              ? <img src={logoUrl} alt="" className="h-16 w-16 rounded-full object-cover border border-primary/40" onError={(e) => { e.currentTarget.style.display = 'none' }} />
              : <LogoMark className="h-16 w-16" />}
          </div>
          <div className="flex-1 min-w-0">
            <ImagePicker
              value={logoUrl}
              onChange={(url) => saveSettingsImage('logo', url, 'logo')}
              square
              hint="يظهر في أعلى التطبيق وفي الصفحة الرئيسية — يفضل صورة مربعة. بدون رفع، يظهر الشعار الذهبي الافتراضي."
            />
            {logoUrl && (
              <button
                onClick={() => saveSettingsImage('logo', '', 'logo')}
                className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-white/45 hover:text-primary"
              >
                <RotateCcw size={12} /> الرجوع إلى الشعار الافتراضي
              </button>
            )}
          </div>
        </div>
      </div>

      {/* صورة الغلاف */}
      <div className="panel p-3">
        <div className="text-[12.5px] font-bold text-white/70 mb-2 flex items-center gap-1.5">
          <ImageIcon size={14} className="text-primary" /> صورة خلفية الواجهة
          {saving === 'cover' && <Loader2 size={12} className="animate-spin text-primary" />}
        </div>
        <ImagePicker
          value={settings?.coverImage || ''}
          onChange={(url) => saveSettingsImage('coverImage', url, 'cover')}
          hint="خلفية أعلى الصفحة الرئيسية — صورة عريضة لأطباق المطعم أو الديكور الفخم."
        />

        <div className="mt-2.5 rounded-xl border border-white/10 bg-white/[0.02] p-2.5 space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-white/60">
            <Frame size={13} className="text-primary" /> تأطير الصورة وتعتيمها
          </div>

          <div>
            <div className="text-[10.5px] text-white/40 mb-1">الجزء الذي يظهر من الصورة</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { key: 'top', label: 'أعلى' },
                { key: 'center', label: 'وسط' },
                { key: 'bottom', label: 'أسفل' },
              ].map((o) => (
                <button
                  key={o.key}
                  onClick={() => saveSetting('coverPosition', o.key, 'coverPosition')}
                  className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                    coverPosition === o.key
                      ? 'border-primary/60 bg-primary/15 text-primary'
                      : 'border-white/12 bg-white/[0.03] text-white/55 hover:border-primary/40'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-black/25 p-2">
            <button
              type="button"
              onClick={() => saveSetting('coverGradient', !coverGradient, 'coverGradient')}
              disabled={saving === 'coverGradient'}
              className="w-full flex items-center justify-between gap-2 text-right"
              aria-pressed={coverGradient}
            >
              <span className="flex items-start gap-1.5">
                <ArrowDown size={13} className="text-primary mt-[2px] shrink-0" />
                <span>
                  <span className="block text-[11.5px] font-bold text-white/75">تدرج التعتيم من الأعلى إلى الأسفل</span>
                  <span className="block text-[10px] text-white/35 leading-relaxed mt-0.5">
                    أعلى الصورة يبقى واضحًا، والتعتيم يتزايد تدريجيًا خلف النصوص والأزرار فقط — التدرج يقع فوق الصورة وتحت الكلام، فلا يغطي الحروف.
                  </span>
                </span>
              </span>
              <span
                className={`shrink-0 h-5 w-9 rounded-full border transition-colors relative ${
                  coverGradient ? 'border-primary/60 bg-primary/30' : 'border-white/20 bg-white/10'
                }`}
              >
                <span
                  className={`absolute top-[2px] h-3.5 w-3.5 rounded-full transition-all ${
                    coverGradient ? 'right-[2px] bg-primary' : 'right-[18px] bg-white/50'
                  }`}
                />
              </span>
            </button>
            {saving === 'coverGradient' && (
              <div className="mt-1 flex items-center gap-1 text-[10px] text-primary/70">
                <Loader2 size={11} className="animate-spin" /> جارٍ الحفظ...
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10.5px] text-white/40">{coverGradient ? 'أقصى شدّة تعتيم (أسفل الواجهة)' : 'شدّة التعتيم'}</span>
              <span className="text-[10.5px] font-bold text-primary">{coverDarkValue}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={coverDarkValue}
              onChange={(e) => setCoverDark(Number(e.target.value))}
              className="w-full accent-[#d4a417]"
              aria-label="شدّة تعتيم خلفية الواجهة"
            />
            <p className="text-[10px] text-white/30 mt-1 leading-relaxed">
              {coverGradient
                ? 'الشريط يحدد أقصى كثافة للتعتيم عند أسفل الواجهة؛ 0% = بلا أي تعتيم، 100% = تعتيم كامل أسفل الصورة.'
                : '0% = صورة الواجهة مكشوفة تمامًا، 100% = تعتيم قوي خلف النصوص.'}
            </p>
            {coverDark !== null && coverDark !== Number(settings?.coverOpacity ?? 32) && (
              <button
                onClick={async () => { await saveSetting('coverOpacity', coverDark, 'coverOpacity'); setCoverDark(null) }}
                disabled={saving === 'coverOpacity'}
                className="btn-gold w-full py-2 mt-1.5 text-[12px] flex items-center justify-center gap-1.5"
              >
                {saving === 'coverOpacity' ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />} حفظ التعتيم
              </button>
            )}
          </div>
        </div>
      </div>

      {/* صور الأقسام الستة */}
      <div className="panel p-3">
        <div className="text-[12.5px] font-bold text-white/70 mb-1 flex items-center gap-1.5">
          <LayoutGrid size={14} className="text-primary" /> صور الأقسام الستة
        </div>
        <p className="mb-2 text-[10.5px] text-white/35 leading-relaxed">
          صورة القسم تظهر لكل صنف لا توجد له صورة خاصة به (والأصناف كثيرة، فتغيير صورة القسم يغيّر شكل القسم كله بضغطة واحدة).
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {CATEGORIES.map((cat) => (
            <div key={cat.key} className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[12px] font-bold truncate text-primary">{cat.name}</span>
                {saving === `cat-${cat.key}` && <Loader2 size={12} className="animate-spin text-primary shrink-0" />}
              </div>
              <ImagePicker
                value={settings?.categoryImages?.[cat.key] || ''}
                onChange={(url) => saveCategoryImage(cat.key, url)}
              />
            </div>
          ))}
        </div>
      </div>

      {/* شرائح العروض */}
      <div className="panel p-3">
        <div className="text-[12.5px] font-bold text-white/70 mb-2 flex items-center gap-1.5">
          <Sparkles size={14} className="text-primary" /> صور شرائح العروض ({banners.length})
        </div>
        <div className="space-y-2.5">
          {banners.map((b) => (
            <div key={b.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className={`text-[12px] font-bold truncate ${b.active === false ? 'text-white/35 line-through' : ''}`}>{b.title}</span>
                {saving === `banner-${b.id}` && <Loader2 size={12} className="animate-spin text-primary shrink-0" />}
              </div>
              <ImagePicker
                value={b.image || ''}
                onChange={(url) => saveImage('banners', b.id, url, `banner-${b.id}`)}
              />
            </div>
          ))}
          {!banners.length && <div className="text-[11px] text-white/25">لا توجد شرائح — أضفها من تبويب العروض.</div>}
        </div>
      </div>

      {/* صور الأصناف */}
      {grouped.map((cat) => (
        <div key={cat.key} className="panel p-3">
          <div className="text-[12.5px] font-bold text-primary mb-2 flex items-center gap-1.5">
            <UtensilsCrossed size={14} /> {cat.name} ({cat.items.length})
          </div>
          <div className="space-y-2">
            {cat.items.map((item) => (
              <div key={item.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-2.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className={`text-[12px] font-bold truncate ${item.available === false ? 'text-white/35 line-through' : ''}`}>{item.name}</span>
                  {saving === `menu-${item.id}` && <Loader2 size={12} className="animate-spin text-primary shrink-0" />}
                </div>
                <ImagePicker
                  value={item.image || ''}
                  onChange={(url) => saveImage('menu', item.id, url, `menu-${item.id}`)}
                  square
                  hint={item.image ? undefined : 'بدون صورة خاصة — تظهر صورة القسم العامة (أو ارفع صورة لهذا الصنف).'}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
