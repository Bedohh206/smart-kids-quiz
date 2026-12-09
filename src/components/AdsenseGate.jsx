import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Ads are permitted on the home and trust pages, not gameplay or lesson routes.
const AD_ALLOWED_EXACT = new Set(["/", "/about", "/contact", "/privacy", "/terms"]);

const ADSENSE_CLIENT = "ca-pub-5589341753091612";

function isAdAllowed(pathname) {
  return AD_ALLOWED_EXACT.has(pathname);
}

function loadAdsenseOnce() {
  if (typeof document === "undefined") return;
  if (
    document.querySelector(
      'script[src^="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
    )
  ) return;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  script.crossOrigin = "anonymous";
  document.head.appendChild(script);
}

export default function AdsenseGate() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!isAdAllowed(pathname)) return;
    loadAdsenseOnce();
  }, [pathname]);

  return null;
}
