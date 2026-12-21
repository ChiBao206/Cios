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
import { resolveCutoutImage } from "../lib/cutoutImage";

interface ProductCard3DProps {
  product: any;
  variant: "hot" | "catalog";
  index: number;
  isFavorite: boolean;
  isSaleDay: boolean;
  saleDiscount: number;
  onToggleFavorite: (product: any) => void;
  onProductClick?: () => void;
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
  "Vietmap",
  "Panasonic",
  "Google",
];

function extractBrandLabel(name: string): string {
  const lower = (name || "").toLowerCase();
  const found = KNOWN_BRANDS.find((b) => lower.includes(b.toLowerCase()));
  return found ? found.toUpperCase() : "CIOs";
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
  const cutoutSrc = resolveCutoutImage(product.image);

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
      className={`vf-prod-card ${variant === "hot" ? "is-hot" : ""}`}
      style={{ animationDelay: `${Math.min(index, 7) * 45}ms` }}
    >
      {/* Sân khấu sản phẩm nền tối sâu không khung trắng (giống giây 00:14 & 00:36 trong video) */}
      <div className="vf-prod-stage">
        <span className="vf-prod-bg-brand" aria-hidden="true">
          {brandLabel}
        </span>

        <div className="vf-prod-top-bar">
          {variant === "hot" ? (
            <span className="vf-prod-tag is-hot">
              <Award size={11} /> Nổi bật
            </span>
          ) : isSaleDay && saleDiscount > 0 ? (
            <span className="vf-prod-tag is-sale">-{saleDiscount}%</span>
          ) : (
            <span className="vf-prod-tag">{brandLabel}</span>
          )}

          <button
            type="button"
            className={`vf-prod-fav ${isFavorite ? "is-active" : ""}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleFavorite(product);
            }}
            title={isFavorite ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
            aria-label={isFavorite ? "Bỏ yêu thích" : "Lưu vào yêu thích"}
          >
            <Heart
              size={14}
              strokeWidth={2.2}
              fill={isFavorite ? "currentColor" : "none"}
            />
          </button>
        </div>

        <Link
          href={`/product/${productId}`}
          onClick={onProductClick}
          className="vf-prod-img-link"
          data-transition-img={cutoutSrc}
          data-transition-label={product.name}
        >
          <div className="vf-prod-spotlight" aria-hidden="true" />
          <img src={cutoutSrc} alt={product.name} loading="lazy" />
        </Link>

        <div className="vf-prod-quick-bar">
          <Link
            href={`/product/${productId}`}
            onClick={onProductClick}
            className="vf-qbtn-ghost"
            data-transition-img={cutoutSrc}
            data-transition-label={product.name}
          >
            <Eye size={13} />
            <span>Chi tiết</span>
          </Link>
          {quantityNum > 0 && (
            <button
              type="button"
              className="vf-qbtn-solid"
              onClick={handleAction}
            >
              {justAdded ? <Check size={13} /> : <Plus size={13} />}
              <span>{justAdded ? "Đã thêm" : "Thêm giỏ"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Nội dung tối giản sắc nét bên dưới */}
      <div className="vf-prod-body">
        <Link href={`/product/${productId}`} onClick={onProductClick}>
          <h3 className="vf-prod-title">{product.name}</h3>
        </Link>

        <div className="vf-prod-meta">
          <span className="vf-prod-star">
            <Star size={11} fill="#38bdf8" color="#38bdf8" /> 4.9
          </span>
          <span>•</span>
          <span>{soldNum > 0 ? `Đã bán ${soldNum}` : "BH 24 tháng"}</span>
          <span>•</span>
          <span className={quantityNum > 0 ? "is-stock" : "is-out"}>
            {quantityNum > 0 ? `Còn ${quantityNum}` : "Hết hàng"}
          </span>
        </div>

        <div className="vf-prod-footer">
          <div className="vf-prod-price-col">
            <strong className="vf-prod-price">
              {finalPrice.toLocaleString("vi-VN")} <small>₫</small>
            </strong>
            {isSaleDay && saleDiscount > 0 && (
              <span className="vf-prod-old">
                {priceNum.toLocaleString("vi-VN")} ₫
              </span>
            )}
          </div>

          {quantityNum > 0 ? (
            <button
              type="button"
              className={`vf-prod-cta ${justAdded ? "is-done" : ""}`}
              onClick={handleAction}
            >
              {justAdded ? (
                <Check size={13} />
              ) : variant === "hot" ? (
                <Zap size={13} />
              ) : (
                <ShoppingCart size={13} />
              )}
              <span>{justAdded ? "Xong" : variant === "hot" ? "Mua ngay" : "Chọn mua"}</span>
            </button>
          ) : (
            <span className="vf-prod-soldout">Tạm hết</span>
          )}
        </div>
      </div>
    </article>
  );
}
