import React, { useEffect, useRef, useState } from "react";

const INTRO_VIDEO_SRC = "/videos/baitalfakhamaintro.mp4";
const INTRO_POSTER_SRC = "/images/baitalfakhama-intro-poster.jpg";
const INTRO_SEEN_KEY = "bait_alfakhama_intro_seen_v1";

export default function WelcomeIntroModal({
  isOpen = true,
  onClose = () => {},
  onStartOrder = () => {},
  onStartMenu = () => {},
  onSelectCatering = () => {},
  onContactMarketing = () => {},
}) {
  const videoRef = useRef(null);
  const [isMuted, setIsMuted] = useState(true);
  const [videoError, setVideoError] = useState(false);
  const [isDismissed, setIsDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(INTRO_SEEN_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isOpen && !isDismissed) {
      setVideoError(false);
    }
  }, [isOpen, isDismissed]);

  useEffect(() => {
    if (!isOpen || isDismissed || !videoRef.current || videoError) return;
    const el = videoRef.current;
    try {
      el.currentTime = 0;
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {});
      }
    } catch {
      // تجاهل خطأ التشغيل التلقائي على الجوال
    }
  }, [isOpen, isDismissed, videoError]);

  if (!isOpen || isDismissed) return null;

  const markSeen = () => {
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // تجاهل
    }
  };

  const handleEnterApp = (actionFn) => {
    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // تجاهل
      }
    }
    markSeen();
    setIsDismissed(true);
    if (typeof actionFn === "function") {
      actionFn();
    } else {
      onStartOrder();
      onStartMenu();
    }
    onClose();
  };

  const handleToggleMute = (e) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted) {
        videoRef.current.play().catch(() => {});
      }
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[9999] h-dvh w-screen overflow-hidden bg-[#08080a]"
    >
      {!videoError ? (
        <video
          ref={videoRef}
          src={INTRO_VIDEO_SRC}
          poster={INTRO_POSTER_SRC}
          muted={isMuted}
          playsInline
          autoPlay
          preload="metadata"
          onEnded={() => handleEnterApp(onStartOrder)}
          onError={() => setVideoError(true)}
          className="h-full w-full object-contain"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-4 bg-[#08080a] px-6 text-center">
          <p className="text-lg font-bold text-amber-300">
            أهلاً بك في مطاعم ومطابخ بيت الفخامة
          </p>
          <p className="text-sm text-neutral-300">
            نوصلك وين ما كنت بأشهى الأطباق والولائم.
          </p>
          <button
            type="button"
            onClick={() => handleEnterApp(onStartMenu)}
            className="mt-2 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 px-6 py-3 text-sm font-extrabold text-neutral-950"
          >
            الدخول إلى التطبيق
          </button>
        </div>
      )}

      {/* طبقة تدرج علوي خفيفة لوضوح العنوان وزر الصوت */}
      <div className="pointer-events-none fixed top-0 right-0 left-0 z-10 h-20 bg-gradient-to-b from-black/70 to-transparent" />

      <div className="fixed top-0 right-0 left-0 z-20 flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="text-sm font-bold tracking-wide text-amber-300">
            مطاعم ومطابخ بيت الفخامة
          </span>
        </div>

        {!videoError && (
          <button
            type="button"
            onClick={handleToggleMute}
            className="rounded-full border border-amber-400/45 bg-black/60 px-3.5 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
          >
            {isMuted ? "تشغيل الصوت 🔇" : "كتم الصوت 🔊"}
          </button>
        )}
      </div>

      {/* طبقة تدرج سفلي وزر دخول فوري للتطبيق */}
      {!videoError && (
        <>
          <div className="pointer-events-none fixed right-0 bottom-0 left-0 z-10 h-28 bg-gradient-to-t from-black/85 to-transparent" />
          <div className="fixed right-0 bottom-0 left-0 z-20 px-4 pb-6 space-y-2">
            <button
              type="button"
              onClick={() => handleEnterApp(onStartMenu)}
              className="mx-auto block w-full max-w-md rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 py-3.5 text-sm font-extrabold text-neutral-950 transition hover:brightness-105 active:scale-[0.99]"
            >
              الدخول إلى التطبيق
            </button>
            <div className="mx-auto flex max-w-md gap-2">
              <button
                type="button"
                onClick={() => handleEnterApp(onSelectCatering)}
                className="flex-1 rounded-xl border border-amber-400/30 bg-black/55 py-2 text-xs font-bold text-amber-200"
              >
                البوفيهات
              </button>
              <button
                type="button"
                onClick={onContactMarketing}
                className="flex-1 rounded-xl border border-white/15 bg-black/55 py-2 text-xs font-bold text-white/80"
              >
                تواصل معنا
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
