import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { LocationItem, StoreSettings, VoucherInfo } from '../types';
import { useApp } from '../context/AppContext';
import {
  createOrder,
  fetchDistricts,
  fetchProvinces,
  fetchSettings,
  fetchVouchers,
  fetchWards,
  formatCurrency,
  getProductImage,
  getProductKey,
  resolveImageUrl,
  validateVoucher,
} from '../services/api';
import { getLabels } from '../i18n/translations';
import OfflineNotice from '../components/OfflineNotice';
import type { RootStackParamList } from '../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const SOUTH_PROVINCE_CODES = [70, 72, 74, 75, 77, 80, 82, 83, 84, 86, 87, 89, 91, 92, 93, 94, 95, 96];

export default function CartScreen() {
  const navigation = useNavigation<NavProp>();
  const {
    user,
    cart,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    savedVoucherCodes,
    usedVoucherCodes,
    markVoucherUsed,
    refreshUnreadCount,
    isOffline,
    prefs,
  } = useApp();
  const labels = getLabels(prefs.language);
  const t = labels.cart;
  const qrImageUrl = resolveImageUrl('/uploads/qrck.jpg');

  const [name, setName] = useState(user?.username || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [addressDetail, setAddressDetail] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'Chuyển khoản QR'>('COD');

  // Province / District / Ward pickers
  const [provinces, setProvinces] = useState<LocationItem[]>([]);
  const [districts, setDistricts] = useState<LocationItem[]>([]);
  const [wards, setWards] = useState<LocationItem[]>([]);
  const [selectedProv, setSelectedProv] = useState<LocationItem | null>(null);
  const [selectedDist, setSelectedDist] = useState<LocationItem | null>(null);
  const [selectedWard, setSelectedWard] = useState<LocationItem | null>(null);
  const [pickerType, setPickerType] = useState<'prov' | 'dist' | 'ward' | null>(null);

  // Vouchers & Sale Day
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<VoucherInfo | null>(null);
  const [savedVouchersList, setSavedVouchersList] = useState<VoucherInfo[]>([]);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>({
    saleDays: '1, 11, 15',
    saleDiscount: 5,
    feeHCM: 30000,
    feeSouth: 50000,
    feeOther: 80000,
  });
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showQrZoom, setShowQrZoom] = useState(false);
  const [qrOrderModal, setQrOrderModal] = useState<{
    orderCode: string;
    amount: number;
    memo: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.full_name || user.username || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    fetchProvinces().then(setProvinces).catch(() => {});
    fetchSettings().then((s) => s && setSettings(s)).catch(() => {});
  }, []);

  useEffect(() => {
    fetchVouchers()
      .then((all) => {
        const now = new Date();
        const valid = all.filter(
          (v) =>
            savedVoucherCodes.includes(v.code.toUpperCase()) &&
            !usedVoucherCodes.includes(v.code.toUpperCase()) &&
            v.isActive !== false &&
            Number(v.usedCount || 0) < Number(v.maxUsage || 9999) &&
            (!v.expireDate || new Date(v.expireDate) >= now)
        );
        setSavedVouchersList(valid);
      })
      .catch(() => {});
  }, [savedVoucherCodes, usedVoucherCodes]);

  const isSaleDay = useMemo(() => {
    const today = new Date().getDate();
    const arr = (settings.saleDays || '')
      .split(',')
      .map((d) => parseInt(d.trim(), 10))
      .filter((n) => !Number.isNaN(n));
    return arr.includes(today) && Number(settings.saleDiscount || 0) > 0;
  }, [settings]);

  const saleDiscountAmount = isSaleDay ? (cartSubtotal * Number(settings.saleDiscount || 0)) / 100 : 0;
  const voucherDiscountAmount = appliedVoucher
    ? appliedVoucher.discountAmount
      ? Number(appliedVoucher.discountAmount)
      : (cartSubtotal * Number(appliedVoucher.discountPercent || 0)) / 100
    : 0;
  const totalDiscount = saleDiscountAmount + voucherDiscountAmount;

  const shippingFee = useMemo(() => {
    if (cart.length === 0) return 0;
    if (!selectedProv) return Number(settings.feeHCM ?? 30000);
    if (selectedProv.code === 79) return Number(settings.feeHCM ?? 30000);
    if (SOUTH_PROVINCE_CODES.includes(selectedProv.code)) return Number(settings.feeSouth ?? 50000);
    return Number(settings.feeOther ?? 80000);
  }, [cart.length, selectedProv, settings]);

  const totalMoney = Math.max(0, cartSubtotal - totalDiscount) + shippingFee;

  useEffect(() => {
    if (appliedVoucher && cartSubtotal < Number(appliedVoucher.minOrderValue || 0)) {
      setAppliedVoucher(null);
    }
  }, [cartSubtotal, appliedVoucher]);

  const handleSelectProv = (item: LocationItem) => {
    setSelectedProv(item);
    setSelectedDist(null);
    setSelectedWard(null);
    setDistricts([]);
    setWards([]);
    setPickerType(null);
    fetchDistricts(item.code).then(setDistricts).catch(() => {});
  };

  const handleSelectDist = (item: LocationItem) => {
    setSelectedDist(item);
    setSelectedWard(null);
    setWards([]);
    setPickerType(null);
    fetchWards(item.code).then(setWards).catch(() => {});
  };

  const handleApplyManualVoucher = async () => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để kiểm tra mã giảm giá.');
      return;
    }
    const upper = voucherCode.trim().toUpperCase();
    if (!upper) return;
    if (usedVoucherCodes.includes(upper)) {
      Alert.alert('Đã sử dụng', 'Bạn đã dùng mã giảm giá này trước đó rồi.');
      return;
    }
    setApplyingVoucher(true);
    try {
      const voucher = await validateVoucher(upper);
      if (cartSubtotal < Number(voucher.minOrderValue || 0)) {
        Alert.alert(
          'Chưa đủ điều kiện',
          `Đơn hàng tối thiểu ${formatCurrency(voucher.minOrderValue)} để dùng mã này.`
        );
        return;
      }
      setAppliedVoucher(voucher);
      setVoucherCode('');
      Alert.alert('Thành công', `Áp dụng mã ${voucher.code} (-${voucher.discountPercent || 0}%) thành công!`);
    } catch (err) {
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
    if (!name.trim() || !phone.trim() || !addressDetail.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng điền đầy đủ Họ tên, Số điện thoại và Địa chỉ.');
      return;
    }
    if (provinces.length > 0 && (!selectedProv || !selectedDist || !selectedWard)) {
      Alert.alert('Thiếu địa chỉ', 'Vui lòng chọn Tỉnh/Thành phố, Quận/Huyện và Phường/Xã.');
      return;
    }

    const fullAddress = selectedProv
      ? `${addressDetail.trim()}, ${selectedWard?.name || ''}, ${selectedDist?.name || ''}, ${selectedProv.name}`
      : addressDetail.trim();

    setSubmitting(true);
    try {
      const created = await createOrder({
        user_id: String(user._id || user.id || ''),
        email: user.email,
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        shipping_address: `${fullAddress} (${paymentMethod})`,
        payment_method: paymentMethod,
        voucherCode: appliedVoucher?.code || undefined,
        subtotal: cartSubtotal,
        discount: totalDiscount,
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
      if (appliedVoucher) {
        markVoucherUsed(appliedVoucher.code);
      }
      const orderShortCode = String(created?._id || created?.id || 'CIOS').slice(-6).toUpperCase();
      const paidAmount = totalMoney;
      const transferMemo = `CIOS ${orderShortCode} ${phone.trim()}`;

      clearCart();
      setAppliedVoucher(null);
      setVoucherCode('');
      refreshUnreadCount();

      if (paymentMethod === 'Chuyển khoản QR') {
        setQrOrderModal({
          orderCode: orderShortCode,
          amount: paidAmount,
          memo: transferMemo,
        });
      } else {
        Alert.alert('Đặt hàng thành công', 'Đơn hàng đã được ghi nhận và gửi xác nhận qua Email!', [
          { text: 'Xem đơn hàng', onPress: () => navigation.navigate('MainTabs', { screen: 'ProfileTab' }) },
        ]);
      }
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Đặt hàng thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const pickerData = pickerType === 'prov' ? provinces : pickerType === 'dist' ? districts : wards;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {t.headerTitle} ({cart.length})
        </Text>
      </View>

      <OfflineNotice />

      {cart.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="cart-outline" size={64} color="#94a3b8" />
          <Text style={styles.emptyTitle}>{t.emptyTitle}</Text>
          <Text style={styles.emptySub}>{t.emptySub}</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs', { screen: 'HomeTab' })}
            style={styles.shopBtn}
          >
            <Text style={styles.shopBtnText}>{t.shopBtn}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {cart.map((item) => {
              const key = getProductKey(item);
              return (
                <View key={key} style={styles.cartItem}>
                  <Image source={{ uri: getProductImage(item) }} style={styles.itemImage} contentFit="contain" cachePolicy="memory-disk" />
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

            {/* Voucher Card */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Mã giảm giá</Text>
                {savedVouchersList.length > 0 && (
                  <TouchableOpacity onPress={() => setShowVoucherModal(true)}>
                    <Text style={styles.linkBlue}>Chọn mã đã lưu ({savedVouchersList.length})</Text>
                  </TouchableOpacity>
                )}
              </View>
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
                  onPress={handleApplyManualVoucher}
                  disabled={applyingVoucher}
                  style={styles.voucherBtn}
                >
                  <Text style={styles.voucherBtnText}>{applyingVoucher ? '...' : 'Áp dụng'}</Text>
                </TouchableOpacity>
              </View>
              {appliedVoucher && (
                <View style={styles.appliedTag}>
                  <Text style={styles.appliedText}>
                    Đang dùng: {appliedVoucher.code} (-{appliedVoucher.discountPercent || 0}%)
                  </Text>
                  <TouchableOpacity onPress={() => setAppliedVoucher(null)}>
                    <Text style={styles.removeVoucherText}>Gỡ</Text>
                  </TouchableOpacity>
                </View>
              )}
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

              <TouchableOpacity onPress={() => setPickerType('prov')} style={styles.selectBox}>
                <Text style={selectedProv ? styles.selectText : styles.selectPlaceholder}>
                  {selectedProv ? selectedProv.name : 'Chọn Tỉnh / Thành phố *'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#64748b" />
              </TouchableOpacity>

              <TouchableOpacity
                disabled={!selectedProv}
                onPress={() => setPickerType('dist')}
                style={[styles.selectBox, !selectedProv && { opacity: 0.5 }]}
              >
                <Text style={selectedDist ? styles.selectText : styles.selectPlaceholder}>
                  {selectedDist ? selectedDist.name : 'Chọn Quận / Huyện *'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#64748b" />
              </TouchableOpacity>

              <TouchableOpacity
                disabled={!selectedDist}
                onPress={() => setPickerType('ward')}
                style={[styles.selectBox, !selectedDist && { opacity: 0.5 }]}
              >
                <Text style={selectedWard ? styles.selectText : styles.selectPlaceholder}>
                  {selectedWard ? selectedWard.name : 'Chọn Phường / Xã *'}
                </Text>
                <Ionicons name="chevron-down" size={18} color="#64748b" />
              </TouchableOpacity>

              <TextInput
                value={addressDetail}
                onChangeText={setAddressDetail}
                placeholder="Số nhà, tên đường cụ thể..."
                placeholderTextColor="#94a3b8"
                style={styles.input}
              />

              <Text style={styles.subLabel}>{t.paymentMethod}</Text>
              <View style={styles.payRow}>
                {(['COD', 'Chuyển khoản QR'] as const).map((method) => (
                  <TouchableOpacity
                    key={method}
                    onPress={() => setPaymentMethod(method)}
                    style={[styles.payChip, paymentMethod === method && styles.payChipActive]}
                  >
                    <Text style={[styles.payChipText, paymentMethod === method && styles.payChipTextActive]}>
                      {method === 'COD' ? t.codLabel : t.qrLabel}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {paymentMethod === 'Chuyển khoản QR' && (
                <View style={styles.qrCard}>
                  <Text style={styles.qrScanTitle}>{t.qrScanTitle}</Text>
                  <TouchableOpacity
                    onPress={() => setShowQrZoom(true)}
                    activeOpacity={0.85}
                    style={styles.qrImgWrap}
                  >
                    <Image
                      source={{ uri: qrImageUrl }}
                      style={styles.qrImg}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                    />
                    <Text style={styles.qrZoomHint}>🔍 {t.qrTapZoom}</Text>
                  </TouchableOpacity>

                  <View style={styles.qrMetaBox}>
                    <View style={styles.qrMetaRow}>
                      <Text style={styles.qrMetaLabel}>{t.qrAmountLabel}:</Text>
                      <Text style={styles.qrMetaMoney}>{formatCurrency(totalMoney)}</Text>
                    </View>
                    <View style={styles.qrMetaRow}>
                      <Text style={styles.qrMetaLabel}>{t.qrMemoLabel}:</Text>
                      <Text style={styles.qrMetaMemo}>{`CIOS ${phone.trim() || 'SDT'}`}</Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() =>
                      Share.share({
                        message: `Chuyển khoản CIOs Camera\nSố tiền: ${formatCurrency(totalMoney)}\nNội dung: CIOS ${phone.trim() || 'SDT'}\nQR: ${qrImageUrl}`,
                      }).catch(() => {})
                    }
                    style={styles.qrShareBtn}
                  >
                    <Ionicons name="share-social-outline" size={16} color="#0284c7" />
                    <Text style={styles.qrShareText}>{t.qrShareBtn}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Summary */}
            <View style={styles.card}>
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>{t.subtotal}</Text>
                <Text style={styles.sumVal}>{formatCurrency(cartSubtotal)}</Text>
              </View>
              {saleDiscountAmount > 0 && (
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>Giảm giá ngày Sale ({settings.saleDiscount}%)</Text>
                  <Text style={[styles.sumVal, { color: '#059669' }]}>-{formatCurrency(saleDiscountAmount)}</Text>
                </View>
              )}
              {voucherDiscountAmount > 0 && (
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>Voucher ({appliedVoucher?.code})</Text>
                  <Text style={[styles.sumVal, { color: '#059669' }]}>-{formatCurrency(voucherDiscountAmount)}</Text>
                </View>
              )}
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>{t.shippingFee}</Text>
                <Text style={styles.sumVal}>{formatCurrency(shippingFee)}</Text>
              </View>
              <View style={[styles.sumRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>{t.totalLabel}</Text>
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
                  <Text style={styles.checkoutText}>{t.placeOrderBtn}</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Location Picker Modal */}
      <Modal visible={Boolean(pickerType)} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>
                {pickerType === 'prov'
                  ? 'Chọn Tỉnh / Thành phố'
                  : pickerType === 'dist'
                    ? 'Chọn Quận / Huyện'
                    : 'Chọn Phường / Xã'}
              </Text>
              <TouchableOpacity onPress={() => setPickerType(null)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={pickerData}
              keyExtractor={(item) => String(item.code)}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    if (pickerType === 'prov') handleSelectProv(item);
                    else if (pickerType === 'dist') handleSelectDist(item);
                    else {
                      setSelectedWard(item);
                      setPickerType(null);
                    }
                  }}
                  style={styles.pickerItem}
                >
                  <Text style={styles.pickerItemText}>{item.name}</Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={<ActivityIndicator color="#0284c7" style={{ marginVertical: 20 }} />}
            />
          </View>
        </View>
      </Modal>

      {/* Saved Vouchers Modal */}
      <Modal visible={showVoucherModal} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>Ví Voucher đã lưu</Text>
              <TouchableOpacity onPress={() => setShowVoucherModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={savedVouchersList}
              keyExtractor={(item) => item.code}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    if (cartSubtotal < Number(item.minOrderValue || 0)) {
                      Alert.alert(
                        'Chưa đủ điều kiện',
                        `Đơn tối thiểu ${formatCurrency(item.minOrderValue || 0)}.`
                      );
                      return;
                    }
                    setAppliedVoucher(item);
                    setShowVoucherModal(false);
                  }}
                  style={styles.pickerItem}
                >
                  <Text style={{ fontWeight: '800', color: '#e11d48', fontSize: 15 }}>
                    {item.code} — Giảm {item.discountPercent || 0}%
                  </Text>
                  <Text style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
                    Đơn tối thiểu {formatCurrency(item.minOrderValue || 0)}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>

      {/* Fullscreen QR Zoom Modal */}
      <Modal visible={showQrZoom} transparent animationType="fade" onRequestClose={() => setShowQrZoom(false)}>
        <View style={styles.qrBackdrop}>
          <View style={styles.qrModalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.modalTitle}>{t.qrLabel}</Text>
              <TouchableOpacity onPress={() => setShowQrZoom(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <Image source={{ uri: qrImageUrl }} style={styles.qrBigImg} contentFit="contain" cachePolicy="memory-disk" />
            <Text style={styles.qrBigMoney}>
              {formatCurrency(totalMoney)} • {`CIOS ${phone.trim() || 'SDT'}`}
            </Text>
          </View>
        </View>
      </Modal>

      {/* Order Confirmation + QR Transfer Receipt Modal */}
      <Modal
        visible={Boolean(qrOrderModal)}
        transparent
        animationType="fade"
        onRequestClose={() => setQrOrderModal(null)}
      >
        <View style={styles.qrBackdrop}>
          <View style={styles.qrModalCard}>
            <View style={styles.qrSuccessCircle}>
              <Ionicons name="checkmark-done" size={28} color="#059669" />
            </View>
            <Text style={[styles.modalTitle, { textAlign: 'center' }]}>
              {t.qrSuccessTitle} #{qrOrderModal?.orderCode}
            </Text>
            <Text style={styles.qrSuccessDesc}>{t.qrSuccessDesc}</Text>
            <Image source={{ uri: qrImageUrl }} style={styles.qrBigImg} contentFit="contain" cachePolicy="memory-disk" />
            <View style={styles.qrMetaBox}>
              <View style={styles.qrMetaRow}>
                <Text style={styles.qrMetaLabel}>{t.qrAmountLabel}:</Text>
                <Text style={styles.qrMetaMoney}>{formatCurrency(qrOrderModal?.amount || 0)}</Text>
              </View>
              <View style={styles.qrMetaRow}>
                <Text style={styles.qrMetaLabel}>{t.qrMemoLabel}:</Text>
                <Text style={styles.qrMetaMemo}>{qrOrderModal?.memo}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() =>
                  Share.share({
                    message: `Đơn #${qrOrderModal?.orderCode} - Số tiền: ${formatCurrency(qrOrderModal?.amount || 0)} - Nội dung: ${qrOrderModal?.memo} - QR: ${qrImageUrl}`,
                  }).catch(() => {})
                }
                style={[styles.qrShareBtn, { flex: 1 }]}
              >
                <Ionicons name="share-social-outline" size={16} color="#0284c7" />
                <Text style={styles.qrShareText}>{labels.common.change === 'Change' ? 'Share' : 'Chia sẻ'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  setQrOrderModal(null);
                  navigation.navigate('MainTabs', { screen: 'ProfileTab' });
                }}
                style={[styles.checkoutBtn, { flex: 1.5, marginTop: 0, paddingVertical: 11 }]}
              >
                <Text style={[styles.checkoutText, { fontSize: 13 }]}>{t.qrDoneBtn}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0c4a6e' },
  linkBlue: { fontSize: 13, fontWeight: '700', color: '#0284c7' },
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
  voucherBtn: { backgroundColor: '#0c4a6e', borderRadius: 10, paddingHorizontal: 16, justifyContent: 'center' },
  voucherBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 13 },
  appliedTag: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    padding: 9,
    borderRadius: 8,
  },
  appliedText: { color: '#059669', fontWeight: '700', fontSize: 13 },
  removeVoucherText: { color: '#ef4444', fontWeight: '800', fontSize: 13 },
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
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#f8fafc',
  },
  selectText: { fontSize: 14, color: '#0f172a', fontWeight: '600' },
  selectPlaceholder: { fontSize: 14, color: '#94a3b8' },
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: '72%',
    gap: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0c4a6e' },
  pickerItem: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  pickerItemText: { fontSize: 15, color: '#0f172a' },
  qrCard: {
    marginTop: 6,
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#0284c7',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 10,
  },
  qrScanTitle: { fontSize: 13, fontWeight: '700', color: '#0c4a6e', textAlign: 'center' },
  qrImgWrap: {
    backgroundColor: '#ffffff',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    alignItems: 'center',
    gap: 6,
  },
  qrImg: { width: 190, height: 190 },
  qrZoomHint: { fontSize: 11.5, color: '#0284c7', fontWeight: '700' },
  qrMetaBox: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  qrMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  qrMetaLabel: { fontSize: 12.5, color: '#475569' },
  qrMetaMoney: { fontSize: 14, fontWeight: '900', color: '#e11d48' },
  qrMetaMemo: { fontSize: 13, fontWeight: '800', color: '#0369a1' },
  qrShareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bae6fd',
    backgroundColor: '#f0f9ff',
  },
  qrShareText: { fontSize: 12.5, fontWeight: '700', color: '#0284c7' },
  qrBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  qrModalCard: {
    width: '100%',
    maxWidth: 390,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  qrBigImg: { width: 250, height: 250, alignSelf: 'center', borderRadius: 12 },
  qrBigMoney: { textAlign: 'center', fontSize: 14, fontWeight: '800', color: '#e11d48' },
  qrSuccessCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#dcfce7',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  qrSuccessDesc: { fontSize: 13, color: '#475569', textAlign: 'center', lineHeight: 19 },
});
