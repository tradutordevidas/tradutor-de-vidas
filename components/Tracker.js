"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Avisa o servidor que a página foi aberta. A localização aproximada
// (cidade/estado/país) é lida no servidor a partir do IP, pela Vercel.
export default function Tracker() {
  const pathname = usePathname();
  const sent = useRef("");

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin") || pathname.startsWith("/login")) return;
    if (sent.current === pathname) return;
    sent.current = pathname;
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname, referrer: document.referrer || "" }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);

  return null;
}
