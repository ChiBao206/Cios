import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ReviewItem } from '../types';
import { fetchReviews, formatCurrency, getProductKey, resolveImageUrl, submitReview } from '../services/api';
import { useApp } from '../context/AppContext';
import OfflineNotice from '../components/OfflineNotice';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductDetail'>;
const SCREEN_WIDTH = Dimensions.get('window').width;

export default function ProductDetailScreen({ route, navigation }: Props) {
  const { product } = route.params;
  const { addToCart, isFavorite, toggleFavorite, user, isOffline } = useApp();

  const [qty, setQty] = useState(1);
  const [activeSlide, setActiveSlide] = useState(0);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const gallery = useMemo(() => {
    const rawList =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : [product.image || product.img || product.image_url || ''];
    return rawList.filter(Boolean).map((img) => resolveImageUrl(img));
  }, [product]);

  const productKey = getProductKey(product);
  const stockCount = Number(product.quantity ?? product.stock ?? 0);
  const outOfStock = stockCount <= 0;
  const priceNum = Number(product.price || 0);
  const oldPriceNum = Number(product.old_price || 0);

  const loadReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const list = await fetchReviews(String(product._id || product.id || productKey));
      setReviews(list);
    } finally {
      setLoadingReviews(false);
    }
  }, [product._id, product.id, productKey]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleBuyNow = () => {
    addToCart(product, qty);
    navigation.navigate('MainTabs', { screen: 'CartTab' });
  };

  const handleSubmitReview = async () => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để gửi đánh giá.');
      return;
    }
    if (!user) {
      Alert.alert('Cần đăng nhập', 'Vui lòng đăng nhập để gửi đánh giá sản phẩm.', [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đăng nhập', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (!comment.trim()) {
      Alert.alert('Thiếu nội dung', 'Vui lòng nhập nhận xét của bạn.');
      return;
    }

    setSubmittingReview(true);
    try {
      const created = await submitReview({
        product_id: String(product._id || product.id || productKey),
        username: user.username,
        rating,
        comment: comment.trim(),
      });
      setReviews((prev) => [created, ...prev]);
      setComment('');
      Alert.alert('Cảm ơn bạn', 'Đánh giá đã được gửi thành công.');
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Không thể gửi đánh giá.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color="#0c4a6e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Chi tiết sản phẩm
        </Text>
        <TouchableOpacity onPress={() => toggleFavorite(product)} style={styles.iconBtn}>
          <Ionicons
            name={isFavorite(product) ? 'heart' : 'heart-outline'}
            size={22}
            color={isFavorite(product) ? '#ef4444' : '#0c4a6e'}
          />
        </TouchableOpacity>
      </View>

      <OfflineNotice />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Image Gallery */}
        <View style={styles.galleryWrapper}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
              setActiveSlide(index);
            }}
          >
            {gallery.map((uri, idx) => (
              <View key={`${uri}-${idx}`} style={[styles.slide, { width: SCREEN_WIDTH }]}>
                <Image source={{ uri }} style={styles.slideImage} resizeMode="contain" />
              </View>
            ))}
          </ScrollView>
          {gallery.length > 1 && (
            <View style={styles.dotsRow}>
              {gallery.map((_, idx) => (
                <View key={idx} style={[styles.dot, activeSlide === idx && styles.dotActive]} />
              ))}
            </View>
          )}
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <Text style={styles.catBadge}>{product.category || 'Thiết bị an ninh'}</Text>
          <Text style={styles.title}>{product.name}</Text>

          <View style={styles.priceBox}>
            <Text style={styles.price}>{formatCurrency(priceNum)}</Text>
            {oldPriceNum > priceNum && <Text style={styles.oldPrice}>{formatCurrency(oldPriceNum)}</Text>}
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaText}>Đã bán: {product.sold || 0}</Text>
            <Text style={[styles.metaText, { color: outOfStock ? '#ef4444' : '#059669', fontWeight: '700' }]}>
              {outOfStock ? 'Hết hàng' : `Còn ${stockCount} sản phẩm`}
            </Text>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionHeading}>Mô tả sản phẩm</Text>
          <Text style={styles.description}>
            {product.description || 'Sản phẩm chính hãng CIOs Camera, hỗ trợ tư vấn lắp đặt và bảo hành tận nơi.'}
          </Text>

          {/* Quantity selector */}
          {!outOfStock && (
            <View style={styles.qtyRow}>
              <Text style={styles.qtyLabel}>Số lượng</Text>
              <View style={styles.qtyControls}>
                <TouchableOpacity onPress={() => setQty((q) => Math.max(1, q - 1))} style={styles.qtyBtn}>
                  <Ionicons name="remove" size={18} color="#0c4a6e" />
                </TouchableOpacity>
                <Text style={styles.qtyValue}>{qty}</Text>
                <TouchableOpacity
                  onPress={() => setQty((q) => Math.min(stockCount || 99, q + 1))}
                  style={styles.qtyBtn}
                >
                  <Ionicons name="add" size={18} color="#0c4a6e" />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Reviews Section */}
        <View style={styles.infoCard}>
          <Text style={styles.sectionHeading}>Đánh giá khách hàng ({reviews.length})</Text>

          {/* Review Form */}
          <View style={styles.reviewForm}>
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setRating(star)}>
                  <Ionicons name={star <= rating ? 'star' : 'star-outline'} size={24} color="#f59e0b" />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              value={comment}
              onChangeText={setComment}
              placeholder="Viết cảm nhận của bạn về sản phẩm..."
              placeholderTextColor="#94a3b8"
              multiline
              style={styles.reviewInput}
            />
            <TouchableOpacity
              onPress={handleSubmitReview}
              disabled={submittingReview}
              style={styles.reviewBtn}
            >
              <Text style={styles.reviewBtnText}>
                {submittingReview ? 'Đang gửi...' : 'Gửi đánh giá'}
              </Text>
            </TouchableOpacity>
          </View>

          {loadingReviews ? (
            <ActivityIndicator color="#0284c7" style={{ marginVertical: 14 }} />
          ) : reviews.length === 0 ? (
            <Text style={styles.emptyReview}>Chưa có đánh giá nào cho sản phẩm này.</Text>
          ) : (
            reviews.map((rev, idx) => (
              <View key={rev._id || idx} style={styles.reviewItem}>
                <View style={styles.reviewTop}>
                  <Text style={styles.reviewAuthor}>{rev.username || rev.customer_name || 'Khách hàng'}</Text>
                  <View style={styles.reviewStars}>
                    <Ionicons name="star" size={14} color="#f59e0b" />
                    <Text style={styles.reviewScore}>{rev.rating}/5</Text>
                  </View>
                </View>
                <Text style={styles.reviewBody}>{rev.comment}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          disabled={outOfStock}
          onPress={() => {
            addToCart(product, qty);
            Alert.alert('Thành công', `Đã thêm ${qty} sản phẩm vào giỏ hàng.`);
          }}
          style={[styles.secondaryAction, outOfStock && styles.disabledBtn]}
        >
          <Ionicons name="cart-outline" size={18} color="#0284c7" />
          <Text style={styles.secondaryActionText}>Thêm giỏ hàng</Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={outOfStock}
          onPress={handleBuyNow}
          style={[styles.primaryAction, outOfStock && styles.disabledBtn]}
        >
          <Text style={styles.primaryActionText}>{outOfStock ? 'Hết hàng' : 'Mua ngay'}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  iconBtn: { padding: 6 },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '800', color: '#0c4a6e' },
  scrollContent: { paddingBottom: 24 },
  galleryWrapper: { backgroundColor: '#ffffff', paddingBottom: 12 },
  slide: { height: 260, alignItems: 'center', justifyContent: 'center', padding: 16 },
  slideImage: { width: '100%', height: '100%' },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#cbd5e1' },
  dotActive: { width: 18, backgroundColor: '#0284c7' },
  infoCard: {
    backgroundColor: '#ffffff',
    margin: 14,
    marginBottom: 0,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  catBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  title: { fontSize: 19, fontWeight: '800', color: '#0f172a', lineHeight: 26 },
  priceBox: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 10 },
  price: { fontSize: 22, fontWeight: '900', color: '#e11d48' },
  oldPrice: { fontSize: 14, color: '#94a3b8', textDecorationLine: 'line-through' },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 },
  metaText: { fontSize: 13, color: '#475569' },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 14 },
  sectionHeading: { fontSize: 15, fontWeight: '800', color: '#0c4a6e', marginBottom: 8 },
  description: { fontSize: 14, color: '#334155', lineHeight: 22 },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  qtyLabel: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  qtyControls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyValue: { fontSize: 16, fontWeight: '800', color: '#0f172a', minWidth: 24, textAlign: 'center' },
  reviewForm: { marginBottom: 14, gap: 10 },
  starsRow: { flexDirection: 'row', gap: 8 },
  reviewInput: {
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    padding: 10,
    minHeight: 70,
    fontSize: 14,
    color: '#0f172a',
    textAlignVertical: 'top',
  },
  reviewBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  reviewBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  emptyReview: { color: '#64748b', fontSize: 13, fontStyle: 'italic' },
  reviewItem: {
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    paddingTop: 10,
    marginTop: 10,
  },
  reviewTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  reviewAuthor: { fontWeight: '700', fontSize: 13.5, color: '#0f172a' },
  reviewStars: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  reviewScore: { fontSize: 12.5, fontWeight: '700', color: '#b45309' },
  reviewBody: { fontSize: 13.5, color: '#334155', lineHeight: 20 },
  bottomBar: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e0f2fe',
  },
  secondaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 13,
  },
  secondaryActionText: { color: '#0284c7', fontWeight: '800', fontSize: 14 },
  primaryAction: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 13,
  },
  primaryActionText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  disabledBtn: { opacity: 0.45 },
});
