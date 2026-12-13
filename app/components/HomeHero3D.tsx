"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import AndroidApkLink from "./AndroidApkLink";

interface FeaturedProduct {
  _id?: string;
  id?: string | number;
  name?: string;
  price?: number | string;
  image?: string;
}

interface HomeHero3DProps {
  onExploreClick: () => void;
  onOpenAiChat?: () => void;
  featuredProduct?: FeaturedProduct | null;
  totalProductsCount?: number;
  saleDiscount?: number;
}

const BRAND_MARQUEE = [
  { name: "HIKVISION", tag: "Đại lý ủy quyền" },
  { name: "IMOU", tag: "Camera Wifi AI #1" },
  { name: "EZVIZ", tag: "Smart Home 4K" },
  { name: "DAHUA", tag: "An ninh chuyên nghiệp" },
  { name: "KBVISION", tag: "Thương hiệu Mỹ" },
  { name: "KBONE", tag: "Tầm nhìn ban đêm" },
  { name: "VANTECH", tag: "Bền bỉ chuẩn IP67" },
  { name: "TP-LINK", tag: "Mạng & Camera Wifi" },
];

export default function HomeHero3D({
  onExploreClick,
  onOpenAiChat,
  featuredProduct,
  totalProductsCount = 40,
  saleDiscount = 0,
}: HomeHero3DProps) {
  const rightRef = useRef<HTMLDivElement>(null);
  const [mouseTilt, setMouseTilt] = useState<{ rx: number; ry: number } | null>(null);
  const [productCountAnim, setProductCountAnim] = useState(Math.max(40, totalProductsCount));

  // Hiệu ứng đếm số mượt cho số thiết bị chính hãng
  useEffect(() => {
    const target = Math.max(40, totalProductsCount);
    let rafId = 0;
    const duration = 900;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setProductCountAnim(Math.max(1, Math.round(target * eased)));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [totalProductsCount]);

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!rightRef.current) return;
    const rect = rightRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMouseTilt({
      ry: (x - 0.5) * 28,
      rx: (0.5 - y) * 20,
    });
  };

  const handleStageMouseLeave = () => {
    setMouseTilt(null);
  };

  const handleAiClick = () => {
    if (onOpenAiChat) {
      onOpenAiChat();
      return;
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("cios-open-chat"));
    }
  };

  const featuredId = featuredProduct?._id || featuredProduct?.id || "92";
  const featuredImg = featuredProduct?.image || "/uploads/32.jpg";
  const rawName = featuredProduct?.name || "Imou Ranger 2 AI 360°";
  const displayName = /imou ranger 2/i.test(rawName) ? "Imou Ranger 2 AI 360°" : rawName;
  const basePrice = Number(featuredProduct?.price || 550000);
  const displayPrice =
    saleDiscount > 0 ? Math.round(basePrice * (1 - saleDiscount / 100)) : basePrice;
  const flashBadgeText = saleDiscount > 0 ? `Flash Sale -${saleDiscount}%` : "Flash Sale -20%";

  return (
    <>
      <section className="hero-3d-demo-section">
        {/* Nền sàn lưới 3D + Quả cầu ánh sáng xanh biển */}
        <div className="hero-3d-demo-bg" aria-hidden="true">
          <div className="hero-demo-grid-floor"></div>
          <div className="hero-demo-orb o1"></div>
          <div className="hero-demo-orb o2"></div>
        </div>

        <div className="hero-3d-demo-container">
          {/* CỘT TRÁI: NỘI DUNG CHUẨN VIDEO DEMO */}
          <div className="hero-demo-left">
            <div className="hero-demo-badge">
              <span className="hero-demo-pulse-dot"></span>
              <span>CÔNG NGHỆ CAMERA AI 4.0 • GIAO DIỆN 3D OCEAN BLUE</span>
            </div>

            <h1 className="hero-demo-title">
              Giải Pháp An Ninh
              <span>Toàn Diện &amp; Sắc Nét 4K</span>
            </h1>

            <p className="hero-demo-desc">
              Trải nghiệm mua sắm thiết bị an ninh thế hệ mới với hiệu ứng 3D mượt mà, Trợ lý AI Gemini tư vấn 24/7 và bảo hành chính hãng 24 tháng 1 đổi 1.
            </p>

            <div className="hero-demo-cta-row">
              <button
                type="button"
                className="btn-demo-3d-primary"
                onClick={onExploreClick}
              >
                <i className="fas fa-bolt"></i>
                <span>Khám phá sản phẩm 3D</span>
              </button>

              <button
                type="button"
                className="btn-demo-3d-ghost"
                onClick={handleAiClick}
              >
                <i className="fas fa-robot"></i>
                <span>Hỏi Trợ lý AI ngay</span>
              </button>

              <AndroidApkLink variant="hero" />
            </div>

            <div className="hero-demo-metrics">
              <div className="hero-demo-metric">
                <strong>{productCountAnim}+</strong>
                <span>Thiết bị chính hãng</span>
              </div>
              <div className="hero-demo-metric">
                <strong>24 Tháng</strong>
                <span>Bảo hành 1 đổi 1</span>
              </div>
              <div className="hero-demo-metric">
                <strong>2 Giờ</strong>
                <span>Lắp đặt hỏa tốc</span>
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: SÂN KHẤU CAMERA 3D + VÒNG HOLOGRAPHIC + 3 CHIP VỆ TINH */}
          <div
            ref={rightRef}
            className="hero-demo-right"
            onMouseMove={handleStageMouseMove}
            onMouseLeave={handleStageMouseLeave}
          >
            <div
              className={`camera-3d-stage-demo ${mouseTilt ? "is-interactive" : ""}`}
              style={
                mouseTilt
                  ? {
                      transform: `rotateY(${mouseTilt.ry}deg) rotateX(${mouseTilt.rx}deg) translateY(-4px)`,
                    }
                  : undefined
              }
            >
              {/* 2 Vòng tròn holographic xoay 3D */}
              <div className="holo-ring-demo" aria-hidden="true"></div>
              <div className="holo-ring-demo r2" aria-hidden="true"></div>

              {/* Thẻ Camera 3D kính trắng sứ lơ lửng */}
              <Link
                href={`/product/${featuredId}`}
                className="camera-card-3d-demo"
                title={`Xem chi tiết ${displayName}`}
              >
                <img src={featuredImg} alt={displayName} />
                <div className="camera-card-label-demo">
                  <strong>{displayName}</strong>
                  <span>{displayPrice.toLocaleString("vi-VN")} đ</span>
                </div>
              </Link>

              {/* 3 Thẻ vệ tinh kính mờ nổi chiều sâu Z */}
              <div className="sat-chip-demo s1">
                <div className="sat-icon-demo">
                  <i className="fas fa-shield-alt"></i>
                </div>
                <span>Bảo hành 24T</span>
              </div>

              <div className="sat-chip-demo s2">
                <div className="sat-icon-demo">
                  <i className="fas fa-wand-magic-sparkles"></i>
                </div>
                <span>AI Nhận diện người</span>
              </div>

              <div className="sat-chip-demo s3">
                <div className="sat-icon-demo">
                  <i className="fas fa-bolt"></i>
                </div>
                <span>{flashBadgeText}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DẢI QUẢNG BÁ THƯƠNG HIỆU CHÍNH HÃNG CHẠY VÔ TẬN */}
      <div className="brand-marquee-strip" aria-label="Thương hiệu phân phối chính hãng">
        <div className="brand-marquee-track">
          {[...BRAND_MARQUEE, ...BRAND_MARQUEE].map((brand, idx) => (
            <div className="brand-marquee-item" key={`${brand.name}-${idx}`}>
              <span className="brand-marquee-dot"></span>
              <strong>{brand.name}</strong>
              <span className="brand-marquee-tag">{brand.tag}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
