"use client";

import { useEffect, useState } from "react";

export const ANDROID_APK_DOWNLOAD_URL =
  "https://github.com/ChiBao206/Cios/releases/latest/download/CIOs-Camera.apk";

interface AndroidApkLinkProps {
  variant?: "hero" | "footer";
}

export default function AndroidApkLink({ variant = "hero" }: AndroidApkLinkProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const syncVisibility = () => {
      const isNative = Boolean(
        (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
      );
      setVisible(navigator.onLine && !isNative);
    };

    syncVisibility();
    window.addEventListener("online", syncVisibility);
    window.addEventListener("offline", syncVisibility);
    return () => {
      window.removeEventListener("online", syncVisibility);
      window.removeEventListener("offline", syncVisibility);
    };
  }, []);

  if (!visible) return null;

  if (variant === "footer") {
    return (
      <li>
        <a href={ANDROID_APK_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">
          <i className="fab fa-android" style={{ fontSize: "12px" }}></i> Tải App Android (.apk)
        </a>
      </li>
    );
  }

  return (
    <a
      href={ANDROID_APK_DOWNLOAD_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="btn-hero-secondary"
      style={{
        textDecoration: "none",
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
      }}
    >
      <i className="fab fa-android"></i> Tải App Android (.apk)
    </a>
  );
}
