import React, { useEffect, useRef, useState } from "react";

// غيّر المسار ده حسب مكان حفظ الفيديو النهائي عندك في مجلد public مثلاً: "/videos/bait-alfakhama-intro.mp4"
const INTRO_VIDEO_SRC = "/videos/bait-alfakhama-intro.mp4";

export default function WelcomeIntroModal({
  isOpen = true,
  onClose = () => {},
  onStartOrder = () => {},
}) {
  const videoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    if (!isOpen || !videoRef.current) return;
    setVideoError(false);
    videoRef.current.currentTime = 0;
    videoRef.current.play().catch(() => {
      // في حال منع التشغيل التلقائي يظل جاهزاً بدون كسر الواجهة
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  const handleContinue = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    onStartOrder();
    onClose();
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 sm:p-6 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-amber-500/40 bg-neutral-950 shadow-2xl shadow-amber-950/40">
        {/* شريط علوي هادئ: اسم البراند + زر الصوت + زر تخطي */}
        <div className="absolute top-0 right-0 left-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/75 via-black/35 to-transparent px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="text-sm font-bold tracking-wide text-amber-300">
              مطاعم ومطابخ بيت الفخامة
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!videoError && (
              <button
                type="button"
                onClick={handleToggleMute}
                className="rounded-full border border-amber-400/40 bg-black/60 px-3 py-1 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
              >
                {isMuted ? "تشغيل الصوت 🔇" : "كتم الصوت 🔊"}
              </button>
            )}

            <button
              type="button"
              onClick={handleContinue}
              className="rounded-full border border-white/15 bg-black/60 px-3 py-1 text-xs font-medium text-neutral-200 transition hover:bg-white/10"
            >
              تخطي
            </button>
          </div>
        </div>

        {/* منطقة الفيديو */}
        <div className="relative aspect-[9/16] max-h-[72vh] w-full bg-black">
          {!videoError ? (
            <video
              ref={videoRef}
              src={INTRO_VIDEO_SRC}
              muted={isMuted}
              playsInline
              autoPlay
              onEnded={handleContinue}
              onError={() => setVideoError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="text-base font-bold text-amber-300">
                أهلاً بك في مطاعم ومطابخ بيت الفخامة
              </p>
              <p className="text-sm text-neutral-300">
                نوصلك وين ما كنت بأشهى الأطباق والولائم.
              </p>
            </div>
          )}

          {/* تدرج سفلي ناعم وأزرار الدخول */}
          <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-32 bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

          <div className="relative z-20 -mt-20 flex flex-col gap-2 px-4 pb-4">
            <button
              type="button"
              onClick={handleContinue}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 py-3 text-sm font-extrabold text-neutral-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 active:scale-[0.99]"
            >
              اطلب الآن وتصفح المنيو
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
