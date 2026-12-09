      {/* البطاقة الرئيسية */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-primary/30 bg-[#0d0d10] rise shadow-[0_24px_65px_-30px_rgba(212,164,23,0.32)]">
        {/* صورة الواجهة الفخمة */}
        <img
          src={heroImageSrc}
          alt={settings?.restaurantName || BRAND.name}
          loading="eager"
          decoding="sync"
          className="absolute inset-0 z-0 h-full w-full object-cover object-[center_18%] brightness-[1.06] saturate-[1.08] block"
        />

        {/* طبقة تدرج تبدأ من منتصف اللوجو وتشتد للأسفل */}
        <div
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(8,8,10,0.02) 0%, rgba(8,8,10,0.08) 38%, rgba(8,8,10,0.52) 56%, rgba(8,8,10,0.88) 72%, rgba(8,8,10,0.98) 100%)',
          }}
        />

        {/* شارة حجز البوفيهات في الأعلى */}
        <div className="relative z-[2] flex items-center justify-start px-3.5 pt-3.5 md:px-6 md:pt-5">
          <button
            type="button"
            onClick={() => navigate('/booking?type=buffet')}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-gradient-to-l from-[#f6e3a6] via-[#dcae2e] to-[#bf8c0c] px-3.5 py-1.5 text-[11px] md:text-xs font-extrabold text-[#17130a] shadow-[0_8px_22px_-8px_rgba(212,164,23,0.9)] active:scale-95"
          >
            <Sparkles size={13} />
            حجز بوفيهات
          </button>
        </div>

        {/* مساحة علوية لإبراز الواجهة قبل أن تبدأ الطبقة الغامقة عند منتصف اللوجو */}
        <div className="relative z-[2] pt-28 sm:pt-32 md:pt-36 px-3.5 pb-5 md:px-8 md:pb-8">
          <div className="mx-auto w-full max-w-xl rounded-3xl px-4 pt-1 pb-5 md:px-6 md:pb-7">
            <div className="flex flex-col items-center text-center">
              {logoUrl ? (
                <SmartImage
                  src={logoUrl}
                  alt={settings?.restaurantName || BRAND.name}
                  className="h-20 w-20 md:h-24 md:w-24 rounded-full object-cover ring-2 ring-primary/50 shadow-[0_0_46px_-10px_rgba(212,164,23,0.85)]"
                />
              ) : (
                <LogoMark className="h-20 w-20 md:h-24 md:w-24" />
              )}

              <h1 className="font-display gold-text text-[28px] md:text-5xl mt-2.5 leading-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.98)]">
                {settings?.restaurantName || BRAND.name}
              </h1>
              <p className="text-[12px] md:text-sm text-white/80 mt-1 [text-shadow:0_1px_8px_rgba(0,0,0,0.95)]">
                {settings?.tagline || BRAND.tagline}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-3">
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                  open
                    ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
                    : 'border-rose-400/40 bg-rose-400/10 text-rose-300'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-emerald-400 pulse-dot' : 'bg-rose-400'}`} />
                  {open ? 'مفتوح الآن لاستقبال الطلبات' : 'مغلق حاليًا'}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/75">
                  <Bike size={12} /> توصيل {settings?.deliveryTime}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[11px] text-white/75">
                  <Wallet size={12} /> دفع عند الاستلام
                </span>
              </div>

              {!open && (
                <p className="mt-3 text-[12px] text-rose-300/90 bg-rose-500/12 border border-rose-400/25 rounded-xl px-3 py-1.5">
                  {settings?.closedMessage}
                </p>
              )}

              <div className="flex items-center gap-2 mt-5 w-full max-w-sm">
                <button
                  type="button"
                  onClick={() => scrollToCat('chicken')}
                  className="btn-gold flex-1 py-3 text-[14px] active:scale-[0.98]"
                >
                  تصفح المنيو
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/booking?type=buffet')}
                  className="btn-ghost flex-1 py-3 text-[14px] font-bold flex items-center justify-center gap-1.5 bg-[#08080a]/80 border-primary/35 text-amber-300 active:scale-[0.98]"
                >
                  <Sparkles size={15} /> بوفيه وسفر ملكية
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
