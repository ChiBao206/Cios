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
  const outOfStock = stockCount <= 0;

  return (
    <TouchableOpacity activeOpacity={0.9} onPress={() => onPress(product)} style={styles.card}>
      <View style={styles.imageBox}>
        <Image
          source={{ uri: getProductImage(product) }}
          style={styles.image}
          contentFit="contain"
          cachePolicy="memory-disk"
          transition={120}
        />
        {discountPct > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>-{discountPct}%</Text>
          </View>
        )}
        <TouchableOpacity
          onPress={() => onToggleFavorite(product)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          style={styles.favBtn}
        >
          <Ionicons name={isFav ? 'heart' : 'heart-outline'} size={17} color={isFav ? '#ef4444' : '#64748b'} />
        </TouchableOpacity>
      </View>

      <View style={styles.body}>
        <Text style={styles.category}>{product.category || 'Thiết bị an ninh'}</Text>
        <Text style={styles.title} numberOfLines={2}>
          {product.name}
        </Text>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatCurrency(priceNum)}</Text>
          {oldPriceNum > priceNum && <Text style={styles.oldPrice}>{formatCurrency(oldPriceNum)}</Text>}
        </View>

        <View style={styles.metaRow}>
          <Text style={styles.soldText}>Đã bán {product.sold || 0}</Text>
          <Text style={[styles.stockText, outOfStock && styles.outOfStockText]}>
            {outOfStock ? 'Hết hàng' : `Còn ${stockCount}`}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => onAddToCart(product)}
          disabled={outOfStock}
          style={[styles.cartBtn, outOfStock && styles.cartBtnDisabled]}
        >
          <Ionicons name="cart-outline" size={16} color="#ffffff" />
          <Text style={styles.cartBtnText}>{outOfStock ? 'Tạm hết' : 'Thêm vào giỏ'}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

export default memo(ProductCard);

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    overflow: 'hidden',
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 12,
  },
  imageBox: {
    height: 138,
    backgroundColor: '#f8fafc',
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#ef4444',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  discountText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  favBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  body: {
    padding: 10,
    flex: 1,
    justifyContent: 'space-between',
  },
  category: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0284c7',
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    minHeight: 36,
    lineHeight: 18,
  },
  priceRow: {
    marginTop: 6,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: '#e11d48',
  },
  oldPrice: {
    fontSize: 11,
    color: '#94a3b8',
    textDecorationLine: 'line-through',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 8,
  },
  soldText: {
    fontSize: 11,
    color: '#64748b',
  },
  stockText: {
    fontSize: 11,
    fontWeight: '600',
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
    borderRadius: 10,
    paddingVertical: 8,
  },
  cartBtnDisabled: {
    backgroundColor: '#94a3b8',
  },
  cartBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
