"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function PageTransitionOverlay() {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);
  const [animKey, setAnimKey] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) {
      prevPathRef.current = pathname;
      setActive(false);
      return;
    }

    // Lần đầu mở web trong phiên: chạy intro ngắn gọn mượt như giây 00:00 video mẫu
    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      try {
        if (!sessionStorage.getItem("cios_intro_played")) {
          sessionStorage.setItem("cios_intro_played", "1");
          setAnimKey(1);
          setActive(true);
          const t = window.setTimeout(() => setActive(false), 620);
          return () => window.clearTimeout(t);
        }
      } catch {
        // ignore storage errors
      }
      return;
    }

    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      setAnimKey((k) => k + 1);
      setActive(true);
      const timer = window.setTimeout(() => {
        setActive(false);
      }, 540);
      return () => window.clearTimeout(timer);
    }
  }, [pathname]);

  if (!active) return null;

  return (
    <div key={animKey} className="vf-page-wipe" aria-hidden="true">
      <div className="vf-wipe-beam" />
      <div className="vf-wipe-curtain">
        <div className="vf-wipe-emblem">
          <img src="/showcase/kbone-h21p.png" alt="" />
          <span>CIOs SECURITY</span>
        </div>
      </div>
    </div>
  );
}
