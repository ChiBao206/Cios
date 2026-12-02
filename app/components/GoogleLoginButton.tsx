"use client";

import { useState } from "react";

interface GoogleLoginButtonProps {
  label?: string;
  disabled?: boolean;
}

export default function GoogleLoginButton({
  label = "Đăng nhập bằng Google",
  disabled = false,
}: GoogleLoginButtonProps) {
  const [isRedirecting, setIsRedirecting] = useState(false);

  const isDisabled = disabled || isRedirecting;

  return (
    <a
      href="/api/auth/google"
      aria-disabled={isDisabled}
      onClick={(e) => {
        if (isDisabled) {
          e.preventDefault();
          return;
        }
        setIsRedirecting(true);
      }}
      style={{
        width: "100%",
        minHeight: "46px",
        padding: "12px 16px",
        background: "#ffffff",
        color: "#1e293b",
        border: "1px solid #cbd5e1",
        borderRadius: "10px",
        fontSize: "14px",
        fontWeight: "700",
        textDecoration: "none",
        cursor: isDisabled ? "not-allowed" : "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "10px",
        boxSizing: "border-box",
        boxShadow: "0 2px 8px rgba(15, 23, 42, 0.06)",
        transition: "all 0.2s ease",
        opacity: isDisabled ? 0.7 : 1,
        touchAction: "manipulation",
        WebkitTapHighlightColor: "transparent",
        WebkitAppearance: "none",
      }}
      onMouseEnter={(e) => {
        if (!isDisabled) {
          e.currentTarget.style.background = "#f8fafc";
          e.currentTarget.style.borderColor = "#94a3b8";
        }
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "#ffffff";
        e.currentTarget.style.borderColor = "#cbd5e1";
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
        />
      </svg>
      <span>{isRedirecting ? "Đang chuyển hướng Google..." : label}</span>
    </a>
  );
}
