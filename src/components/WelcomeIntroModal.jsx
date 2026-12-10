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

  const handleEnterApp = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    onStartOrder();
    onClose();
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 h-dvh w-screen overflow-hidden bg-black"
    >
      {/* الفيديو مستمر في مكانه بدون تجاوز تلقائي */}
      {!videoError ? (
        <video
          ref={videoRef}
          src={INTRO_VIDEO_SRC}
          muted={isMuted}
          playsInline
          autoPlay
          loop
          onError={() => setVideoError(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-neutral-950 px-6 text-center">
          <p className="text-lg font-bold text-amber-300">
            أهلاً بك في مطاعم ومطابخ بيت الفخامة
          </p>
          <p className="text-sm text-neutral-300">
            نوصلك وين ما كنت بأشهى الأطباق والولائم.
          </p>
        </div>
      )}

      {/* تدرج علوي خفيف لوضوح العنوان وزر الصوت */}
      <div className="pointer-events-none fixed top-0 right-0 left-0 z-10 h-24 bg-gradient-to-b from-black/70 via-black/30 to-transparent" />

      <div className="fixed top-0 right-0 left-0 z-20 flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="text-sm font-bold tracking-wide text-amber-300 drop-shadow">
            مطاعم ومطابخ بيت الفخامة
          </span>
        </div>

        {!videoError && (
          <button
            type="button"
            onClick={handleToggleMute}
            className="rounded-full border border-amber-400/45 bg-black/55 px-3.5 py-1.5 text-xs font-medium text-amber-200 backdrop-blur-sm transition hover:bg-amber-500/20"
          >
            {isMuted ? "تشغيل الصوت 🔇" : "كتم الصوت 🔊"}
          </button>
        )}
      </div>

      {/* تدرج سفلي ناعم وزر الدخول للتطبيق */}
      <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-10 h-32 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

      <div className="fixed right-0 bottom-0 left-0 z-20 px-4 pb-6">
        <button
          type="button"
          onClick={handleEnterApp}
          className="mx-auto block w-full max-w-md rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 py-3.5 text-sm font-extrabold text-neutral-950 shadow-xl shadow-black/50 transition hover:brightness-105 active:scale-[0.99]"
        >
          الدخول إلى التطبيق
        </button>
      </div>
    </div>
  );
}
