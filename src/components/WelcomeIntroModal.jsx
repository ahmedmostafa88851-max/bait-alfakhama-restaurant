import React, { useEffect, useRef, useState } from "react";

const INTRO_VIDEO_SRC = "/videos/baitalfakhamaintro.mp4";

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
    videoRef.current.play().catch(() => {});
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
      className="fixed inset-0 z-50 flex h-dvh w-screen flex-col justify-between overflow-hidden bg-black"
    >
      {/* شريط علوي شفاف خفيف */}
      <div className="relative z-20 flex items-center justify-between bg-gradient-to-b from-black/75 via-black/35 to-transparent px-4 py-3">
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
            className="rounded-full border border-white/20 bg-black/60 px-3 py-1 text-xs font-medium text-neutral-200 transition hover:bg-white/10"
          >
            تخطي
          </button>
        </div>
      </div>

      {/* الفيديو بكامل المساحة وعلى طبيعته بدون زووم */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
        {!videoError ? (
          <video
            ref={videoRef}
            src={INTRO_VIDEO_SRC}
            muted={isMuted}
            playsInline
            autoPlay
            onEnded={handleContinue}
            onError={() => setVideoError(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-base font-bold text-amber-300">
              أهلاً بك في مطاعم ومطابخ بيت الفخامة
            </p>
            <p className="text-sm text-neutral-300">
              نوصلك وين ما كنت بأشهى الأطباق والولائم.
            </p>
          </div>
        )}
      </div>

      {/* زر الدخول في الأسفل */}
      <div className="relative z-20 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-4 pt-4 pb-5">
        <button
          type="button"
          onClick={handleContinue}
          className="mx-auto block w-full max-w-md rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 py-3 text-sm font-extrabold text-neutral-950 shadow-lg shadow-amber-500/20 transition hover:brightness-105 active:scale-[0.99]"
        >
          اطلب الآن وتصفح المنيو
        </button>
      </div>
    </div>
  );
}
