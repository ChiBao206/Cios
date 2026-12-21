"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bot, ShieldCheck, Sparkles } from "lucide-react";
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

interface FlagshipModel {
  key: string;
  indexLabel: string;
  shortName: string;
  fullName: string;
  category: string;
  watermark: string;
  image: string;
  productId: string;
  summary: string;
  specs: { label: string; value: string }[];
}

const FLAGSHIP_MODELS: FlagshipModel[] = [
  {
    key: "imou-ranger2",
    indexLabel: "01",
    shortName: "Imou Ranger 2",
    fullName: "Imou Ranger 2 AI 360°",
    category: "CAMERA WIFI TRONG NHÀ • SERIES 2026",
    watermark: "RANGER 2",
    image: "/showcase/imou-ranger2.png",
    productId: "92",
    summary:
      "Xoay toàn cảnh 360° không điểm mù, nhận diện chuyển động con người bằng AI thông minh và chế độ riêng tư một chạm cho không gian sống hiện đại.",
    specs: [
      { label: "Độ phân giải", value: "2K QHD" },
      { label: "Góc xoay AI", value: "360° Smart" },
      { label: "Đàm thoại", value: "2 Chiều HD" },
      { label: "Bảo hành", value: "24 Tháng" },
    ],
  },
  {
    key: "imou-bullet2c",
    indexLabel: "02",
    shortName: "Imou Bullet 2C",
    fullName: "Imou Bullet 2C Outdoor",
    category: "CAMERA NGOÀI TRỜI • CHUẨN IP67",
    watermark: "BULLET 2C",
    image: "/showcase/imou-bullet2c.png",
    productId: "94",
    summary:
      "Thiết kế ăng-ten kép bắt sóng xuyên tường mạnh mẽ, vỏ kháng nước bụi chuẩn IP67 vận hành bền bỉ dưới mọi điều kiện thời tiết khắc nghiệt.",
    specs: [
      { label: "Kháng nước", value: "Chuẩn IP67" },
      { label: "Tầm nhìn đêm", value: "30 Mét" },
      { label: "Kết nối", value: "Wifi 2 Râu" },
      { label: "Bảo hành", value: "24 Tháng" },
    ],
  },
  {
    key: "ezviz-c3tn",
    indexLabel: "03",
    shortName: "Ezviz C3TN Pro",
    fullName: "Ezviz C3TN OutPro 3MP",
    category: "FULL-COLOR NIGHT VISION • 3MP",
    watermark: "OUTPRO",
    image: "/showcase/ezviz-c3tn.png",
    productId: "95",
    summary:
      "Cảm biến 3MP siêu nét ghi hình có màu ban đêm sống động, tích hợp còi hú và đèn chiếu chủ động bảo vệ sân vườn, mặt tiền cửa hàng 24/7.",
    specs: [
      { label: "Cảm biến", value: "3MP Ultra" },
      { label: "Ban đêm", value: "Có màu 30m" },
      { label: "Cảnh báo", value: "Còi & Đèn" },
      { label: "Bảo hành", value: "24 Tháng" },
    ],
  },
  {
    key: "kbone-h21p",
    indexLabel: "04",
    shortName: "Kbone H21P",
    fullName: "Kbone H21P Smart Home",
    category: "AN NINH GIA ĐÌNH • BÁN CHẠY #1",
    watermark: "KBONE AI",
    image: "/showcase/kbone-h21p.png",
    productId: "96",
    summary:
      "Tự động bám theo đối tượng chuyển động, phát hiện âm thanh bất thường và kết nối ứng dụng tiếng Việt mượt mà cho gia đình có trẻ nhỏ.",
    specs: [
      { label: "Bám chuyển động", value: "Smart Track" },
      { label: "Lưu trữ", value: "256GB / Cloud" },
      { label: "Cài đặt", value: "3 Phút" },
      { label: "Bảo hành", value: "24 Tháng" },
    ],
  },
];

const BRAND_MARQUEE = [
  { name: "HIKVISION", tag: "Đối tác phân phối" },
  { name: "IMOU", tag: "Camera Wifi AI" },
  { name: "EZVIZ", tag: "Smart Security 4K" },
  { name: "DAHUA", tag: "Giải pháp doanh nghiệp" },
  { name: "KBVISION", tag: "Thương hiệu Mỹ" },
  { name: "KBONE", tag: "An ninh gia đình" },
  { name: "VANTECH", tag: "Chuyên dụng IP67" },
  { name: "TP-LINK", tag: "Hạ tầng mạng Wifi 6" },
];

export default function HomeHero3D({
  onExploreClick,
  onOpenAiChat,
  totalProductsCount = 40,
  saleDiscount = 0,
}: HomeHero3DProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [isAutoPaused, setIsAutoPaused] = useState(false);

  // Tự chuyển mượt giữa các dòng camera flagship mỗi 6 giây nếu khách chưa chọn thủ công
  useEffect(() => {
    if (isAutoPaused) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % FLAGSHIP_MODELS.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isAutoPaused]);

  const current = FLAGSHIP_MODELS[activeIdx];

  const handleAiClick = () => {
    if (onOpenAiChat) {
      onOpenAiChat();
      return;
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("cios-open-chat"));
    }
  };

  return (
    <>
      <section
        className="ed-hero"
        onMouseEnter={() => setIsAutoPaused(true)}
        onMouseLeave={() => setIsAutoPaused(false)}
      >
        {/* Ánh sáng studio đại dương + chữ Watermark khổng lồ phía sau (chuẩn phong cách Editorial) */}
        <div className="ed-hero-ambient" aria-hidden="true">
          <div className="ed-hero-spotlight" />
          <div className="ed-hero-watermark" key={current.watermark}>
            {current.watermark}
          </div>
          <div className="ed-hero-horizon-line" />
        </div>

        <div className="ed-container">
          {/* Thanh trạng thái trên cùng siêu tinh tế */}
          <div className="ed-hero-topbar">
            <div className="ed-hero-kicker">
              <span className="ed-live-indicator" />
              <span>CIOs CAMERA • SHOWROOM CÔNG NGHỆ AN NINH AI 4.0</span>
            </div>
            {saleDiscount > 0 ? (
              <div className="ed-hero-promo-tag">
                <Sparkles size={13} />
                <span>ƯU ĐÃI NGÀY VÀNG -{saleDiscount}% TOÀN BỘ ĐƠN HÀNG</span>
              </div>
            ) : (
              <div className="ed-hero-promo-tag">
                <ShieldCheck size={13} />
                <span>CHÍNH HÃNG 100% • LẮP ĐẶT HỎA TỐC 2 GIỜ</span>
              </div>
            )}
          </div>

          {/* Bố cục chính 2 cột bất đối xứng chuẩn Editorial Showcase */}
          <div className="ed-hero-grid">
            {/* CỘT TRÁI: SÂN KHẤU TRÌNH DIỄN CAMERA TÁCH NỀN TRONG SUỐT */}
            <div className="ed-hero-stage">
              <div className="ed-stage-visual" key={current.key}>
                <div className="ed-stage-floor-glow" aria-hidden="true" />
                <img
                  src={current.image}
                  alt={current.fullName}
                  className="ed-stage-camera-img"
                />
              </div>

              {/* Bộ chọn chuyển mẫu Flagship kiểu Configurator */}
              <div
                className="ed-model-switcher"
                role="tablist"
                aria-label="Chọn dòng camera tiêu biểu"
              >
                {FLAGSHIP_MODELS.map((model, idx) => (
                  <button
                    key={model.key}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeIdx}
                    className={`ed-model-tab ${idx === activeIdx ? "is-active" : ""}`}
                    onClick={() => {
                      setActiveIdx(idx);
                      setIsAutoPaused(true);
                    }}
                  >
                    <span className="ed-model-idx">{model.indexLabel}</span>
                    <span className="ed-model-name">{model.shortName}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* CỘT PHẢI: THÔNG TIN & THÔNG SỐ CHUẨN EDITORIAL */}
            <div className="ed-hero-panel" key={`info-${current.key}`}>
              <div className="ed-panel-eyebrow">{current.category}</div>
              <h1 className="ed-hero-heading">{current.fullName}</h1>
              <p className="ed-hero-summary">{current.summary}</p>

              {/* Lưới thông số kỹ thuật đường kẻ siêu mảnh 1px */}
              <div className="ed-specs-grid">
                {current.specs.map((spec) => (
                  <div className="ed-spec-cell" key={spec.label}>
                    <span className="ed-spec-label">{spec.label}</span>
                    <strong className="ed-spec-value">{spec.value}</strong>
                  </div>
                ))}
              </div>

              {/* Cụm nút hành động gọn, dứt khoát, không rườm rà */}
              <div className="ed-hero-actions">
                <button
                  type="button"
                  className="ed-btn-primary"
                  onClick={onExploreClick}
                >
                  <span>Khám phá {Math.max(40, totalProductsCount)}+ sản phẩm</span>
                  <ArrowRight size={16} />
                </button>

                <Link
                  href={`/product/${current.productId}`}
                  className="ed-btn-secondary"
                >
                  <span>Chi tiết mẫu này</span>
                  <ArrowUpRight size={16} />
                </Link>
              </div>

              <div className="ed-hero-sub-actions">
                <button
                  type="button"
                  className="ed-link-action"
                  onClick={handleAiClick}
                >
                  <Bot size={15} />
                  <span>Hỏi Trợ lý AI Gemini tư vấn 24/7</span>
                </button>
                <span className="ed-sub-sep" aria-hidden="true">•</span>
                <AndroidApkLink variant="hero" />
              </div>
            </div>
          </div>

          {/* Thanh chỉ số uy tín dạng hairline 4 cột ở đáy Hero */}
          <div className="ed-hero-metrics">
            <div className="ed-metric-item">
              <strong>{Math.max(40, totalProductsCount)}+</strong>
              <span>Thiết bị camera &amp; mạng chính hãng</span>
            </div>
            <div className="ed-metric-item">
              <strong>10.000+</strong>
              <span>Gia đình &amp; doanh nghiệp tin dùng</span>
            </div>
            <div className="ed-metric-item">
              <strong>24 Tháng</strong>
              <span>Bảo hành chính hãng 1 đổi 1</span>
            </div>
            <div className="ed-metric-item">
              <strong>2 Giờ</strong>
              <span>Khảo sát &amp; lắp đặt tận nơi TP.HCM</span>
            </div>
          </div>
        </div>
      </section>

      {/* DẢI ĐỐI TÁC PHÂN PHỐI TỐI GIẢN NỀN XANH ĐẬM */}
      <div className="ed-marquee-strip" aria-label="Thương hiệu phân phối chính hãng">
        <div className="brand-marquee-track">
          {[...BRAND_MARQUEE, ...BRAND_MARQUEE].map((brand, idx) => (
            <div className="ed-marquee-item" key={`${brand.name}-${idx}`}>
              <span className="ed-marquee-dot" />
              <strong>{brand.name}</strong>
              <span className="ed-marquee-tag">{brand.tag}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
