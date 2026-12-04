import { useEffect, useRef, useState } from "react";

const EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".JPG", ".JPEG", ".PNG", ".WEBP"];

function buildCandidates(src) {
  if (!src || typeof src !== "string") return [];
  const trimmed = src.trim();
  if (!trimmed) return [];

  // الروابط الخارجية أو base64 تبقى كما هي
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    return [trimmed];
  }

  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const lastDot = cleanPath.lastIndexOf(".");
  const lastSlash = cleanPath.lastIndexOf("/");

  // إذا كان للمسار امتداد بعد آخر سلاش
  if (lastDot > lastSlash) {
    const baseWithoutExt = cleanPath.slice(0, lastDot);
    const currentExt = cleanPath.slice(lastDot);
    const list = [cleanPath];

    for (const ext of EXTENSIONS) {
      const candidate = `${baseWithoutExt}${ext}`;
      if (candidate.toLowerCase() !== currentExt.toLowerCase() && !list.includes(candidate)) {
        list.push(candidate);
      }
    }
    return list;
  }

  // إذا لم يكن للمسار امتداد أصلاً، نجرب كل الامتدادات
  return EXTENSIONS.map((ext) => `${cleanPath}${ext}`);
}

export default function SmartImage({
  src,
  alt = "",
  fallbackSrc = "",
  className = "",
  onAllFailed,
  ...rest
}) {
  const candidates = buildCandidates(src);
  const candidatesKey = candidates.join("|");
  const [index, setIndex] = useState(0);
  const notifiedRef = useRef(false);

  useEffect(() => {
    setIndex(0);
    notifiedRef.current = false;
  }, [candidatesKey]);

  useEffect(() => {
    if (candidates.length === 0 && !fallbackSrc && !notifiedRef.current) {
      notifiedRef.current = true;
      onAllFailed?.();
    }
  }, [candidates.length, fallbackSrc, onAllFailed]);

  const handleError = () => {
    setIndex((prev) => {
      if (prev + 1 < candidates.length) {
        return prev + 1;
      }
      if (!fallbackSrc && !notifiedRef.current) {
        notifiedRef.current = true;
        onAllFailed?.();
      }
      return candidates.length;
    });
  };

  if (index < candidates.length) {
    return (
      <img
        src={candidates[index]}
        alt={alt}
        className={className}
        onError={handleError}
        {...rest}
      />
    );
  }

  if (fallbackSrc) {
    return (
      <img
        src={fallbackSrc}
        alt={alt}
        className={className}
        onError={() => {
          if (!notifiedRef.current) {
            notifiedRef.current = true;
            onAllFailed?.();
          }
        }}
        {...rest}
      />
    );
  }

  return null;
}
