import { useEffect, useState } from "react";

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
  ...rest
}) {
  const candidates = buildCandidates(src);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [src]);

  const handleError = () => {
    setIndex((prev) => {
      if (prev + 1 < candidates.length) {
        return prev + 1;
      }
      return candidates.length; // الوصول لمرحلة fallbackSrc أو الإخفاء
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
        {...rest}
      />
    );
  }

  return null;
}

