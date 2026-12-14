"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Check,
  Eye,
  Heart,
  Plus,
  ShoppingCart,
  Star,
  Zap,
} from "lucide-react";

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

const KNOWN_BRANDS = [
  "Hikvision",
  "Imou",
  "Ezviz",
  "Dahua",
  "KBVision",
  "Kbone",
  "TP-Link",
  "Vantech",
  "Logitech",
  "Cisco",
  "Tenda",
  "Totolink",
  "Eufy",
  "Yoosee",
  "Xiaomi",
  "Ruijie",
  "DrayTek",
];

function extractBrandLabel(name: string): string {
  const lower = (name || "").toLowerCase();
  const found = KNOWN_BRANDS.find((b) => lower.includes(b.toLowerCase()));
  return found ? found.toUpperCase() : "CIOs MALL";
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
  const [justAdded, setJustAdded] = useState(false);

  const productId = product.id || product._id;
  const priceNum = Number(product.price || 0);
  const finalPrice =
    isSaleDay && saleDiscount > 0
      ? Math.round(priceNum * (1 - saleDiscount / 100))
      : priceNum;
  const quantityNum = Number(product.quantity || 0);
  const soldNum = Number(product.sold || 0);
  const brandLabel = extractBrandLabel(product.name || "");

  const handleAction = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (quantityNum <= 0) return;
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 900);
    onActionClick(product);
  };

  return (
    <article
      className={`pro-product-card ${variant === "hot" ? "is-hot" : ""}`}
      style={{ animationDelay: `${Math.min(index, 7) * 45}ms` }}
    >
      {/* Khu vực hình ảnh nền trắng tinh khiết - hòa liền mạch với mọi ảnh sản phẩm */}
      <div className="pro-card-media">
        <div className="pro-card-top-meta">
          {variant === "hot" ? (
            <span className="pro-badge-bestseller">
              <Award size={12} strokeWidth={2.4} /> Bán chạy
            </span>
          ) : isSaleDay && saleDiscount > 0 ? (
            <span className="pro-badge-discount">-{saleDiscount}%</span>
          ) : (
            <span className="pro-badge-brand">{brandLabel}</span>
          )}

          <button
            type="button"
            className={`pro-fav-btn ${isFavorite ? "active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(product);
            }}
            title={isFavorite ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
            aria-label={isFavorite ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
          >
            <Heart
              size={15}
              strokeWidth={2.2}
              fill={isFavorite ? "currentColor" : "none"}
            />
          </button>
        </div>

        <Link
          href={`/product/${productId}`}
          onClick={onProductClick}
          className="pro-card-img-link"
        >
          <img src={product.image} alt={product.name} loading="lazy" />
        </Link>

        {/* Thanh Quick-Action trượt lên cực mượt khi di chuột */}
        <div className="pro-quick-dock">
          <Link
            href={`/product/${productId}`}
            onClick={onProductClick}
            className="pro-quick-view"
          >
            <Eye size={13} strokeWidth={2.2} />
            <span>Chi tiết</span>
          </Link>
          {quantityNum > 0 && (
            <button
              type="button"
              className="pro-quick-add"
              onClick={handleAction}
            >
              {justAdded ? (
                <Check size={13} strokeWidth={2.6} />
              ) : (
                <Plus size={13} strokeWidth={2.6} />
              )}
              <span>{justAdded ? "Đã thêm" : "Thêm nhanh"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Đường kẻ phân tách siêu mảnh */}
      <div className="pro-card-divider" />

      {/* Nội dung thông tin chuẩn Typography Hierarchy */}
      <div className="pro-card-body">
        <div className="pro-card-kicker">
          <span>{brandLabel}</span>
          <span className="pro-kicker-dot"></span>
          <span className={quantityNum > 0 ? "is-in-stock" : "is-out-stock"}>
            {quantityNum > 0 ? `Sẵn ${quantityNum}` : "Hết hàng"}
          </span>
        </div>

        <Link href={`/product/${productId}`} onClick={onProductClick}>
          <h3 className="pro-card-title">{product.name}</h3>
        </Link>

        <div className="pro-card-rating-row">
          <span className="pro-rating-star">
            <Star size={12} fill="#f59e0b" color="#f59e0b" /> 4.9
          </span>
          <span className="pro-rating-sep">•</span>
          <span className="pro-sold-text">
            {soldNum > 0 ? `Đã bán ${soldNum}` : "Chính hãng 24T"}
          </span>
        </div>

        {/* Cụm giá + nút hành động gọn gàng chuyên nghiệp */}
        <div className="pro-card-footer">
          <div className="pro-price-stack">
            <span className="pro-price-now">
              {finalPrice.toLocaleString("vi-VN")}
              <small>₫</small>
            </span>
            {isSaleDay && saleDiscount > 0 && (
              <span className="pro-price-old">
                {priceNum.toLocaleString("vi-VN")}₫
              </span>
            )}
          </div>

          {quantityNum > 0 ? (
            <button
              type="button"
              className={`pro-action-btn ${variant === "hot" ? "is-primary" : "is-subtle"} ${justAdded ? "is-done" : ""}`}
              onClick={handleAction}
              title={variant === "hot" ? "Mua ngay" : "Thêm vào giỏ hàng"}
            >
              {justAdded ? (
                <Check size={14} strokeWidth={2.6} />
              ) : variant === "hot" ? (
                <Zap size={14} strokeWidth={2.4} />
              ) : (
                <ShoppingCart size={14} strokeWidth={2.3} />
              )}
              <span>{justAdded ? "Xong" : variant === "hot" ? "Mua" : "Giỏ"}</span>
            </button>
          ) : (
            <span className="pro-soldout-chip">Hết hàng</span>
          )}
        </div>
      </div>
    </article>
  );
}
