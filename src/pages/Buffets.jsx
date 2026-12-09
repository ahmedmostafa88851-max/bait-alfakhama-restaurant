import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Phone,
  MessageCircle,
  Sparkles,
  Utensils,
  Crown,
  CalendarCheck,
  ArrowRight,
  MapPin,
} from 'lucide-react'
import { BRAND } from '../constants'
import { useSettings } from '../hooks/useSite'
import VideoShowcase from '../components/VideoShowcase'

const DIRECT_PHONE = '0558507929'
const DIRECT_WHATSAPP = '966558507929'

export default function Buffets() {
  const navigate = useNavigate()
  const { settings } = useSettings()
  const [logoOk, setLogoOk] = useState(true)

  const whatsappMessage = encodeURIComponent(
    'السلام عليكم، أرغب في الاستفسار وحجز بوفيه / سفرة ملكية من مطاعم ومطابخ بيت الفخامة.'
  )

  const packages = [
    {
      title: 'البوفيهات المفتوحة',
      subtitle: 'للشركات، المناسبات، والتجمعات العائلية',
      desc: 'تشكيلة متكاملة من المقبلات الساخنة والباردة، الأطباق الرئيسية (مندي، مظبي، مدفون، مشويات)، والحلويات مع تجهيز وسخانات فاخرة.',
      icon: Utensils,
    },
    {
      title: 'السفر الملكية والولائم',
      subtitle: 'للأعراس والمناسبات الكبرى والضيافة الخاصة',
      desc: 'تقديم ملكي يليق بضيوفك مع عناية دقيقة بالتفاصيل والكميات والطعم الأصيل من مطبخ بيت الفخامة.',
      icon: Crown,
    },
  ]

  return (
    <div className="max-w-5xl mx-auto w-full px-3 md:px-8 pt-3 md:pt-6 pb-32 md:pb-14">
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#121216] px-3.5 py-1.5 text-[12px] font-bold text-white/85 hover:border-primary/45 hover:text-primary active:scale-95"
        >
          <ArrowRight size={15} />
          <span>رجوع</span>
        </button>

        <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1 text-[11px] font-bold text-amber-300">
          <Sparkles size={13} />
          قسم البوفيهات والولائم
        </span>
      </div>

      <section className="relative overflow-hidden rounded-3xl border border-primary/35 bg-gradient-to-b from-[#171309] via-[#0c0c0f] to-[#08080a] p-5 md:p-8 shadow-[0_24px_60px_-25px_rgba(212,164,23,0.35)]">
        <div className="flex flex-col items-center text-center">
          <div className="h-20 w-20 md:h-24 md:w-24 rounded-full overflow-hidden border-2 border-primary/60 bg-[#0d0d10] shadow-[0_0_30px_rgba(212,164,23,0.4)] flex items-center justify-center">
            {logoOk ? (
              <img
                src="/log.jpg"
                alt={settings?.restaurantName || BRAND?.name || 'مطاعم ومطابخ بيت الفخامة'}
                onError={() => setLogoOk(false)}
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="font-display text-2xl font-black text-amber-300">
                {(settings?.restaurantName || BRAND?.name || 'ب').slice(0, 1)}
              </span>
            )}
          </div>

          <h1 className="font-display gold-text mt-3 text-2xl md:text-4xl">
            بوفيهات وسفر ملكية
          </h1>
          <p className="mt-1.5 max-w-xl text-[12.5px] md:text-sm text-white/75 leading-relaxed">
            نرتّب مناسباتك وولائمك بأعلى مستوى من الفخامة والجودة — شاهد لقطات البوفيهات وتواصل لإتمام الحجز.
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 w-full max-w-lg">
            <a
              href={`tel:${DIRECT_PHONE}`}
              aria-label="اتصال"
              title="اتصال"
              className="btn-gold inline-flex items-center justify-center gap-2 py-2.5 px-5 text-[13px] font-extrabold active:scale-95"
            >
              <Phone size={17} />
              <span>اتصال</span>
            </a>

            <a
              href={`https://wa.me/${DIRECT_WHATSAPP}?text=${whatsappMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="واتساب"
              title="واتساب"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2.5 px-5 text-[13px] font-extrabold text-emerald-300 hover:bg-emerald-500/25 active:scale-95"
            >
              <MessageCircle size={17} />
              <span>واتساب</span>
            </a>

            <button
              type="button"
              onClick={() => navigate('/booking?type=buffet')}
              className="btn-ghost inline-flex items-center justify-center gap-2 py-2.5 px-4 text-[13px] font-bold border-primary/40 text-amber-200 hover:border-primary active:scale-95"
            >
              <CalendarCheck size={16} />
              <span>نموذج الحجز</span>
            </button>
          </div>

          {(settings?.address || BRAND?.address) && (
            <p className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] text-white/55">
              <MapPin size={13} className="text-primary shrink-0" />
              <span>{settings?.address || BRAND.address}</span>
            </p>
          )}
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {packages.map((pkg) => {
          const Icon = pkg.icon
          return (
            <div
              key={pkg.title}
              className="rounded-2xl border border-primary/20 bg-[#101014] p-4 md:p-5"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid h-10 w-10 place-items-center rounded-xl border border-primary/35 bg-primary/10 text-primary">
                  <Icon size={18} />
                </span>
                <div>
                  <h2 className="font-display text-lg gold-text leading-tight">
                    {pkg.title}
                  </h2>
                  <p className="text-[11px] text-white/50">{pkg.subtitle}</p>
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-white/75">
                {pkg.desc}
              </p>
            </div>
          )
        })}
      </section>

      <section id="buffet-videos" className="mt-7">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl md:text-2xl gold-text">
              مقاطع فيديو للمناسبات والسفر الملكية
            </h2>
            <p className="text-[11.5px] text-white/50">
              تغطيات ولقطات حقيقية لتجهيز المناسبات والولائم والسفر الملكية
            </p>
          </div>
        </div>
        <VideoShowcase />
      </section>
    </div>
  )
            }
