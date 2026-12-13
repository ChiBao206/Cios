"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import AndroidApkLink from "./AndroidApkLink";

interface HomeHero3DProps {
  onConsultClick: () => void;
  onExploreClick: () => void;
  featuredProduct?: {
    _id?: string;
    id?: string | number;
    name?: string;
    price?: number;
    image?: string;
  } | null;
  totalProductsCount?: number;
}

const HERO_STATS = [
  { target: 10000, suffix: "+", label: "Khách hàng tin dùng", icon: "fa-users" },
  { target: 520, suffix: "+", label: "Dự án đã thi công", icon: "fa-building" },
  { target: 24, suffix: " Tháng", label: "Bảo hành 1 đổi 1", icon: "fa-shield-alt" },
  { target: 2, suffix: " Giờ", label: "Lắp đặt siêu tốc", icon: "fa-bolt" },
];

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
  onConsultClick,
  onExploreClick,
  featuredProduct,
  totalProductsCount = 40,
}: HomeHero3DProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [counts, setCounts] = useState<number[]>(HERO_STATS.map((s) => s.target));
  const [activeSlide, setActiveSlide] = useState(0);

  const highlightFeatures = [
    {
      icon: "fa-eye",
      title: "Độ Phân Giải 4K Ultra HD",
      desc: "Cảm biến Starlight ghi hình có màu sắc nét cả ban đêm",
      badge: "FULL COLOR",
    },
    {
      icon: "fa-brain",
      title: "Nhận Diện AI 4.0 Thông Minh",
      desc: "Phân biệt người & xe chính xác 99.6%, cảnh báo tức thì",
      badge: "SMART AI",
    },
    {
      icon: "fa-cloud-upload-alt",
      title: "Lưu Trữ Đám Mây & Thẻ Nhớ",
      desc: "Mã hóa AES-256 chuẩn ngân hàng, xem lại mọi lúc mọi nơi",
      badge: "BẢO MẬT",
    },
  ];

  // Hiệu ứng đếm số mượt khi vào trang
  useEffect(() => {
    let rafId = 0;
    const duration = 1200;
    const start = performance.now();

    const animate = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCounts(HERO_STATS.map((s) => Math.max(1, Math.round(s.target * eased))));
      if (progress < 1) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Tự động xoay nổi bật thẻ tính năng
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % highlightFeatures.length);
    }, 3400);
    return () => clearInterval(timer);
  }, [highlightFeatures.length]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const ry = (x - 0.5) * 16; // -8deg -> +8deg
    const rx = (0.5 - y) * 14; // -7deg -> +7deg
    setTilt({
      rx,
      ry,
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const featuredId = featuredProduct?._id || featuredProduct?.id;
  const featuredImg = featuredProduct?.image || "/uploads/92.jpg";
  const featuredName = featuredProduct?.name || "Camera Wifi AI 4K CIOs Flagship";
  const featuredPrice = Number(featuredProduct?.price || 550000);

  return (
    <>
      <section className="modern-hero hero-3d-section">
        {/* Hiệu ứng nền 3D Ocean Tech */}
        <div className="hero-3d-bg-effects" aria-hidden="true">
          <div className="hero-3d-grid-plane"></div>
          <div className="hero-orb hero-orb-1"></div>
          <div className="hero-orb hero-orb-2"></div>
          <div className="hero-orb hero-orb-3"></div>
          <div className="hero-scan-beam"></div>
        </div>

        <div className="hero-grid hero-3d-grid">
          {/* CỘT TRÁI: THÔNG ĐIỆP CHÍNH + CTA + KPI */}
          <div className="hero-3d-left">
            <div className="hero-badge-pill hero-badge-3d">
              <span className="hero-live-dot"></span>
              <i className="fas fa-shield-virus"></i>
              <span>CÔNG NGHỆ CAMERA AI 4.0 • THẾ HỆ MỚI 2026</span>
            </div>

            <h1 className="hero-title hero-title-3d">
              Giải Pháp <span className="hero-title-glow">An Ninh 360°</span> & Giám Sát Thông Minh Toàn Diện
            </h1>

            <p className="hero-desc hero-desc-3d">
              CIOs Camera mang đến hệ sinh thái camera an ninh chuẩn <strong>4K Ultra HD</strong>, nhận diện khuôn mặt & chuyển động bằng AI tức thì, đàm thoại 2 chiều sắc nét và lắp đặt thẩm mỹ trọn gói tại nhà.
            </p>

            <div className="hero-actions hero-actions-3d">
              <button
                type="button"
                className="btn-hero-primary btn-3d-shine"
                onClick={onConsultClick}
              >
                <i className="fas fa-headset"></i>
                <span>Nhận Tư Vấn Miễn Phí</span>
              </button>

              <button
                type="button"
                className="btn-hero-secondary btn-3d-glass"
                onClick={onExploreClick}
              >
                <i className="fas fa-shopping-bag"></i>
                <span>Khám Phá {totalProductsCount}+ Sản Phẩm</span>
              </button>

              <AndroidApkLink variant="hero" />
            </div>

            {/* Dãy chỉ số ấn tượng */}
            <div className="hero-kpi-strip">
              {HERO_STATS.map((stat, idx) => (
                <div className="hero-kpi-card" key={stat.label}>
                  <div className="hero-kpi-top">
                    <i className={`fas ${stat.icon}`}></i>
                    <strong>
                      {counts[idx].toLocaleString("vi-VN")}
                      {stat.suffix}
                    </strong>
                  </div>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* CỘT PHẢI: SÂN KHẤU 3D TƯƠNG TÁC HOLOGRAPHIC */}
          <div
            ref={stageRef}
            className="hero-3d-stage-wrap"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >
            <div
              className="hero-3d-card"
              style={{
                transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              }}
            >
              {/* Ánh sáng phản chiếu theo chuột */}
              <div
                className="hero-3d-glare"
                style={{
                  background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(186, 230, 253, 0.34), transparent 62%)`,
                }}
              />

              {/* Header trạng thái live trong card 3D */}
              <div className="hero-stage-topbar">
                <div className="hero-stage-brand">
                  <img src="/logo-cios.png" alt="CIOs Camera" className="hero-stage-logo" />
                  <div>
                    <strong>CIOs AI Vision</strong>
                    <span>Hệ thống giám sát 24/7</span>
                  </div>
                </div>
                <span className="hero-stage-live-pill">
                  <span className="live-dot-green"></span> AI ACTIVE
                </span>
              </div>

              {/* Khu vực camera 3D lơ lửng + vòng radar */}
              <div className="hero-camera-showcase">
                <div className="hero-radar-ring ring-outer"></div>
                <div className="hero-radar-ring ring-inner"></div>
                <div className="hero-camera-pedestal"></div>

                <Link
                  href={featuredId ? `/product/${featuredId}` : "#products-section"}
                  className="hero-floating-product"
                  title={`Xem chi tiết ${featuredName}`}
                >
                  <img src={featuredImg} alt={featuredName} />
                </Link>

                {/* Floating Badges 3D */}
                <div className="hero-float-chip chip-top-left">
                  <i className="fas fa-video"></i>
                  <span>4K HDR</span>
                </div>
                <div className="hero-float-chip chip-top-right">
                  <i className="fas fa-wifi"></i>
                  <span>Wifi 6 • 360°</span>
                </div>
                <div className="hero-float-chip chip-bottom-left">
                  <i className="fas fa-tint-slash"></i>
                  <span>Chuẩn IP67</span>
                </div>
              </div>

              {/* Thẻ sản phẩm tiêu biểu mini */}
              <Link
                href={featuredId ? `/product/${featuredId}` : "#products-section"}
                className="hero-featured-mini"
              >
                <div className="hero-featured-mini-text">
                  <span className="hero-featured-tag">
                    <i className="fas fa-crown"></i> Đề xuất bán chạy nhất
                  </span>
                  <strong>{featuredName}</strong>
                </div>
                <div className="hero-featured-mini-price">
                  <strong>{featuredPrice.toLocaleString("vi-VN")} đ</strong>
                  <span>Xem ngay <i className="fas fa-arrow-right"></i></span>
                </div>
              </Link>

              {/* 3 Thẻ tính năng công nghệ nổi bật */}
              <div className="hero-3d-features-list">
                {highlightFeatures.map((feat, idx) => (
                  <div
                    key={feat.title}
                    className={`hero-feature-pill hero-feature-3d ${activeSlide === idx ? "is-active" : ""}`}
                    onMouseEnter={() => setActiveSlide(idx)}
                  >
                    <div className="hero-feature-icon">
                      <i className={`fas ${feat.icon}`}></i>
                    </div>
                    <div className="hero-feature-body">
                      <div className="hero-feature-head">
                        <strong>{feat.title}</strong>
                        <span className="hero-feature-mini-badge">{feat.badge}</span>
                      </div>
                      <span>{feat.desc}</span>
                    </div>
                  </div>
                ))}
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
