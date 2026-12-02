"use client";

import { useEffect, useState } from "react";

export default function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const syncStatus = () => {
      const offline = !navigator.onLine;
      setIsOffline(offline);
      if (!offline) {
        setDismissed(false);
      }
    };

    syncStatus();
    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);

    return () => {
      window.removeEventListener("online", syncStatus);
      window.removeEventListener("offline", syncStatus);
    };
  }, []);

  if (!isOffline || dismissed) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        bottom: "16px",
        left: "50%",
        transform: "translateX(-50%)",
        width: "calc(100% - 24px)",
        maxWidth: "560px",
        zIndex: 9999,
        background: "#0f172a",
        color: "#f8fafc",
        border: "1px solid #38bdf8",
        borderRadius: "14px",
        padding: "12px 16px",
        boxShadow: "0 14px 30px rgba(15, 23, 42, 0.35)",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        fontSize: "13px",
        lineHeight: 1.45,
      }}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ flexShrink: 0 }}
        aria-hidden="true"
      >
        <line x1="2" y1="2" x2="22" y2="22" />
        <path d="M8.5 16.5a5 5 0 0 1 7 0" />
        <path d="M2 8.82a15 15 0 0 1 4.17-2.65" />
        <path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76" />
        <path d="M16.85 11.25a10 10 0 0 1 2.22 1.68" />
        <path d="M5 13a10 10 0 0 1 5.24-2.76" />
        <line x1="12" y1="20" x2="12.01" y2="20" />
      </svg>
      <span style={{ flex: 1 }}>
        <strong>Đang ngoại tuyến (Offline):</strong> Bạn vẫn có thể xem sản phẩm đã lưu. Vui lòng bật mạng khi đặt hàng hoặc đăng nhập.
      </span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Đóng thông báo ngoại tuyến"
        style={{
          background: "rgba(255,255,255,0.12)",
          color: "#ffffff",
          border: "none",
          borderRadius: "8px",
          padding: "5px 10px",
          fontSize: "12px",
          fontWeight: "700",
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        Ẩn
      </button>
    </div>
  );
}
