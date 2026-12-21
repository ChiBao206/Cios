"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { resolveCutoutImage } from "../lib/cutoutImage";

type TransitionMode = "idle" | "intro" | "enter" | "hold" | "exit";

const DEFAULT_SHOWCASE_IMG = "/showcase/kbone-h21p.png";

export default function PageTransitionOverlay() {
  const pathname = usePathname();
  const prevPathRef = useRef<string | null>(null);
  const modeRef = useRef<TransitionMode>("idle");
  const timersRef = useRef<number[]>([]);

  const [mode, setMode] = useState<TransitionMode>("idle");
  const [animKey, setAnimKey] = useState(0);
  const [productImg, setProductImg] = useState<string>(DEFAULT_SHOWCASE_IMG);
  const [productLabel, setProductLabel] = useState<string>("CIOs SECURITY");

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const setSafeMode = useCallback((next: TransitionMode) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const startExitSequence = useCallback(
    (delayMs = 140) => {
      clearTimers();
      const t1 = window.setTimeout(() => {
        setSafeMode("exit");
        const t2 = window.setTimeout(() => {
          setSafeMode("idle");
        }, 560);
        timersRef.current.push(t2);
      }, delayMs);
      timersRef.current.push(t1);
    },
    [clearTimers, setSafeMode]
  );

  // Chạy hiệu ứng slash chéo + giữ sản phẩm giữa màn hình giống 100% giây 00:02.8 -> 00:03.8 & 00:38.0 -> 00:38.8
  const triggerSlashTransition = useCallback(
    (imgSrc?: string, label?: string, autoExitMs?: number) => {
      clearTimers();
      if (imgSrc) {
        setProductImg(resolveCutoutImage(imgSrc));
      } else {
        setProductImg(DEFAULT_SHOWCASE_IMG);
      }
      setProductLabel(label || "CIOs SECURITY");
      setAnimKey((k) => k + 1);
      setSafeMode("enter");

      // Sau khi vệt chéo xanh lướt vào che phủ (340ms) -> giữ sản phẩm rõ giữa màn tối
      const tHold = window.setTimeout(() => {
        if (modeRef.current === "enter") {
          setSafeMode("hold");
        }
      }, 340);
      timersRef.current.push(tHold);

      // Nếu là chuyển danh mục nội bộ (không đổi URL) hoặc fallback an toàn thì tự mở màn
      const maxWait = autoExitMs ?? 1500;
      const tFallback = window.setTimeout(() => {
        if (modeRef.current === "enter" || modeRef.current === "hold") {
          startExitSequence(0);
        }
      }, maxWait);
      timersRef.current.push(tFallback);
    },
    [clearTimers, setSafeMode, startExitSequence]
  );

  // 1. Intro lần đầu vào trang (giống giây 00:00 -> 00:01: sản phẩm lướt ngang từ trái sang phải trên nền tối)
  useEffect(() => {
    if (pathname?.startsWith("/admin")) {
      prevPathRef.current = pathname;
      setSafeMode("idle");
      return;
    }

    if (prevPathRef.current === null) {
      prevPathRef.current = pathname;
      try {
        if (!sessionStorage.getItem("cios_intro_played")) {
          sessionStorage.setItem("cios_intro_played", "1");
          setProductImg(DEFAULT_SHOWCASE_IMG);
          setProductLabel("CIOs SECURITY");
          setAnimKey(1);
          setSafeMode("intro");
          const t = window.setTimeout(() => setSafeMode("idle"), 1020);
          timersRef.current.push(t);
        }
      } catch {
        // ignore storage errors
      }
      return;
    }

    // Khi route mới đã render xong -> chạy nửa sau (vệt chéo xanh quét mở trang mới)
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      if (modeRef.current === "enter") {
        // Đợi tối thiểu đủ thời gian để vệt chéo vào & sản phẩm hiện rõ rồi mới mở ra
        startExitSequence(420);
      } else if (modeRef.current === "hold") {
        startExitSequence(180);
      } else {
        // Trường hợp điều hướng bằng nút Back/Forward trình duyệt
        triggerSlashTransition(DEFAULT_SHOWCASE_IMG, "CIOs SECURITY", 580);
      }
    }
  }, [pathname, setSafeMode, startExitSequence, triggerSlashTransition]);

  // 2. Bắt sự kiện CLICK ngay tại t = 0ms trên mọi Link nội bộ (sản phẩm, dự án, liên hệ, giỏ hàng...)
  //    và bắt custom event 'cios-category-transition' khi bấm chuyển danh mục sản phẩm!
  useEffect(() => {
    const handleDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href") || "";
      if (
        !rawHref.startsWith("/") ||
        rawHref.startsWith("/#") ||
        rawHref.startsWith("/admin") ||
        anchor.hasAttribute("download") ||
        anchor.target === "_blank"
      ) {
        return;
      }

      const targetPath = rawHref.split("?")[0].split("#")[0];
      const currentPath = window.location.pathname;
      if (targetPath === currentPath) return;

      // Tự động lấy đúng ảnh sản phẩm trong thẻ vừa bấm (giống giây 00:38.2 trong video mẫu!)
      let clickedImg = anchor.getAttribute("data-transition-img") || "";
      let clickedLabel = anchor.getAttribute("data-transition-label") || "";

      if (!clickedImg) {
        const cardContainer = anchor.closest(
          ".vf-prod-card, .vf-lineup-card, .vf-hero, .fav-card, .sidebar-order-item"
        );
        const imgEl = (anchor.querySelector("img") ||
          cardContainer?.querySelector("img")) as HTMLImageElement | null;
        if (imgEl && imgEl.getAttribute("src")) {
          const src = imgEl.getAttribute("src") || "";
          if (!src.includes("logo-cios")) {
            clickedImg = src;
          }
        }
        if (!clickedLabel && cardContainer) {
          const titleEl = cardContainer.querySelector("h3, h4, strong, .vf-prod-title");
          if (titleEl?.textContent) {
            clickedLabel = titleEl.textContent.trim().slice(0, 32).toUpperCase();
          }
        }
      }

      if (!clickedLabel) {
        if (targetPath === "/") clickedLabel = "SHOWROOM TRANG CHỦ";
        else if (targetPath === "/projects") clickedLabel = "DỰ ÁN THỰC TẾ";
        else if (targetPath === "/contact") clickedLabel = "LIÊN HỆ & KHẢO SÁT";
        else if (targetPath === "/cart") clickedLabel = "GIỎ HÀNG CỦA BẠN";
        else if (targetPath === "/notifications") clickedLabel = "THÔNG BÁO HỆ THỐNG";
        else clickedLabel = "CIOs CAMERA SHOWROOM";
      }

      triggerSlashTransition(clickedImg || DEFAULT_SHOWCASE_IMG, clickedLabel, 1400);
    };

    const handleCustomTransition = (e: Event) => {
      const detail = (e as CustomEvent<{ image?: string; label?: string; durationMs?: number }>).detail || {};
      triggerSlashTransition(
        detail.image || DEFAULT_SHOWCASE_IMG,
        detail.label || "DANH MỤC THIẾT BỊ",
        detail.durationMs ?? 520
      );
    };

    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("cios-route-transition", handleCustomTransition);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("cios-route-transition", handleCustomTransition);
      clearTimers();
    };
  }, [triggerSlashTransition, clearTimers]);

  if (mode === "idle") return null;

  return (
    <div
      key={animKey}
      className={`vf-transition-stage is-${mode}`}
      aria-hidden="true"
    >
      {/* Nền tối studio che phía dưới */}
      <div className="vf-trans-backdrop" />

      {/* Vệt chéo Ocean Blue trượt ngang (vào & ra y hệt giây 00:03.0 & 00:03.6 video mẫu) */}
      <div className="vf-trans-slash vf-trans-slash-main" />
      <div className="vf-trans-slash vf-trans-slash-sub" />

      {/* Hình sản phẩm / camera trung tâm */}
      <div className="vf-trans-hero-wrap">
        <div className="vf-trans-floor-light" />
        <img src={productImg} alt="" className="vf-trans-product-img" />
        <span className="vf-trans-label">{productLabel}</span>
      </div>
    </div>
  );
}
