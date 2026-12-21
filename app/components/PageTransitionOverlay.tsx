"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export default function PageTransitionOverlay() {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);
  const [animKey, setAnimKey] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    // Bỏ qua trang admin để thao tác quản trị tức thì
    if (pathname?.startsWith("/admin")) {
      prevPathRef.current = pathname;
      setActive(false);
      return;
    }

    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      return;
    }

    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      setAnimKey((k) => k + 1);
      setActive(true);
      const timer = setTimeout(() => {
        setActive(false);
      }, 780);
      return () => clearTimeout(timer);
    }
  }, [pathname]);

  if (!active) return null;

  return (
    <div key={animKey} className="vf-page-wipe" aria-hidden="true">
      <div className="vf-wipe-layer vf-wipe-accent" />
      <div className="vf-wipe-layer vf-wipe-dark">
        <div className="vf-wipe-emblem">
          <img src="/showcase/kbone-h21p.png" alt="" />
          <span>CIOs SECURITY</span>
        </div>
      </div>
    </div>
  );
}
