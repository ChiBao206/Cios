import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import {
  createOrder,
  fetchSettings,
  formatCurrency,
  getProductImage,
  getProductKey,
  validateVoucher,
} from '../services/api';
import OfflineNotice from '../components/OfflineNotice';
import type { RootStackParamList } from '../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export default function CartScreen() {
  const navigation = useNavigation<NavProp>();
  const { user, cart, cartSubtotal, updateCartQty, removeFromCart, clearCart, isOffline } = useApp();

  const [name, setName] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'Chuyển khoản'>('COD');
  const [voucherCode, setVoucherCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [shippingFee, setShippingFee] = useState(30000);
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.full_name || user.username || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    fetchSettings()
      .then((s) => {
        if (typeof s.feeHCM === 'number') setShippingFee(s.feeHCM);
      })
      .catch(() => {});
  }, []);

  const totalMoney = Math.max(0, cartSubtotal - discountAmount + (cart.length > 0 ? shippingFee : 0));

  const handleApplyVoucher = async () => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để kiểm tra mã giảm giá.');
      return;
    }
    if (!voucherCode.trim()) return;
    setApplyingVoucher(true);
    try {
      const voucher = await validateVoucher(voucherCode);
      const computedDiscount = voucher.discountAmount
        ? Number(voucher.discountAmount)
        : Math.round((cartSubtotal * Number(voucher.discountPercent || 5)) / 100);
      setDiscountAmount(computedDiscount);
      Alert.alert('Áp dụng thành công', `Bạn được giảm ${formatCurrency(computedDiscount)}.`);
    } catch (err) {
      setDiscountAmount(0);
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Mã giảm giá không hợp lệ.');
    } finally {
      setApplyingVoucher(false);
    }
  };

  const handleCheckout = async () => {
    if (isOffline) {
      Alert.alert('Đang ngoại tuyến', 'Vui lòng kết nối Internet để hoàn tất đặt hàng.');
      return;
    }
    if (!user) {
      Alert.alert('Cần đăng nhập', 'Vui lòng đăng nhập tài khoản trước khi đặt hàng.', [
        { text: 'Hủy', style: 'cancel' },
        { text: 'Đăng nhập', onPress: () => navigation.navigate('Login') },
      ]);
      return;
    }
    if (!name.trim() || !phone.trim() || !address.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ Họ tên, Số điện thoại và Địa chỉ nhận hàng.');
      return;
    }

    setSubmitting(true);
    try {
      await createOrder({
        user_id: String(user._id || user.id || ''),
        email: user.email,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        shipping_address: address.trim(),
        payment_method: paymentMethod,
        subtotal: cartSubtotal,
        discount: discountAmount,
        shipping_fee: shippingFee,
        total_money: totalMoney,
        status: 'Chờ xử lý',
        items: cart.map((item) => ({
          _id: item._id,
          id: item.id,
          name: item.name,
          price: Number(item.price || 0),
          cartQty: item.cartQty,
          image: getProductImage(item),
        })),
      });
      clearCart();
      setDiscountAmount(0);
      setVoucherCode('');
      Alert.alert('Đặt hàng thành công', 'Đơn hàng của bạn đã được ghi nhận!', [
        { text: 'Xem đơn hàng', onPress: () => navigation.navigate('MainTabs', { screen: 'ProfileTab' }) },
      ]);
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Đặt hàng thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Giỏ hàng ({cart.length})</Text>
      </View>

      <OfflineNotice />

      {cart.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="cart-outline" size={64} color="#94a3b8" />
          <Text style={styles.emptyTitle}>Giỏ hàng đang trống</Text>
          <Text style={styles.emptySub}>Hãy chọn cho mình camera hoặc thiết bị an ninh phù hợp nhé.</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs', { screen: 'HomeTab' })}
            style={styles.shopBtn}
          >
            <Text style={styles.shopBtnText}>Khám phá sản phẩm</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {cart.map((item) => {
              const key = getProductKey(item);
              return (
                <View key={key} style={styles.cartItem}>
                  <Image source={{ uri: getProductImage(item) }} style={styles.itemImage} resizeMode="contain" />
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.name}
                    </Text>
                    <Text style={styles.itemPrice}>{formatCurrency(item.price)}</Text>
                    <View style={styles.qtyRow}>
                      <TouchableOpacity onPress={() => updateCartQty(key, -1)} style={styles.qtyBtn}>
                        <Ionicons name="remove" size={16} color="#0c4a6e" />
                      </TouchableOpacity>
                      <Text style={styles.qtyText}>{item.cartQty}</Text>
                      <TouchableOpacity onPress={() => updateCartQty(key, 1)} style={styles.qtyBtn}>
                        <Ionicons name="add" size={16} color="#0c4a6e" />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <TouchableOpacity onPress={() => removeFromCart(key)} style={styles.deleteBtn}>
                    <Ionicons name="trash-outline" size={20} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              );
            })}

            {/* Voucher */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Mã giảm giá</Text>
              <View style={styles.voucherRow}>
                <TextInput
                  value={voucherCode}
                  onChangeText={setVoucherCode}
                  placeholder="Nhập mã voucher..."
                  placeholderTextColor="#94a3b8"
                  autoCapitalize="characters"
                  style={styles.voucherInput}
                />
                <TouchableOpacity
                  onPress={handleApplyVoucher}
                  disabled={applyingVoucher}
                  style={styles.voucherBtn}
                >
                  <Text style={styles.voucherBtnText}>{applyingVoucher ? '...' : 'Áp dụng'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Shipping Info */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Thông tin giao hàng</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Họ và tên người nhận"
                placeholderTextColor="#94a3b8"
                style={styles.input}
              />
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="Số điện thoại"
                placeholderTextColor="#94a3b8"
                keyboardType="phone-pad"
                style={styles.input}
              />
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder="Địa chỉ nhận hàng (Số nhà, đường, quận/huyện, tỉnh)"
                placeholderTextColor="#94a3b8"
                multiline
                style={[styles.input, { minHeight: 68, textAlignVertical: 'top' }]}
              />

              <Text style={styles.subLabel}>Phương thức thanh toán</Text>
              <View style={styles.payRow}>
                {(['COD', 'Chuyển khoản'] as const).map((method) => (
                  <TouchableOpacity
                    key={method}
                    onPress={() => setPaymentMethod(method)}
                    style={[styles.payChip, paymentMethod === method && styles.payChipActive]}
                  >
                    <Text style={[styles.payChipText, paymentMethod === method && styles.payChipTextActive]}>
                      {method === 'COD' ? 'Thanh toán khi nhận (COD)' : 'Chuyển khoản'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Summary */}
            <View style={styles.card}>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Tạm tính</Text>
                <Text style={styles.sumVal}>{formatCurrency(cartSubtotal)}</Text>
              </View>
              {discountAmount > 0 && (
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>Giảm giá</Text>
                  <Text style={[styles.sumVal, { color: '#059669' }]}>-{formatCurrency(discountAmount)}</Text>
                </View>
              )}
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>Phí vận chuyển</Text>
                <Text style={styles.sumVal}>{formatCurrency(shippingFee)}</Text>
              </View>
              <View style={[styles.sumRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Tổng thanh toán</Text>
                <Text style={styles.totalVal}>{formatCurrency(totalMoney)}</Text>
              </View>

              <TouchableOpacity
                onPress={handleCheckout}
                disabled={submitting}
                style={[styles.checkoutBtn, submitting && { opacity: 0.7 }]}
              >
                {submitting ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.checkoutText}>ĐẶT HÀNG NGAY</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  header: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0c4a6e' },
  emptyBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#0c4a6e' },
  emptySub: { fontSize: 14, color: '#64748b', textAlign: 'center', lineHeight: 20 },
  shopBtn: {
    marginTop: 8,
    backgroundColor: '#0284c7',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
  },
  shopBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 28 },
  cartItem: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    alignItems: 'center',
    gap: 12,
  },
  itemImage: { width: 70, height: 70, borderRadius: 10, backgroundColor: '#f8fafc' },
  itemInfo: { flex: 1, gap: 4 },
  itemName: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  itemPrice: { fontSize: 14, fontWeight: '800', color: '#e11d48' },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: { fontWeight: '800', fontSize: 14, color: '#0f172a', minWidth: 18, textAlign: 'center' },
  deleteBtn: { padding: 6 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0c4a6e' },
  voucherRow: { flexDirection: 'row', gap: 8 },
  voucherInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    color: '#0f172a',
  },
  voucherBtn: {
    backgroundColor: '#0c4a6e',
    borderRadius: 10,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  voucherBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  input: {
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  subLabel: { fontSize: 13, fontWeight: '700', color: '#334155', marginTop: 4 },
  payRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  payChip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#ffffff',
  },
  payChipActive: { borderColor: '#0284c7', backgroundColor: '#e0f2fe' },
  payChipText: { fontSize: 12.5, fontWeight: '600', color: '#475569' },
  payChipTextActive: { color: '#0369a1', fontWeight: '700' },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between' },
  sumLabel: { fontSize: 14, color: '#475569' },
  sumVal: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  totalRow: { borderTopWidth: 1, borderTopColor: '#e2e8f0', paddingTop: 10, marginTop: 4 },
  totalLabel: { fontSize: 15, fontWeight: '800', color: '#0c4a6e' },
  totalVal: { fontSize: 18, fontWeight: '900', color: '#e11d48' },
  checkoutBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  checkoutText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
});
