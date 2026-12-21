"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Expand,
  Gift,
  Heart,
  PhoneCall,
  ShoppingCart,
  Star,
  X,
  Zap,
} from "lucide-react";
import Header from "./Header";
import Footer from "./Footer";
import FloatingActions from "./FloatingActions";
import ProductCard3D from "./ProductCard3D";
import { isCutoutPath, resolveCutoutImage } from "../lib/cutoutImage";

interface ProductDetailShowroomProps {
  user: any;
  onLogout: () => void;
  product: any;
  categoryName: string;
  productBrand: string;
  productType: string;
  currentPrice: number;
  isSaleDay: boolean;
  saleDiscount: number;
  isFavorited: boolean;
  onToggleFavorite: (prod: any) => void;
  productImages: string[];
  activeImageIndex: number;
  setActiveImageIndex: (idx: number) => void;
  onPrevImg: (e?: React.MouseEvent) => void;
  onNextImg: (e?: React.MouseEvent) => void;
  isZoomModalOpen: boolean;
  setIsZoomModalOpen: (v: boolean) => void;
  highlights: { icon: string; title: string; desc: string }[];
  specs: { label: string; value: string; highlight?: boolean; green?: boolean }[];
  extraDesc: string;
  giftLines: string[];
  quantity: number;
  onIncreaseQty: () => void;
  onDecreaseQty: () => void;
  onAddToCart: () => void;
  onBuyNow: () => void;
  reviews: any[];
  totalReviews: number;
  avgRating: string | null;
  showReviewForm: boolean;
  setShowReviewForm: (v: boolean) => void;
  newRating: number;
  setNewRating: (n: number) => void;
  hoverRating: number;
  setHoverRating: (n: number) => void;
  newComment: string;
  setNewComment: (s: string) => void;
  reviewImage: string;
  setReviewImage: (s: string) => void;
  onReviewImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSubmitReview: (e: React.FormEvent) => void;
  isSubmittingReview: boolean;
  relatedProducts: any[];
  onBackToHome: () => void;
  onRequireLogin: () => void;
}

export default function ProductDetailShowroom({
  user,
  onLogout,
  product,
  categoryName,
  productBrand,
  productType,
  currentPrice,
  isSaleDay,
  saleDiscount,
  isFavorited,
  onToggleFavorite,
  productImages,
  activeImageIndex,
  setActiveImageIndex,
  onPrevImg,
  onNextImg,
  isZoomModalOpen,
  setIsZoomModalOpen,
  highlights,
  specs,
  extraDesc,
  giftLines,
  quantity,
  onIncreaseQty,
  onDecreaseQty,
  onAddToCart,
  onBuyNow,
  reviews,
  totalReviews,
  avgRating,
  showReviewForm,
  setShowReviewForm,
  newRating,
  setNewRating,
  hoverRating,
  setHoverRating,
  newComment,
  setNewComment,
  reviewImage,
  setReviewImage,
  onReviewImageUpload,
  onSubmitReview,
  isSubmittingReview,
  relatedProducts,
  onBackToHome,
  onRequireLogin,
}: ProductDetailShowroomProps) {
  const [bundleIdx, setBundleIdx] = useState(0);
  const [activeAnchor, setActiveAnchor] = useState("highlights");
  const pdpRootRef = useRef<HTMLDivElement>(null);
  const [consultOpen, setConsultOpen] = useState(false);

  // Live Scroll-Spy cho Sticky Sub-Nav + Scroll-Reveal mượt như video mẫu (giây 00:05 – 00:07)
  useEffect(() => {
    const root = pdpRootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;

    const sectionIds = ["highlights", "overview", "specs", "reviews", "related"];
    const sectionEls = sectionIds
      .map((id) => document.getElementById(`pdp-${id}`))
      .filter((el): el is HTMLElement => Boolean(el));

    const spyObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveAnchor(visible[0].target.id.replace("pdp-", ""));
        }
      },
      { rootMargin: "-25% 0px -55% 0px", threshold: [0.1, 0.35, 0.6] }
    );
    sectionEls.forEach((el) => spyObserver.observe(el));

    const revealEls = Array.from(root.querySelectorAll<HTMLElement>("[data-vf-reveal]"));
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
    );
    revealEls.forEach((el) => revealObserver.observe(el));

    const safety = window.setTimeout(() => {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }, 1400);

    return () => {
      spyObserver.disconnect();
      revealObserver.disconnect();
      window.clearTimeout(safety);
    };
  }, [product?.id, product?._id]);
  const [consultForm, setConsultForm] = useState({
    name: user?.username || "",
    phone: user?.phone || "",
    address: "",
    note: "",
  });
  const [consultSending, setConsultSending] = useState(false);
  const [consultSent, setConsultSent] = useState(false);

  const isNetworkDevice = productType === "switch" || productType === "router";
  const bundles = isNetworkDevice
    ? [
        { label: "Tiêu chuẩn", sub: "Thiết bị nguyên seal chính hãng", extra: 0 },
        { label: "Kèm Cáp Cat6 10m", sub: "Bấm sẵn 2 đầu chống nhiễu", extra: 80000 },
        { label: "Trọn gói Lắp đặt", sub: "Cấu hình tối ưu sóng tận nơi", extra: 200000 },
      ]
    : [
        { label: "Tiêu chuẩn", sub: "Thiết bị nguyên hộp chính hãng", extra: 0 },
        { label: "Kèm Thẻ 64GB", sub: "Lưu tự động 12–15 ngày", extra: 120000 },
        { label: "Thẻ 128GB + Lắp đặt", sub: "Lưu 30 ngày & thi công tận nơi", extra: 250000 },
      ];

  const currentBundle = bundles[bundleIdx] || bundles[0];
  const displayTotal = (currentPrice + currentBundle.extra) * quantity;

  const rawMainImg = productImages[activeImageIndex] || product.image;
  const displayMainImg = resolveCutoutImage(rawMainImg);
  const isPrimaryCutout = isCutoutPath(displayMainImg);

  // Watermark lớn chạy nền sau sản phẩm
  const watermarkText = String(productBrand || "CIOs")
    .replace(/Technology|Systems|Telecom|Labs|Technologies/gi, "")
    .trim()
    .toUpperCase();

  const scrollToSection = (id: string) => {
    setActiveAnchor(id);
    const el = document.getElementById(`pdp-${id}`);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 122;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  const handleConsultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consultForm.name.trim() || !consultForm.phone.trim()) return;
    setConsultSending(true);
    try {
      const res = await fetch("/api/supports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: consultForm.name.trim(),
          phone: consultForm.phone.trim(),
          issue: `[Đặt lịch khảo sát: ${product.name} - ${currentBundle.label}] Đ/c: ${consultForm.address || "TP.HCM"}. Ghi chú: ${consultForm.note || "Tư vấn lắp đặt"}`,
          status: "Chưa trả lời",
        }),
      });
      if (res.ok) {
        setConsultSent(true);
      }
    } catch {
      // ignore
    } finally {
      setConsultSending(false);
    }
  };

  return (
    <div ref={pdpRootRef} className="vf-dark-page">
      <Header user={user} onLogout={onLogout} />

      {/* 1. SHOWROOM CONFIGURATOR HERO (GIỐNG GIÂY 00:03.333 & 00:39.333 TRONG VIDEO) */}
      <section className="vf-pdp-hero">
        <div className="vf-pdp-watermark" aria-hidden="true">
          {watermarkText}
        </div>
        <div className="vf-pdp-spotlight" aria-hidden="true" />

        <div className="vf-container">
          {/* Breadcrumb gọn tinh tế */}
          <div className="vf-pdp-topbar">
            <button type="button" onClick={onBackToHome} className="vf-back-link">
              <ArrowLeft size={15} />
              <span>Danh sách thiết bị</span>
            </button>
            <div className="vf-pdp-crumbs">
              <Link href="/">Trang chủ</Link>
              <span>/</span>
              <span>{categoryName}</span>
              <span>/</span>
              <strong>{product.name}</strong>
            </div>
          </div>

          <div className="vf-pdp-grid">
            {/* CỘT TRÁI: SÂN KHẤU TRÌNH DIỄN SẢN PHẨM */}
            <div className="vf-pdp-stage-col">
              <div className={`vf-pdp-main-visual ${isPrimaryCutout ? "is-cutout" : "is-framed"}`}>
                <div className="vf-pdp-floor-glow" aria-hidden="true" />
                <img src={displayMainImg} alt={product.name} />

                {productImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="vf-pdp-nav prev"
                      onClick={onPrevImg}
                      aria-label="Ảnh trước"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      className="vf-pdp-nav next"
                      onClick={onNextImg}
                      aria-label="Ảnh tiếp"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="vf-pdp-zoom-btn"
                  onClick={() => setIsZoomModalOpen(true)}
                  title="Phóng to ảnh"
                >
                  <Expand size={15} />
                </button>
              </div>

              {/* Thumbnails góc chụp */}
              {productImages.length > 1 && (
                <div className="vf-pdp-thumbs">
                  {productImages.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`vf-pdp-thumb ${activeImageIndex === idx ? "is-active" : ""}`}
                      onClick={() => setActiveImageIndex(idx)}
                    >
                      <img
                        src={resolveCutoutImage(img)}
                        alt={`${product.name} ${idx + 1}`}
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* 4 Thông số tiêu chuẩn dưới chân sân khấu */}
              <div className="vf-pdp-key-strip">
                <div>
                  <span>THƯƠNG HIỆU</span>
                  <strong>{productBrand}</strong>
                </div>
                <div>
                  <span>BẢO HÀNH</span>
                  <strong>24 Tháng 1-1</strong>
                </div>
                <div>
                  <span>THI CÔNG</span>
                  <strong>Trong 2 Giờ</strong>
                </div>
                <div>
                  <span>TÌNH TRẠNG</span>
                  <strong>{Number(product.quantity) > 0 ? `Sẵn ${product.quantity} máy` : "Tạm hết"}</strong>
                </div>
              </div>
            </div>

            {/* CỘT PHẢI: BẢNG CẤU HÌNH ĐẶT HÀNG (CONFIGURATOR PANEL) */}
            <div className="vf-pdp-config-panel">
              <div className="vf-config-head">
                <div className="vf-config-badges">
                  <span className="vf-sku-pill">
                    SKU {String(product.id || product._id).slice(-6).toUpperCase()}
                  </span>
                  {isSaleDay && saleDiscount > 0 && (
                    <span className="vf-sale-pill">-{saleDiscount}% HÔM NAY</span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(product)}
                  className={`vf-fav-circle ${isFavorited ? "is-active" : ""}`}
                  title={isFavorited ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
                >
                  <Heart
                    size={16}
                    fill={isFavorited ? "currentColor" : "none"}
                  />
                </button>
              </div>

              <h1 className="vf-pdp-title">{product.name}</h1>

              <div className="vf-pdp-rating-bar">
                <span className="vf-star-pill">
                  <Star size={13} fill="#38bdf8" color="#38bdf8" />
                  <strong>{avgRating || "4.9"}</strong>
                </span>
                <span>•</span>
                <button
                  type="button"
                  className="vf-inline-link"
                  onClick={() => scrollToSection("reviews")}
                >
                  {totalReviews > 0 ? `${totalReviews} đánh giá` : "Viết đánh giá"}
                </button>
                <span>•</span>
                <span>Đã bán {Number(product.sold) || 0}</span>
              </div>

              {/* Chọn gói tùy chọn kiểu VinFast Configurator */}
              <div className="vf-config-block">
                <span className="vf-config-label">TÙY CHỌN GÓI CẤU HÌNH</span>
                <div className="vf-bundle-list">
                  {bundles.map((b, idx) => (
                    <button
                      key={b.label}
                      type="button"
                      className={`vf-bundle-option ${bundleIdx === idx ? "is-active" : ""}`}
                      onClick={() => setBundleIdx(idx)}
                    >
                      <div>
                        <strong>{b.label}</strong>
                        <span>{b.sub}</span>
                      </div>
                      <em className="vf-bundle-delta">
                        {b.extra === 0 ? "Mặc định" : `+${b.extra.toLocaleString("vi-VN")} ₫`}
                      </em>
                    </button>
                  ))}
                </div>
              </div>

              {/* Ưu đãi đi kèm */}
              <div className="vf-gift-strip">
                <div className="vf-gift-title">
                  <Gift size={14} /> ƯU ĐÃI ĐẶC QUYỀN CIOs CAMERA
                </div>
                <ul>
                  {giftLines.slice(0, 3).map((g, i) => (
                    <li key={i}>
                      <Check size={13} /> <span>{g}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Khung tổng giá & Số lượng */}
              <div className="vf-config-price-box">
                <div>
                  <span className="vf-price-caption">Giá tạm tính (Đã gồm VAT)</span>
                  <div className="vf-price-main-row">
                    <strong>{displayTotal.toLocaleString("vi-VN")} ₫</strong>
                    {isSaleDay && saleDiscount > 0 && (
                      <span className="vf-price-strike">
                        {(Number(product.price) * quantity).toLocaleString("vi-VN")} ₫
                      </span>
                    )}
                  </div>
                </div>

                <div className="vf-qty-box">
                  <button type="button" onClick={onDecreaseQty}>−</button>
                  <span>{quantity}</span>
                  <button type="button" onClick={onIncreaseQty}>+</button>
                </div>
              </div>

              {/* Cụm nút mua hàng & Đặt lịch khảo sát */}
              {Number(product.quantity) > 0 ? (
                <div className="vf-config-cta-stack">
                  <div className="vf-config-cta-row">
                    <button
                      type="button"
                      className="vf-btn-solid"
                      onClick={onBuyNow}
                    >
                      <Zap size={15} />
                      <span>Mua ngay • Giao 2H</span>
                    </button>
                    <button
                      type="button"
                      className="vf-btn-outline"
                      onClick={onAddToCart}
                    >
                      <ShoppingCart size={15} />
                      <span>Thêm vào giỏ</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    className="vf-consult-trigger"
                    onClick={() => {
                      setConsultSent(false);
                      setConsultOpen(true);
                    }}
                  >
                    <CalendarCheck size={15} />
                    <span>Đặt lịch khảo sát &amp; tư vấn lắp đặt miễn phí</span>
                  </button>
                </div>
              ) : (
                <button type="button" disabled className="vf-btn-disabled">
                  Sản phẩm tạm hết hàng
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. STICKY SUB-NAVIGATION BAR (GIỐNG GIÂY 00:04.667 TRONG VIDEO) */}
      <div className="vf-pdp-subnav">
        <div className="vf-container vf-pdp-subnav-inner">
          <div className="vf-subnav-pills">
            {[
              { id: "highlights", label: "Điểm nổi bật" },
              { id: "overview", label: "Tổng quan thiết kế" },
              { id: "specs", label: "Thông số kỹ thuật" },
              { id: "reviews", label: `Đánh giá (${totalReviews})` },
              ...(relatedProducts.length > 0
                ? [{ id: "related", label: "Thiết bị tương tự" }]
                : []),
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={activeAnchor === tab.id ? "is-active" : ""}
                onClick={() => scrollToSection(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="vf-subnav-mini-buy">
            <strong>{currentPrice.toLocaleString("vi-VN")} ₫</strong>
            {Number(product.quantity) > 0 && (
              <button type="button" className="vf-btn-solid" onClick={onBuyNow}>
                <span>Đặt mua</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. ĐIỂM NỔI BẬT — EDITORIAL ZIG-ZAG STORYTELLING (GIỐNG GIÂY 00:05.333 – 00:07.000) */}
      <section id="pdp-highlights" className="vf-pdp-section">
        <div className="vf-container">
          <div className="vf-pdp-sec-head">
            <span className="vf-eyebrow">CÔNG NGHỆ &amp; TRẢI NGHIỆM</span>
            <h2>Điểm nổi bật của {product.name}</h2>
          </div>

          <div className="vf-zigzag-list">
            {highlights.map((h, idx) => {
              const primaryCutout = resolveCutoutImage(product.image);
              const candidateRaw = idx === 0 ? product.image : productImages[idx] || "";
              const resolvedCandidate = candidateRaw ? resolveCutoutImage(candidateRaw) : "";
              const isValidDistinct =
                idx === 0
                  ? true
                  : Boolean(
                      resolvedCandidate &&
                        resolvedCandidate !== primaryCutout &&
                        isCutoutPath(resolvedCandidate)
                    );
              const imgForRow = isValidDistinct ? resolvedCandidate : primaryCutout;
              const angleClass =
                !isValidDistinct && idx === 1
                  ? "is-angle-zoom"
                  : !isValidDistinct && idx === 2
                  ? "is-angle-tilt"
                  : !isValidDistinct && idx === 3
                  ? "is-angle-glow"
                  : "";
              return (
                <div
                  key={idx}
                  data-vf-reveal
                  className={`vf-zigzag-row ${idx % 2 === 1 ? "is-reversed" : ""}`}
                >
                  <div className={`vf-zigzag-media is-cutout ${angleClass}`}>
                    <span className="vf-zigzag-bg-mark" aria-hidden="true">0{idx + 1}</span>
                    <img src={imgForRow} alt={h.title} loading="lazy" decoding="async" />
                  </div>
                  <div className="vf-zigzag-copy">
                    <span className="vf-zigzag-num">0{idx + 1}</span>
                    <h3>{h.title}</h3>
                    <p>{h.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. TỔNG QUAN THIẾT KẾ */}
      <section id="pdp-overview" className="vf-pdp-section vf-pdp-alt-bg">
        <div className="vf-container">
          <div className="vf-overview-split">
            <div>
              <span className="vf-eyebrow">GIỚI THIỆU CHI TIẾT</span>
              <h2>Thiết kế bền bỉ, vận hành ổn định 24/7</h2>
              <p className="vf-overview-lead">
                {product.description ||
                  `Sản phẩm ${product.name} chính hãng phân phối bởi CIOs Camera, đáp ứng tiêu chuẩn an ninh khắt khe cho gia đình và doanh nghiệp.`}
              </p>
              <p className="vf-overview-sub">{extraDesc}</p>
            </div>
            <div className="vf-overview-card">
              <img src={resolveCutoutImage(product.image)} alt={product.name} />
            </div>
          </div>
        </div>
      </section>

      {/* 5. BẢNG THÔNG SỐ KỸ THUẬT */}
      <section id="pdp-specs" className="vf-pdp-section">
        <div className="vf-container">
          <div className="vf-pdp-sec-head">
            <span className="vf-eyebrow">THÔNG SỐ CHI TIẾT</span>
            <h2>Cấu hình &amp; Thông số kỹ thuật</h2>
          </div>

          <div className="vf-specs-table">
            {specs.map((item, idx) => (
              <div className="vf-spec-row" key={idx}>
                <span className="vf-spec-k">{item.label}</span>
                <strong
                  className={`vf-spec-v ${
                    item.green ? "is-green" : item.highlight ? "is-accent" : ""
                  }`}
                >
                  {item.value}
                </strong>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. ĐÁNH GIÁ KHÁCH HÀNG */}
      <section id="pdp-reviews" className="vf-pdp-section vf-pdp-alt-bg">
        <div className="vf-container">
          <div className="vf-pdp-sec-head vf-head-between">
            <div>
              <span className="vf-eyebrow">PHẢN HỒI NGƯỜI DÙNG</span>
              <h2>Đánh giá từ khách hàng ({totalReviews})</h2>
            </div>
            <button
              type="button"
              className="vf-btn-outline"
              onClick={() => {
                if (!user) {
                  alert("Vui lòng đăng nhập để gửi đánh giá!");
                  onRequireLogin();
                  return;
                }
                setShowReviewForm(!showReviewForm);
              }}
            >
              <span>{showReviewForm ? "Đóng khung đánh giá" : "Viết đánh giá của bạn"}</span>
            </button>
          </div>

          {showReviewForm && (
            <form onSubmit={onSubmitReview} className="vf-review-form">
              <div className="vf-rating-picker">
                <span>Chọn mức độ hài lòng:</span>
                <div
                  className="vf-star-inputs"
                  onMouseLeave={() => setHoverRating(0)}
                >
                  {[1, 2, 3, 4, 5].map((st) => (
                    <button
                      type="button"
                      key={st}
                      onClick={() => setNewRating(st)}
                      onMouseEnter={() => setHoverRating(st)}
                      className={st <= (hoverRating || newRating) ? "is-lit" : ""}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                required
                rows={4}
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Chia sẻ trải nghiệm thực tế của bạn về chất lượng hình ảnh, độ ổn định và dịch vụ lắp đặt..."
              />

              <div className="vf-review-form-foot">
                <label className="vf-upload-label">
                  <i className="fas fa-camera" />
                  <span>{reviewImage ? "Đã đính kèm ảnh" : "Đính kèm ảnh thực tế"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={onReviewImageUpload}
                    style={{ display: "none" }}
                  />
                </label>

                <button
                  type="submit"
                  className="vf-btn-solid"
                  disabled={isSubmittingReview}
                >
                  <span>{isSubmittingReview ? "Đang gửi..." : "Gửi đánh giá"}</span>
                </button>
              </div>

              {reviewImage && (
                <div className="vf-review-img-preview">
                  <img src={reviewImage} alt="Preview" />
                  <button type="button" onClick={() => setReviewImage("")}>
                    <X size={13} />
                  </button>
                </div>
              )}
            </form>
          )}

          {reviews.length === 0 ? (
            <div className="vf-empty-reviews">
              Chưa có nhận xét nào cho thiết bị này. Hãy là người đầu tiên chia sẻ trải nghiệm của bạn.
            </div>
          ) : (
            <div className="vf-reviews-list">
              {reviews.map((r, idx) => {
                const rName = r.customer_name || r.customer || r.username || "Khách hàng";
                const rRating = Number(r.rating || 5);
                const rDate = r.createdAt
                  ? new Date(r.createdAt).toLocaleDateString("vi-VN")
                  : "Mới đây";
                return (
                  <div className="vf-review-item" key={idx}>
                    <div className="vf-review-avatar">
                      {rName.charAt(0).toUpperCase()}
                    </div>
                    <div className="vf-review-content">
                      <div className="vf-review-head">
                        <strong>{rName}</strong>
                        <span className="vf-verified-pill">Đã mua tại CIOs</span>
                        <span className="vf-review-date">{rDate}</span>
                      </div>
                      <div className="vf-review-stars-line">
                        {"★".repeat(rRating)}
                        {"☆".repeat(5 - rRating)}
                      </div>
                      <p>{r.comment || r.content}</p>
                      {r.image && (
                        <img
                          src={r.image}
                          alt="Ảnh thực tế"
                          className="vf-review-attached"
                          onClick={() => window.open(r.image, "_blank")}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 7. SẢN PHẨM TƯƠNG TỰ */}
      {relatedProducts.length > 0 && (
        <section id="pdp-related" className="vf-pdp-section">
          <div className="vf-container">
            <div className="vf-pdp-sec-head">
              <span className="vf-eyebrow">GỢI Ý CÙNG DANH MỤC</span>
              <h2>Thiết bị tương tự</h2>
            </div>

            <div className="products-grid-modern">
              {relatedProducts.slice(0, 4).map((p, idx) => (
                <ProductCard3D
                  key={p._id || p.id}
                  product={p}
                  variant="catalog"
                  index={idx}
                  isFavorite={false}
                  isSaleDay={isSaleDay}
                  saleDiscount={saleDiscount}
                  onToggleFavorite={onToggleFavorite}
                  onActionClick={() => {
                    window.location.href = `/product/${p._id || p.id}`;
                  }}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <FloatingActions />
      <Footer />

      {/* MODAL ĐẶT LỊCH KHẢO SÁT MIỄN PHÍ (GIỐNG GIÂY 00:40.000 TRONG VIDEO) */}
      {consultOpen && (
        <div
          className="vf-modal-backdrop"
          onClick={() => setConsultOpen(false)}
        >
          <div
            className="vf-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="vf-modal-close"
              onClick={() => setConsultOpen(false)}
              aria-label="Đóng"
            >
              <X size={18} />
            </button>

            <span className="vf-eyebrow">TRẢI NGHIỆM &amp; LẮP ĐẶT TẬN NƠI</span>
            <h3>Đặt lịch khảo sát miễn phí</h3>
            <p className="vf-modal-sub">
              Thiết bị quan tâm: <strong>{product.name}</strong> ({currentBundle.label})
            </p>

            {consultSent ? (
              <div className="vf-modal-success">
                <Check size={28} />
                <strong>Đã nhận yêu cầu khảo sát!</strong>
                <p>
                  Kỹ thuật viên CIOs Camera sẽ liên hệ qua số <strong>{consultForm.phone}</strong> trong vòng 15 phút.
                </p>
                <button
                  type="button"
                  className="vf-btn-solid"
                  onClick={() => setConsultOpen(false)}
                >
                  <span>Hoàn tất</span>
                </button>
              </div>
            ) : (
              <form onSubmit={handleConsultSubmit} className="vf-modal-form">
                <div className="vf-form-row-2">
                  <div>
                    <label>HỌ VÀ TÊN *</label>
                    <input
                      type="text"
                      required
                      placeholder="Nguyễn Văn A"
                      value={consultForm.name}
                      onChange={(e) =>
                        setConsultForm({ ...consultForm, name: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label>SỐ ĐIỆN THOẠI *</label>
                    <input
                      type="tel"
                      required
                      placeholder="09xx xxx xxx"
                      value={consultForm.phone}
                      onChange={(e) =>
                        setConsultForm({ ...consultForm, phone: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label>KHU VỰC / ĐỊA CHỈ LẮP ĐẶT</label>
                  <input
                    type="text"
                    placeholder="Số nhà, Phường/Xã, Quận/Huyện..."
                    value={consultForm.address}
                    onChange={(e) =>
                      setConsultForm({ ...consultForm, address: e.target.value })
                    }
                  />
                </div>

                <div>
                  <label>GHI CHÚ NHU CẦU</label>
                  <textarea
                    rows={3}
                    placeholder="Ví dụ: Khảo sát lắp 4 mắt cho nhà phố, cần xem trên 3 điện thoại..."
                    value={consultForm.note}
                    onChange={(e) =>
                      setConsultForm({ ...consultForm, note: e.target.value })
                    }
                  />
                </div>

                <div className="vf-modal-actions">
                  <a href="tel:0971024173" className="vf-btn-outline">
                    <PhoneCall size={14} />
                    <span>0971.024.173</span>
                  </a>
                  <button
                    type="submit"
                    className="vf-btn-solid"
                    disabled={consultSending}
                  >
                    <span>{consultSending ? "Đang gửi..." : "Xác nhận đặt lịch"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX ZOOM ẢNH */}
      {isZoomModalOpen && (
        <div
          className="vf-modal-backdrop"
          onClick={() => setIsZoomModalOpen(false)}
        >
          <button
            type="button"
            className="vf-zoom-close"
            onClick={() => setIsZoomModalOpen(false)}
          >
            <X size={22} />
          </button>
          <div
            className="vf-zoom-stage"
            onClick={(e) => e.stopPropagation()}
          >
            <img src={displayMainImg} alt={product.name} />
          </div>
        </div>
      )}
    </div>
  );
}
