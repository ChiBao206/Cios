"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import AndroidApkLink from "./AndroidApkLink";
import { resolveCutoutImage } from "../lib/cutoutImage";

interface HomeHero3DProps {
  onExploreClick: () => void;
  onOpenAiChat?: () => void;
  featuredProduct?: any;
  products?: any[];
  totalProductsCount?: number;
  saleDiscount?: number;
}

interface HeroSlide {
  id: string;
  productId: string;
  watermark: string;
  line1: string;
  line2: string;
  line3: string;
  desc: string;
  price: number;
  image: string;
  stats: { val: string; unit: string; label: string }[];
}

const SLIDE_DURATION_MS = 4500;

const HERO_SLIDES: HeroSlide[] = [
  {
    id: "kbone",
    productId: "96",
    watermark: "2026",
    line1: "KBONE",
    line2: "H21P SMART",
    line3: "AI EDITION",
    desc: "Camera xoay 360° thế hệ mới tích hợp AI bám chuyển động thông minh, đàm thoại 2 chiều sắc nét và bảo vệ riêng tư một chạm.",
    price: 520000,
    image: "/showcase/kbone-h21p.png",
    stats: [
      { val: "360", unit: "độ", label: "Góc xoay toàn cảnh AI" },
      { val: "256", unit: "GB", label: "Hỗ trợ thẻ nhớ & Cloud" },
      { val: "24", unit: "tháng", label: "Bảo hành chính hãng 1-1" },
    ],
  },
  {
    id: "dahua",
    productId: "111",
    watermark: "HERO",
    line1: "DAHUA",
    line2: "HERO A1",
    line3: "LUXURY SERIES",
    desc: "Thiết kế viền Champagne sang trọng chuẩn studio, cảm biến Starlight nhìn đêm siêu rõ và nhận diện con người chính xác tức thì.",
    price: 690000,
    image: "/showcase/dahua-hero.png",
    stats: [
      { val: "2K", unit: "QHD", label: "Độ phân giải siêu nét" },
      { val: "0.3", unit: "giây", label: "Cảnh báo AI về điện thoại" },
      { val: "24", unit: "tháng", label: "Bảo hành chính hãng 1-1" },
    ],
  },
  {
    id: "ezviz",
    productId: "95",
    watermark: "3MP",
    line1: "EZVIZ",
    line2: "C3TN OUTPRO",
    line3: "FULL COLOR",
    desc: "Camera ngoài trời ghi hình có màu ban đêm 30m, tích hợp còi hú và đèn chớp chủ động răn đe xâm nhập trái phép 24/7.",
    price: 1150000,
    image: "/showcase/ezviz-c3tn.png",
    stats: [
      { val: "3MP", unit: "Ultra", label: "Cảm biến màu ban đêm" },
      { val: "IP67", unit: "Pro", label: "Kháng nước & bụi tuyệt đối" },
      { val: "30", unit: "mét", label: "Tầm nhìn đêm Full-Color" },
    ],
  },
  {
    id: "bullet",
    productId: "94",
    watermark: "IP67",
    line1: "IMOU",
    line2: "BULLET 2C",
    line3: "OUTDOOR AI",
    desc: "Ăng-ten kép MIMO bắt sóng xuyên tường cực khỏe, vỏ kháng thời tiết chuẩn IP67 chuyên dụng cho mặt tiền, sân vườn và kho xưởng.",
    price: 790000,
    image: "/showcase/imou-bullet2c.png",
    stats: [
      { val: "2x2", unit: "MIMO", label: "Ăng-ten kép sóng khỏe" },
      { val: "IP67", unit: "Outdoor", label: "Bền bỉ mọi thời tiết" },
      { val: "H.265", unit: "Codec", label: "Tiết kiệm 50% dung lượng" },
    ],
  },
];

const SHOWCASE_LINEUP = [
  {
    productId: "96",
    name: "Kbone H21P AI",
    sub: "Xoay 360° • Đàm thoại 2 chiều",
    watermark: "360",
    specLeft: "Trong nhà • AI Track",
    price: 520000,
    image: "/cutouts/28.png",
  },
  {
    productId: "111",
    name: "Dahua Wifi Hero A1",
    sub: "Viền vàng Luxury • Báo trộm AI",
    watermark: "A1",
    specLeft: "Starlight • 256GB",
    price: 690000,
    image: "/cutouts/13.png",
  },
  {
    productId: "95",
    name: "Ezviz C3TN OutPro",
    sub: "Có màu ban đêm • Còi & Đèn",
    watermark: "3MP",
    specLeft: "Ngoài trời • IP67",
    price: 1150000,
    image: "/cutouts/29.png",
  },
  {
    productId: "103",
    name: "TP-Link Tapo C200",
    sub: "Full HD 360° • Điều khiển giọng nói",
    watermark: "C200",
    specLeft: "Gia đình • Phổ biến",
    price: 590000,
    image: "/cutouts/21.png",
  },
  {
    productId: "110",
    name: "Imou Cruiser S42FP",
    sub: "PTZ Ngoài trời 4MP • Xoay 360°",
    watermark: "4MP",
    specLeft: "Full Color • Đèn kép",
    price: 1450000,
    image: "/cutouts/14.png",
  },
  {
    productId: "125",
    name: "TP-Link Archer AX53",
    sub: "Router Wi-Fi 6 AX3000 Xuyên Tường",
    watermark: "AX53",
    specLeft: "Wi-Fi 6 • Gigabit",
    price: 1490000,
    image: "/cutouts/33.png",
  },
];

export default function HomeHero3D({
  onExploreClick,
  onOpenAiChat,
  products = [],
  totalProductsCount = 40,
  saleDiscount = 0,
}: HomeHero3DProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [cycleTick, setCycleTick] = useState(0);
  const heroRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  // Preload toàn bộ ảnh Hero ngay khi mount -> chuyển slide tức thì 0ms không nháy
  useEffect(() => {
    HERO_SLIDES.forEach((s) => {
      const img = new window.Image();
      img.src = s.image;
    });
  }, []);

  // Tự động chuyển slide đều đặn mỗi 4.5 giây (KHÔNG bị kẹt pause khi chuột đang để trong Hero!)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
      setCycleTick((t) => t + 1);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [cycleTick]);

  const goToSlide = (nextIndex: number) => {
    setSlideIdx((nextIndex + HERO_SLIDES.length) % HERO_SLIDES.length);
    setCycleTick((t) => t + 1);
  };

  // Zero-rerender GPU parallax bằng CSS variables (mượt 60fps tuyệt đối trên laptop!)
  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty("--hx", `${(nx * 16).toFixed(2)}px`);
      el.style.setProperty("--hy", `${(ny * 10).toFixed(2)}px`);
    });
  };

  const handleHeroMouseLeave = () => {
    const el = heroRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    el.style.setProperty("--hx", "0px");
    el.style.setProperty("--hy", "0px");
  };

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const slide = HERO_SLIDES[slideIdx];
  const prevSlide = HERO_SLIDES[(slideIdx - 1 + HERO_SLIDES.length) % HERO_SLIDES.length];
  const nextSlide = HERO_SLIDES[(slideIdx + 1) % HERO_SLIDES.length];

  const matchedDbProd = products.find(
    (p) => String(p.id || p._id) === slide.productId
  );
  const livePrice = Number(matchedDbProd?.price || slide.price);

  const scrollLineup = (dir: "left" | "right") => {
    if (!carouselRef.current) return;
    const step = 330;
    carouselRef.current.scrollBy({
      left: dir === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  const openAi = () => {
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
      {/* 1. SHOWROOM HERO CHUẨN VIDEO MẪU — TỰ CHUYỂN MƯỢT 4.5s + ZERO LAG */}
      <section
        ref={heroRef}
        className="vf-hero"
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={handleHeroMouseLeave}
      >
        {/* Nền chiều sâu + Watermark đặc mờ gradient */}
        <div className="vf-hero-bg" aria-hidden="true">
          <div className="vf-hero-glow" />
          <div className="vf-hero-watermark" key={`wm-${slide.id}`}>
            {slide.watermark}
          </div>
        </div>

        <div className="vf-container vf-hero-inner">
          <div className="vf-hero-main">
            {/* Cột trái: Sân khấu Camera bay nhẹ + 3 thông số phẳng */}
            <div className="vf-hero-visual-col">
              <div className="vf-hero-product-stage" key={`stage-${slide.id}`}>
                <div className="vf-hero-pedestal-shadow" />
                <img
                  src={slide.image}
                  alt={`${slide.line1} ${slide.line2}`}
                  className="vf-hero-camera-img"
                  decoding="async"
                />
              </div>

              <div className="vf-hero-quick-stats" key={`stats-${slide.id}`}>
                {slide.stats.map((st) => (
                  <div className="vf-qstat" key={st.label}>
                    <strong>
                      {st.val} <small>{st.unit}</small>
                    </strong>
                    <span>{st.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cột phải: Tiêu đề 3 tầng + Giá niêm yết + 2 nút sắc nét */}
            <div className="vf-hero-copy-col" key={`copy-${slide.id}`}>
              <h1 className="vf-hero-title">
                <span>{slide.line1}</span>
                <span>{slide.line2}</span>
                <span className="is-accent">{slide.line3}</span>
              </h1>

              <p className="vf-hero-desc">{slide.desc}</p>

              <div className="vf-hero-price-line">
                <span>Giá niêm yết</span>
                <strong>{livePrice.toLocaleString("vi-VN")} ₫</strong>
              </div>

              <div className="vf-hero-cta-group">
                <Link
                  href={`/product/${slide.productId}`}
                  className="vf-btn-solid"
                  data-transition-img={slide.image}
                  data-transition-label={`${slide.line1} ${slide.line2}`}
                >
                  <span>Xem chi tiết</span>
                </Link>
                <button
                  type="button"
                  className="vf-btn-outline"
                  onClick={onExploreClick}
                >
                  <span>Khám phá {Math.max(40, totalProductsCount)}+ thiết bị</span>
                </button>
              </div>

              <div className="vf-hero-extra-links">
                <button type="button" onClick={openAi} className="vf-text-link">
                  <Bot size={14} /> Trợ lý AI tư vấn 24/7
                </button>
                <span className="vf-dot-sep">•</span>
                <AndroidApkLink variant="hero" />
              </div>
            </div>
          </div>

          {/* Thanh điều hướng slide + thanh tiến trình tự chuyển mượt mà */}
          <div className="vf-hero-bottom-nav">
            <button
              type="button"
              className="vf-slide-nav-btn"
              onClick={() => goToSlide(slideIdx - 1)}
            >
              <ChevronLeft size={15} />
              <span>{prevSlide.line1} {prevSlide.line2}</span>
            </button>

            <div className="vf-slide-dots" role="tablist" aria-label="Chọn slide">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  className={`vf-slide-dot ${idx === slideIdx ? "is-active" : ""}`}
                  onClick={() => goToSlide(idx)}
                  aria-label={s.line2}
                >
                  {idx === slideIdx && (
                    <span
                      key={`prog-${cycleTick}-${idx}`}
                      className="vf-slide-dot-progress"
                    />
                  )}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="vf-slide-nav-btn"
              onClick={() => goToSlide(slideIdx + 1)}
            >
              <span>{nextSlide.line1} {nextSlide.line2}</span>
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {/* 2. BANNER ƯU ĐÃI ĐẶC BIỆT (GIỐNG GIÂY 00:09.333 TRONG VIDEO) */}
      <section className="vf-promo-showcase">
        <div className="vf-container">
          <div className="vf-promo-card">
            <div className="vf-promo-copy">
              <span className="vf-eyebrow">
                <Sparkles size={12} /> ƯU ĐÃI THÁNG NÀY • CIOs SECURITY
              </span>
              <h2>
                Giảm tới {saleDiscount > 0 ? `${saleDiscount}%` : "20%"} &amp; Miễn phí lắp đặt
              </h2>
              <p>
                Áp dụng mã <strong>SALE20</strong> khi đặt mua trọn bộ thiết bị an ninh hôm nay. Khảo sát tận nơi trong 2 giờ tại TP.HCM, bảo hành chính hãng 24 tháng 1 đổi 1.
              </p>
              <div className="vf-promo-actions">
                <button
                  type="button"
                  className="vf-btn-solid"
                  onClick={onExploreClick}
                >
                  <span>Nhận ưu đãi ngay</span>
                  <ArrowRight size={15} />
                </button>
                <Link href="/contact" className="vf-btn-outline">
                  <span>Nhận báo giá trọn gói</span>
                </Link>
              </div>
            </div>

            <div className="vf-promo-visual">
              <div className="vf-promo-halo" />
              <img
                src={resolveCutoutImage("/uploads/14.jpg")}
                alt="Camera PTZ AI Ngoài Trời"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. CAROUSEL "DÒNG THIẾT BỊ NỔI BẬT" (GIỐNG GIÂY 00:10 – 00:12) */}
      <section className="vf-lineup-section">
        <div className="vf-container">
          <div className="vf-lineup-header">
            <div>
              <span className="vf-eyebrow">SHOWROOM CHÍNH HÃNG</span>
              <h2>Dòng thiết bị nổi bật</h2>
              <p>
                Từ camera Wifi gia đình xoay 360° đến hệ thống an ninh ngoài trời IP67 và hạ tầng mạng Wi-Fi 6 tốc độ cao.
              </p>
            </div>
            <div className="vf-lineup-controls">
              <button
                type="button"
                className="vf-circle-btn"
                onClick={() => scrollLineup("left")}
                aria-label="Trượt sang trái"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                className="vf-circle-btn"
                onClick={() => scrollLineup("right")}
                aria-label="Trượt sang phải"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="vf-lineup-track" ref={carouselRef}>
            {SHOWCASE_LINEUP.map((item) => {
              const dbMatch = products.find(
                (p) => String(p.id || p._id) === item.productId
              );
              const priceVal = Number(dbMatch?.price || item.price);
              return (
                <Link
                  href={`/product/${item.productId}`}
                  key={item.productId}
                  className="vf-lineup-card"
                >
                  <span className="vf-lineup-watermark" aria-hidden="true">
                    {item.watermark}
                  </span>

                  <div className="vf-lineup-top">
                    <strong>{item.name}</strong>
                    <span>{item.sub}</span>
                  </div>

                  <div className="vf-lineup-img-wrap">
                    <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                  </div>

                  <div className="vf-lineup-bottom">
                    <span className="vf-lineup-spec">{item.specLeft}</span>
                    <strong className="vf-lineup-price">
                      {priceVal.toLocaleString("vi-VN")} ₫
                    </strong>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
