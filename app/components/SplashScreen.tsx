"use client";

import { useEffect, useState } from "react";

export default function SplashScreen() {
  const [fading, setFading] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let shouldSkip = false;
    try {
      shouldSkip =
        Boolean(sessionStorage.getItem("cios_splash_shown")) ||
        window.location.search.includes("google");
      if (!shouldSkip) {
        sessionStorage.setItem("cios_splash_shown", "1");
      }
    } catch {
      // Ignore storage access errors in restricted modes
    }

    if (shouldSkip) {
      const skipTimer = setTimeout(() => {
        setVisible(false);
      }, 0);
      return () => clearTimeout(skipTimer);
    }

    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 1500);

    const hideTimer = setTimeout(() => {
      setVisible(false);
    }, 1950);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  const handleSkip = () => {
    try {
      sessionStorage.setItem("cios_splash_shown", "1");
    } catch {
      // Ignore
    }
    setFading(true);
    setTimeout(() => setVisible(false), 300);
  };

  if (!visible) return null;

  return (
    <div
      className={`cios-splash-overlay${fading ? " is-fading" : ""}`}
      role="status"
      aria-label="Đang khởi động CIOs Camera"
    >
      <style>{`
        .cios-splash-overlay {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          padding: max(env(safe-area-inset-top, 20px), 24px) 24px max(env(safe-area-inset-bottom, 24px), 36px);
          background: radial-gradient(circle at 50% 28%, rgba(56, 189, 248, 0.35) 0%, transparent 55%),
                      linear-gradient(165deg, #082f49 0%, #0c4a6e 42%, #0284c7 100%);
          color: #ffffff;
          opacity: 1;
          transition: opacity 0.45s ease, transform 0.45s ease;
          overflow: hidden;
        }
        .cios-splash-overlay.is-fading {
          opacity: 0;
          transform: scale(1.03);
          pointer-events: none;
        }
        html.cios-splash-skip .cios-splash-overlay {
          display: none !important;
        }
        .cios-splash-top {
          width: 100%;
          display: flex;
          justify-content: flex-end;
        }
        .cios-splash-skip-btn {
          background: rgba(255, 255, 255, 0.16);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.3);
          border-radius: 9999px;
          padding: 6px 14px;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }
        .cios-splash-center {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          width: 100%;
          max-width: 360px;
          animation: ciosSplashPop 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .cios-splash-logo-wrap {
          width: 132px;
          height: 132px;
          border-radius: 30px;
          padding: 6px;
          background: linear-gradient(135deg, rgba(186, 230, 253, 0.9), rgba(14, 165, 233, 0.5));
          box-shadow: 0 20px 50px rgba(2, 132, 199, 0.65), 0 0 0 8px rgba(255, 255, 255, 0.08);
          margin-bottom: 22px;
        }
        .cios-splash-logo {
          width: 100%;
          height: 100%;
          border-radius: 24px;
          object-fit: cover;
          display: block;
        }
        .cios-splash-title {
          font-size: 28px;
          font-weight: 900;
          letter-spacing: 0.05em;
          margin: 0 0 6px;
          text-shadow: 0 4px 16px rgba(8, 47, 73, 0.45);
        }
        .cios-splash-sub {
          font-size: 13px;
          font-weight: 600;
          color: #bae6fd;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin: 0 0 22px;
        }
        .cios-splash-ribbons {
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
        }
        .cios-splash-pill {
          background: rgba(255, 255, 255, 0.14);
          border: 1px solid rgba(186, 230, 253, 0.35);
          border-radius: 12px;
          padding: 9px 14px;
          font-size: 13px;
          font-weight: 700;
          color: #ffffff;
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }
        .cios-splash-pill.highlight {
          background: linear-gradient(90deg, #f59e0b, #fbbf24);
          color: #0f172a;
          border-color: #fde68a;
          font-weight: 800;
          box-shadow: 0 8px 20px rgba(245, 158, 11, 0.35);
        }
        .cios-splash-footer {
          width: 100%;
          max-width: 240px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
        }
        .cios-splash-bar-track {
          width: 100%;
          height: 5px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.22);
          overflow: hidden;
        }
        .cios-splash-bar-fill {
          height: 100%;
          width: 0%;
          border-radius: 9999px;
          background: linear-gradient(90deg, #7dd3fc, #ffffff);
          animation: ciosSplashLoad 1.5s ease-out forwards;
        }
        .cios-splash-foot-text {
          font-size: 11.5px;
          color: #e0f2fe;
          font-weight: 600;
          opacity: 0.9;
        }
        @keyframes ciosSplashPop {
          from { opacity: 0; transform: translateY(14px) scale(0.94); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes ciosSplashLoad {
          from { width: 8%; }
          to { width: 100%; }
        }
      `}</style>

      <div className="cios-splash-top">
        <button type="button" onClick={handleSkip} className="cios-splash-skip-btn">
          Bỏ qua
        </button>
      </div>

      <div className="cios-splash-center">
        <div className="cios-splash-logo-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-512x512.png"
            alt="Logo CIOs Camera"
            className="cios-splash-logo"
          />
        </div>
        <h1 className="cios-splash-title">CIOs CAMERA</h1>
        <p className="cios-splash-sub">Impossible Is Nothing</p>

        <div className="cios-splash-ribbons">
          <div className="cios-splash-pill highlight">
            CAMERA AI 4K • CHÍNH HÃNG 100%
          </div>
          <div className="cios-splash-pill">
            Bảo hành 24 tháng • Lắp đặt hỏa tốc 2H
          </div>
        </div>
      </div>

      <div className="cios-splash-footer">
        <div className="cios-splash-bar-track">
          <div className="cios-splash-bar-fill" />
        </div>
        <span className="cios-splash-foot-text">Đang khởi động ứng dụng...</span>
      </div>
    </div>
  );
}
