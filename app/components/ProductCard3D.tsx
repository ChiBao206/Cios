"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";

interface ProductCard3DProps {
  product: any;
  variant: "hot" | "catalog";
  index: number;
  isFavorite: boolean;
  isSaleDay: boolean;
  saleDiscount: number;
  onToggleFavorite: (product: any) => void;
  onProductClick: () => void;
  onActionClick: (product: any) => void;
}

export default function ProductCard3D({
  product,
  variant,
  index,
  isFavorite,
  isSaleDay,
  saleDiscount,
  onToggleFavorite,
  onProductClick,
  onActionClick,
}: ProductCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({
    active: false,
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    if (typeof window !== "undefined" && window.innerWidth <= 900) return;

    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const ry = (x - 0.5) * 18; // -9deg .. +9deg
    const rx = (0.5 - y) * 16; // -8deg .. +8deg

    setTilt({
      active: true,
      rx,
      ry,
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const productId = product.id || product._id;
  const priceNum = Number(product.price || 0);
  const quantityNum = Number(product.quantity || 0);
  const soldNum = Number(product.sold || 0);

  return (
    <div
      ref={cardRef}
      className={`product-card-modern product-card-3d-tilt ${tilt.active ? "is-tilting" : ""}`}
      style={{
        animationDelay: `${Math.min(index, 7) * 65}ms`,
        transform: tilt.active
          ? `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-10px) scale(1.028)`
          : undefined,
      }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Lớp phản chiếu ánh sáng 3D di chuyển theo con trỏ chuột */}
      <div
        className="card-3d-glare"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(186, 230, 253, 0.55) 0%, rgba(56, 189, 248, 0.14) 38%, transparent 68%)`,
        }}
        aria-hidden="true"
      />

      {/* Viền phát sáng đỉnh thẻ */}
      <div className="card-3d-top-glow" aria-hidden="true" />

      {/* Badge góc trái */}
      {variant === "hot" ? (
        <div className="card-badge-tag card-badge-3d-hot">
          <i className="fas fa-fire-alt"></i> TOP BÁN CHẠY
        </div>
      ) : (
        isSaleDay &&
        saleDiscount > 0 && (
          <div className="card-badge-discount card-badge-3d-sale">-{saleDiscount}%</div>
        )
      )}

      {/* Nút yêu thích */}
      <button
        type="button"
        className={`card-fav-btn card-fav-3d ${isFavorite ? "active" : ""}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggleFavorite(product);
        }}
        title={isFavorite ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
        aria-label={isFavorite ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
      >
        <i className="fas fa-heart"></i>
      </button>

      {/* Khu vực hình ảnh nổi 3D */}
      <div className="card-img-wrapper card-img-3d-stage">
        <div className="card-img-3d-halo" aria-hidden="true" />
        <Link href={`/product/${productId}`} onClick={onProductClick}>
          <img src={product.image} alt={product.name} loading="lazy" />
        </Link>
      </div>

      {/* Thông tin sản phẩm */}
      <div className="card-info-content card-info-3d">
        <Link href={`/product/${productId}`} onClick={onProductClick}>
          <h3 className="card-product-title">{product.name}</h3>
        </Link>

        <div className="card-price-container">
          {isSaleDay && saleDiscount > 0 ? (
            <>
              <span className="current-price">
                {(priceNum * (1 - saleDiscount / 100)).toLocaleString("vi-VN")} đ
              </span>
              <span className="old-price">{priceNum.toLocaleString("vi-VN")} đ</span>
            </>
          ) : (
            <span className="current-price">{priceNum.toLocaleString("vi-VN")} đ</span>
          )}
        </div>

        <div className="card-meta-3d-row">
          <div className="card-stock-label">
            <i className={`fas ${variant === "hot" ? "fa-check-circle" : "fa-tag"}`}></i>
            <span>
              {variant === "hot"
                ? `Sẵn hàng: ${quantityNum} sản phẩm`
                : `Còn: ${quantityNum} cái`}
            </span>
          </div>
          {soldNum > 0 && (
            <span className="card-sold-pill">
              <i className="fas fa-star"></i> Đã bán {soldNum}
            </span>
          )}
        </div>

        {quantityNum > 0 ? (
          <button
            type="button"
            className="btn-card-action btn-card-3d-pro"
            onClick={() => onActionClick(product)}
          >
            <i className={`fas ${variant === "hot" ? "fa-bolt" : "fa-cart-plus"}`}></i>
            <span>{variant === "hot" ? "Mua Ngay" : "Thêm Vào Giỏ"}</span>
          </button>
        ) : (
          <button type="button" className="btn-card-action" disabled>
            Tạm hết hàng
          </button>
        )}
      </div>
    </div>
  );
}
