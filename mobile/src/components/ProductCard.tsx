import React, { memo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import type { Product } from '../types';
import { formatCurrency, getProductImage } from '../services/api';

interface ProductCardProps {
  product: Product;
  isFav: boolean;
  onPress: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleFavorite: (product: Product) => void;
}

function ProductCard({
  product,
  isFav,
  onPress,
  onAddToCart,
  onToggleFavorite,
}: ProductCardProps) {
  const priceNum = Number(product.price || 0);
  const oldPriceNum = Number(product.old_price || 0);
  const discountPct =
    oldPriceNum > priceNum && priceNum > 0
      ? Math.round(((oldPriceNum - priceNum) / oldPriceNum) * 100)
      : 0;
  const stockCount = Number(product.quantity ?? product.stock ?? 0);
  const soldCount = Number(product.sold || 0);
  const outOfStock = stockCount <= 0;

  return (
    <TouchableOpacity activeOpacity={0.92} onPress={() => onPress(product)} style={styles.card}>
      <View style={styles.imageBox}>
        <Image
          source={{ uri: getProductImage(product) }}
          style={styles.image}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={120}
        />

        {/* Top-left Mall / Discount ribbon (Shopee Mall + TikTok Shop style) */}
        <View style={styles.topLeftStack}>
          <View style={styles.mallBadge}>
            <Text style={styles.mallBadgeText}>Mall</Text>
          </View>
          {discountPct > 0 && (
            <View style={styles.discountBadge}>
              <Text style={styles.discountText}>-{discountPct}%</Text>
            </View>
          )}
        </View>

        {/* Bottom-left Freeship pill */}
        <View style={styles.freeshipTag}>
          <Ionicons name="shield-checkmark" size={10} color="#ffffff" />
          <Text style={styles.freeshipText}>Chính hãng</Text>
        </View>

        <TouchableOpacity
          onPress={() => onToggleFavorite(product)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.favBtn}
        >
          <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={16} color={isFav ? '#ef4444' : '#64748b'} />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <View>
          <Text style={styles.title} numberOfLines={2}>
            {product.name}
          </Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatCurrency(priceNum)}</Text>
            {oldPriceNum > priceNum && <Text style={styles.oldPrice}>{formatCurrency(oldPriceNum)}</Text>}
          </View>
        </View>

        <View>
          <View style={styles.metaRow}>
            <View style={styles.ratingPill}>
              <Ionicons name="star" size={10.5} color="#f59e0b" />
              <Text style={styles.ratingText}>4.9</Text>
              <Text style={styles.dotSep}>•</Text>
              <Text style={styles.soldText}>Đã bán {soldCount}</Text>
            </View>
            <Text style={[styles.stockText, outOfStock && styles.outOfStockText]}>
              {outOfStock ? 'Hết' : `Còn ${stockCount}`}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => onAddToCart(product)}
            disabled={outOfStock}
            activeOpacity={0.85}
            style={[styles.cartBtn, outOfStock && styles.cartBtnDisabled]}
          >
            <Ionicons name="cart-outline" size={15} color="#ffffff" />
            <Text style={styles.cartBtnText}>{outOfStock ? 'Tạm hết' : 'Thêm giỏ hàng'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

export default memo(ProductCard);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
    overflow: 'hidden',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 2,
    marginBottom: 10,
  },
  imageBox: {
    height: 144,
    backgroundColor: '#f8fafc',
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topLeftStack: {
    position: 'absolute',
    top: 7,
    left: 7,
    flexDirection: 'row',
    gap: 4,
    alignItems: 'center',
  },
  mallBadge: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  mallBadgeText: {
    color: '#ffffff',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  discountBadge: {
    backgroundColor: '#fef08a',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  discountText: {
    color: '#dc2626',
    fontSize: 9.5,
    fontWeight: '900',
  },
  freeshipTag: {
    position: 'absolute',
    bottom: 6,
    left: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(12, 74, 110, 0.85)',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 4,
  },
  freeshipText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
  favBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  body: {
    padding: 10,
    flex: 1,
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontSize: 12.8,
    fontWeight: '700',
    color: '#1e293b',
    minHeight: 35,
    lineHeight: 17.5,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 5,
  },
  price: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#e11d48',
  },
  oldPrice: {
    fontSize: 10.5,
    color: '#94a3b8',
    textDecorationLine: 'line-through',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#334155',
  },
  dotSep: {
    fontSize: 10,
    color: '#cbd5e1',
  },
  soldText: {
    fontSize: 10.5,
    color: '#64748b',
  },
  stockText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#059669',
  },
  outOfStockText: {
    color: '#ef4444',
  },
  cartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#0284c7',
    borderRadius: 9,
    paddingVertical: 8,
  },
  cartBtnDisabled: {
    backgroundColor: '#94a3b8',
  },
  cartBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
});
