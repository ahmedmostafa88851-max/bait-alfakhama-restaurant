// شعار مطاعم بيت الفخامة — مونوغرام ذهبي بسيط واحترافي
// حلقتان ذهبيتان رفيعتان + حرف «ف» بخط عربي أنيق: واضح تمامًا حتى في أصغر حجم،
// بدون أي تفاصيل دقيقة تضيع (لا قبعة شيف ولا ملاعق).
export default function LogoMark({ className = 'h-20 w-20' }) {
  return (
    <span
      className={`relative grid place-items-center rounded-full bg-[radial-gradient(120%_120%_at_50%_0%,#1e1a0f_0%,#0b0b0e_70%)] ring-1 ring-primary/35 shadow-[0_0_46px_-16px_rgba(212,164,23,0.85)] ${className}`}
      aria-hidden
    >
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <defs>
          <linearGradient id="fakhamaGoldMark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f8e7b0" />
            <stop offset="42%" stopColor="#dcb13a" />
            <stop offset="72%" stopColor="#b8860b" />
            <stop offset="100%" stopColor="#f2d98f" />
          </linearGradient>
        </defs>

        {/* حلقة خارجية رفيعة */}
        <circle cx="50" cy="50" r="47" fill="none" stroke="url(#fakhamaGoldMark)" strokeWidth="0.9" opacity="0.5" />
        {/* حلقة داخلية واضحة */}
        <circle cx="50" cy="50" r="40" fill="none" stroke="url(#fakhamaGoldMark)" strokeWidth="2" />

        {/* حرف الفاء — العنصر الأساسي، كبير وواضح */}
        <text
          x="50"
          y="69"
          textAnchor="middle"
          fontFamily="Amiri, Almarai, serif"
          fontSize="52"
          fontWeight="700"
          fill="url(#fakhamaGoldMark)"
        >
          ف
        </text>

        {/* خط قاعدة رفيع يوازن الشكل */}
        <path d="M36 80 H64" stroke="url(#fakhamaGoldMark)" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
      </svg>
    </span>
  )
}
