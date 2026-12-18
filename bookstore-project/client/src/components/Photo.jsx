import { useState } from "react";

// A picture from public/images. Until that file exists, shows `fallback` instead.
export default function Photo({ src, alt = "", className = "", fallback = null }) {
  const [missing, setMissing] = useState(false);
  if (missing) return fallback;
  return <img src={src} alt={alt} onError={() => setMissing(true)} className={className} />;
}
