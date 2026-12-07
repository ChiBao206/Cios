import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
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
import type { Order, SupportTicket } from '../types';
import { useApp } from '../context/AppContext';
import {
  changeUserPassword,
  fetchSupports,
  fetchUserOrders,
  formatCurrency,
  getProductImage,
  getProductKey,
  resolveImageUrl,
  submitSupportTicket,
  updateOrderStatus,
  updateUserProfile,
} from '../services/api';
import OfflineNotice from '../components/OfflineNotice';
import { useAppUpdate } from '../components/UpdateChecker';
import { getLabels } from '../i18n/translations';
import type { RootStackParamList } from '../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const STATUS_META: Record<string, { bg: string; fg: string; label: string }> = {
  pending: { bg: '#e0f2fe', fg: '#0284c7', label: 'Chờ xác nhận' },
  shipping: { bg: '#dbeafe', fg: '#1d4ed8', label: 'Đang giao hàng' },
  done: { bg: '#dcfce7', fg: '#059669', label: 'Hoàn thành' },
  cancelled: { bg: '#fef2f2', fg: '#ef4444', label: 'Đã hủy' },
};

function resolveStatusVisual(status?: string) {
  const s = (status || 'Chờ xử lý').toLowerCase();
  if (s.includes('hủy') || s.includes('cancel')) return STATUS_META.cancelled;
  if (s.includes('hoàn')) return STATUS_META.done;
  if (s.includes('giao') || s.includes('vận chuyển')) return STATUS_META.shipping;
  return { ...STATUS_META.pending, label: status || 'Chờ xử lý' };
}

export default function ProfileScreen() {
  const navigation = useNavigation<NavProp>();
  const {
    user,
    favorites,
    savedVoucherCodes,
    signOut,
    updateUserLocal,
    addToCart,
    toggleFavorite,
    isOffline,
    prefs,
  } = useApp();
  const { appVersion, availableUpdate } = useAppUpdate();
  const labels = getLabels(prefs.language);

  const [activeTab, setActiveTab] = useState<'orders' | 'favorites' | 'support' | 'info'>('orders');
  const [orderSubTab, setOrderSubTab] = useState<'active' | 'done' | 'cancelled'>('active');
  const [orders, setOrders] = useState<Order[]>([]);
  const [supports, setSupports] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(false);

  const [supportIssue, setSupportIssue] = useState('');
  const [sendingSupport, setSendingSupport] = useState(false);

  const [editUsername, setEditUsername] = useState(user?.username || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [savingInfo, setSavingInfo] = useState(false);

  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [changingPass, setChangingPass] = useState(false);

  const isAdmin =
    Boolean(user) &&
    (String(user?.role) === '1' || String(user?.role || '').toLowerCase() === 'admin');

  useEffect(() => {
    if (user) {
      setEditUsername(user.username || '');
      setEditPhone(user.phone || '');
      setEditEmail(user.email || '');
    }
  }, [user]);

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [ordList, supList] = await Promise.all([
        user.phone ? fetchUserOrders(user.phone) : Promise.resolve([]),
        fetchSupports(),
      ]);
      setOrders(ordList);
      setSupports(
        supList.filter(
          (s) => s.customer === user.username || (user.phone && s.phone === user.phone)
        )
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const orderCounts = useMemo(() => {
    let active = 0;
    let done = 0;
    let cancelled = 0;
    orders.forEach((o) => {
      const st = (o.status || 'Chờ xử lý').toLowerCase();
      if (st.includes('hủy') || st.includes('cancel')) cancelled += 1;
      else if (st.includes('giao') || st.includes('hoàn') || st.includes('vận chuyển')) done += 1;
      else active += 1;
    });
    return { active, done, cancelled };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const st = (o.status || 'Chờ xử lý').toLowerCase();
      if (orderSubTab === 'cancelled') return st.includes('hủy') || st.includes('cancel');
      if (orderSubTab === 'done') return st.includes('giao') || st.includes('hoàn') || st.includes('vận chuyển');
      return !st.includes('hủy') && !st.includes('cancel') && !st.includes('giao') && !st.includes('hoàn') && !st.includes('vận chuyển');
    });
  }, [orders, orderSubTab]);

  const handleCancelOrder = (orderId: string) => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để hủy đơn hàng.');
      return;
    }
    Alert.alert('Hủy đơn hàng', 'Bạn chắc chắn muốn hủy đơn hàng này?', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Xác nhận hủy',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateOrderStatus(orderId, 'Đã hủy');
            setOrders((prev) =>
              prev.map((o) => (String(o._id || o.id) === orderId ? { ...o, status: 'Đã hủy' } : o))
            );
          } catch (err) {
            Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể hủy đơn.');
          }
        },
      },
    ]);
  };

  const handleReorder = (order: Order) => {
    const items = Array.isArray(order.items) ? order.items : [];
    if (items.length === 0) {
      Alert.alert('Thông báo', 'Không tìm thấy chi tiết sản phẩm trong đơn này.');
      return;
    }
    items.forEach((i) => {
      addToCart(
        {
          _id: i._id ? String(i._id) : undefined,
          id: i.id || i._id,
          name: i.name,
          price: Number(i.price || 0),
          image: i.image,
        },
        Number(i.cartQty || i.quantity || 1)
      );
    });
    navigation.navigate('MainTabs', { screen: 'CartTab' });
  };

  const handleSendSupport = async () => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để gửi tin nhắn hỗ trợ.');
      return;
    }
    if (!supportIssue.trim()) return;
    setSendingSupport(true);
    try {
      const created = await submitSupportTicket({
        customer: user?.username || 'Khách',
        phone: user?.phone || '',
        issue: supportIssue.trim(),
      });
      setSupports((prev) => [...prev, created]);
      setSupportIssue('');
      Alert.alert('Đã gửi', 'Bộ phận kỹ thuật sẽ phản hồi cho bạn trong thời gian sớm nhất!');
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Gửi hỗ trợ thất bại.');
    } finally {
      setSendingSupport(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để cập nhật thông tin.');
      return;
    }
    setSavingInfo(true);
    try {
      const updated = await updateUserProfile(String(user._id || user.id), {
        username: editUsername.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim(),
      });
      await updateUserLocal({ ...user, ...updated });
      Alert.alert('Thành công', 'Đã cập nhật thông tin cá nhân.');
      loadAccountData();
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Cập nhật thất bại.');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user) return;
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để đổi mật khẩu.');
      return;
    }
    if (newPass.length < 6) {
      Alert.alert('Lưu ý', 'Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPass !== confirmPass) {
      Alert.alert('Lưu ý', 'Mật khẩu nhập lại không khớp.');
      return;
    }
    setChangingPass(true);
    try {
      await changeUserPassword(String(user._id || user.id), oldPass, newPass);
      setOldPass('');
      setNewPass('');
      setConfirmPass('');
      Alert.alert('Thành công', 'Đổi mật khẩu thành công!');
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      setChangingPass(false);
    }
  };

  const renderVersionCard = () => (
    <TouchableOpacity
      onPress={() => navigation.navigate('MainTabs', { screen: 'SettingsTab' })}
      activeOpacity={0.85}
      style={styles.versionCard}
    >
      <View style={styles.settingsLeadIcon}>
        <Ionicons name="settings" size={19} color="#0284c7" />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <Text style={styles.versionTitle}>{labels.profile.settingsCardTitle}</Text>
          {Boolean(availableUpdate) && (
            <View style={styles.newPill}>
              <Text style={styles.newPillText}>{labels.profile.updateAvailableBadge}</Text>
            </View>
          )}
        </View>
        <Text style={styles.versionSub}>
          {labels.profile.settingsCardSub} • v{appVersion}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
    </TouchableOpacity>
  );

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.guestHero}>
          <View style={styles.guestTopBar}>
            <Text style={styles.bannerTitle}>{labels.profile.title}</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('MainTabs', { screen: 'SettingsTab' })}
              style={styles.bannerIconBtn}
            >
              <Ionicons name="settings-outline" size={20} color="#ffffff" />
              {Boolean(availableUpdate) && <View style={styles.bannerDot} />}
            </TouchableOpacity>
          </View>
          <View style={styles.guestAvatarWrap}>
            <Ionicons name="person" size={38} color="#0284c7" />
          </View>
          <Text style={styles.guestHeroTitle}>{labels.profile.guestTitle}</Text>
          <Text style={styles.guestHeroSub}>
            Đăng nhập để săn voucher, theo dõi đơn hàng & bảo hành chính hãng 24 tháng.
          </Text>
          <View style={styles.guestBtnsRow}>
            <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.guestPrimaryBtn}>
              <Text style={styles.guestPrimaryText}>Đăng nhập</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.guestOutlineBtn}>
              <Text style={styles.guestOutlineText}>Đăng ký ngay</Text>
            </TouchableOpacity>
          </View>
        </View>
        <OfflineNotice />
        <View style={{ padding: 14 }}>{renderVersionCard()}</View>
      </SafeAreaView>
    );
  }

  const avatarUri = user.avatar || user.image;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <OfflineNotice />
      <ScrollView
        contentContainerStyle={styles.scrollWrap}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadAccountData} colors={['#0284c7']} />
        }
      >
        {/* TikTok Shop / Shopee Member Banner */}
        <View style={styles.memberBanner}>
          <View style={styles.bannerTopActions}>
            <View style={styles.mallChip}>
              <Ionicons name="shield-checkmark" size={12} color="#ffffff" />
              <Text style={styles.mallChipText}>CIOs Member</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                onPress={() => navigation.navigate('Notifications')}
                style={styles.bannerIconBtn}
              >
                <Ionicons name="notifications-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('MainTabs', { screen: 'SettingsTab' })}
                style={styles.bannerIconBtn}
              >
                <Ionicons name="settings-outline" size={20} color="#ffffff" />
                {Boolean(availableUpdate) && <View style={styles.bannerDot} />}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Đăng xuất', 'Bạn muốn đăng xuất khỏi tài khoản này?', [
                    { text: 'Hủy', style: 'cancel' },
                    { text: 'Đăng xuất', style: 'destructive', onPress: () => signOut() },
                  ])
                }
                style={styles.bannerIconBtn}
              >
                <Ionicons name="log-out-outline" size={20} color="#fca5a5" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.profileIdentityRow}>
            <View style={styles.avatarRing}>
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  style={styles.avatarImg}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              ) : (
                <View style={styles.avatarFallback}>
                  <Text style={styles.avatarInitial}>
                    {(user.username || user.email || 'U').charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.vipStarDot}>
                <Ionicons name="star" size={10} color="#ffffff" />
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.memberName}>{user.username}</Text>
              <Text style={styles.memberEmail}>{user.email}</Text>
              <View style={styles.tierRow}>
                <View style={styles.tierPill}>
                  <Ionicons name="diamond-outline" size={11} color="#fde047" />
                  <Text style={styles.tierText}>
                    {isAdmin ? 'Quản trị viên Mall' : 'Thành viên VIP'}
                  </Text>
                </View>
                {user.phone ? <Text style={styles.phoneBadge}>{user.phone}</Text> : null}
              </View>
            </View>
          </View>
        </View>

        {/* Overlapping 4-column Stats Strip (Shopee / TikTok style) */}
        <View style={styles.bodyPadding}>
          <View style={styles.walletStrip}>
            {[
              { label: 'Đơn mua', count: orders.length, tab: 'orders' as const, icon: 'bag-handle-outline' as const, color: '#0284c7' },
              { label: 'Yêu thích', count: favorites.length, tab: 'favorites' as const, icon: 'heart-outline' as const, color: '#ef4444' },
              { label: 'Voucher', count: savedVoucherCodes.length, tab: 'orders' as const, icon: 'ticket-outline' as const, color: '#f59e0b' },
              { label: 'Hỗ trợ', count: supports.length, tab: 'support' as const, icon: 'chatbubbles-outline' as const, color: '#0c4a6e' },
            ].map((item) => (
              <TouchableOpacity
                key={item.label}
                onPress={() => setActiveTab(item.tab)}
                style={styles.walletItem}
              >
                <View style={[styles.walletIconCircle, { backgroundColor: `${item.color}14` }]}>
                  <Ionicons name={item.icon} size={18} color={item.color} />
                </View>
                <Text style={styles.walletNum}>{item.count}</Text>
                <Text style={styles.walletLbl}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* TikTok Seller Center Admin Entry */}
          {isAdmin && (
            <TouchableOpacity
              onPress={() => navigation.navigate('Admin')}
              activeOpacity={0.88}
              style={styles.sellerBannerBtn}
            >
              <View style={styles.sellerIconBox}>
                <Ionicons name="storefront" size={20} color="#ffffff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sellerTitle}>KÊNH QUẢN TRỊ • SELLER CENTER</Text>
                <Text style={styles.sellerSub}>Quản lý đơn hàng, doanh thu, kho sản phẩm & hỗ trợ</Text>
              </View>
              <View style={styles.sellerArrow}>
                <Ionicons name="chevron-forward" size={18} color="#0c4a6e" />
              </View>
            </TouchableOpacity>
          )}

          {/* Underline Tabs */}
          <View style={styles.underlineTabsCard}>
            {[
              { key: 'orders' as const, label: 'Đơn mua', icon: 'receipt-outline' as const },
              { key: 'favorites' as const, label: 'Yêu thích', icon: 'heart-outline' as const },
              { key: 'support' as const, label: 'Hỗ trợ', icon: 'headset-outline' as const },
              { key: 'info' as const, label: 'Hồ sơ & MK', icon: 'person-outline' as const },
            ].map((tab) => {
              const active = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[styles.underlineTabItem, active && styles.underlineTabItemActive]}
                >
                  <Ionicons name={tab.icon} size={16} color={active ? '#0284c7' : '#64748b'} />
                  <Text style={[styles.underlineTabText, active && styles.underlineTabTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {activeTab === 'orders' && (
            <View style={{ gap: 12 }}>
              {/* Shopee-style Order Status Tile Grid */}
              <View style={styles.statusGridCard}>
                <View style={styles.statusGridHead}>
                  <Text style={styles.statusGridTitle}>Đơn mua của tôi</Text>
                  <Text style={styles.statusGridSub}>Tổng {orders.length} đơn hàng</Text>
                </View>
                <View style={styles.statusGridRow}>
                  {[
                    { key: 'active' as const, label: 'Chờ xác nhận', icon: 'wallet-outline' as const, count: orderCounts.active },
                    { key: 'done' as const, label: 'Đang / Đã giao', icon: 'car-outline' as const, count: orderCounts.done },
                    { key: 'cancelled' as const, label: 'Đã hủy', icon: 'close-circle-outline' as const, count: orderCounts.cancelled },
                  ].map((tile) => {
                    const active = orderSubTab === tile.key;
                    return (
                      <TouchableOpacity
                        key={tile.key}
                        onPress={() => setOrderSubTab(tile.key)}
                        style={[styles.statusTile, active && styles.statusTileActive]}
                      >
                        <View style={styles.statusIconWrap}>
                          <Ionicons name={tile.icon} size={22} color={active ? '#0284c7' : '#334155'} />
                          {tile.count > 0 && (
                            <View style={styles.tileBadge}>
                              <Text style={styles.tileBadgeText}>{tile.count > 99 ? '99+' : tile.count}</Text>
                            </View>
                          )}
                        </View>
                        <Text style={[styles.statusTileLabel, active && styles.statusTileLabelActive]}>
                          {tile.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {!user.phone ? (
                <View style={styles.infoNotice}>
                  <Text style={styles.infoNoticeText}>
                    Bạn chưa cập nhật số điện thoại. Hãy sang tab "Hồ sơ & MK" để thêm SĐT và xem đơn hàng.
                  </Text>
                </View>
              ) : loading && orders.length === 0 ? (
                <ActivityIndicator color="#0284c7" style={{ marginVertical: 20 }} />
              ) : filteredOrders.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="bag-outline" size={40} color="#cbd5e1" />
                  <Text style={styles.emptyText}>Chưa có đơn hàng nào trong mục này.</Text>
                </View>
              ) : (
                filteredOrders.map((order, idx) => {
                  const oid = String(order._id || order.id || idx);
                  const statusLower = (order.status || 'Chờ xử lý').toLowerCase();
                  const isCancelled = statusLower.includes('hủy');
                  const statusVis = resolveStatusVisual(order.status);
                  const items = Array.isArray(order.items) ? order.items : [];
                  const firstItem = items[0];
                  const totalQty = items.reduce((sum, i) => sum + Number(i.cartQty || i.quantity || 1), 0) || 1;

                  return (
                    <View key={oid} style={styles.shopeeOrderCard}>
                      {/* Store Header */}
                      <View style={styles.orderCardHead}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <View style={styles.storeTag}>
                            <Text style={styles.storeTagText}>Mall</Text>
                          </View>
                          <Text style={styles.storeName}>CIOs Camera • #{oid.slice(-6).toUpperCase()}</Text>
                        </View>
                        <View style={[styles.statusPill, { backgroundColor: statusVis.bg }]}>
                          <Text style={[styles.statusPillText, { color: statusVis.fg }]}>
                            {statusVis.label}
                          </Text>
                        </View>
                      </View>

                      {/* Product Row Preview */}
                      {firstItem ? (
                        <View style={styles.orderProdRow}>
                          <Image
                            source={{ uri: resolveImageUrl(firstItem.image) }}
                            style={styles.orderProdImg}
                            contentFit="contain"
                            cachePolicy="memory-disk"
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.orderProdName} numberOfLines={2}>
                              {firstItem.name}
                            </Text>
                            <View style={styles.orderProdMetaRow}>
                              <Text style={styles.orderProdQty}>
                                x{firstItem.cartQty || firstItem.quantity || 1}
                              </Text>
                              <Text style={styles.orderProdPrice}>
                                {formatCurrency(firstItem.price)}
                              </Text>
                            </View>
                            {items.length > 1 && (
                              <Text style={styles.moreItemsText}>
                                + {items.length - 1} sản phẩm khác trong đơn
                              </Text>
                            )}
                          </View>
                        </View>
                      ) : null}

                      {/* Compact Address & Date line */}
                      <View style={styles.orderAddressStrip}>
                        <Ionicons name="location-outline" size={13} color="#64748b" />
                        <Text style={styles.orderAddressText} numberOfLines={1}>
                          {order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : 'Hôm nay'} •{' '}
                          {order.shipping_address}
                        </Text>
                      </View>

                      {/* Footer Total & Actions */}
                      <View style={styles.orderFoot}>
                        <View>
                          <Text style={styles.totalHint}>Thành tiền ({totalQty} sản phẩm)</Text>
                          <Text style={styles.orderTotal}>{formatCurrency(order.total_money)}</Text>
                        </View>
                        <View style={styles.orderActions}>
                          {!isCancelled && statusLower.includes('chờ') && (
                            <TouchableOpacity
                              onPress={() => handleCancelOrder(oid)}
                              style={styles.cancelBtn}
                            >
                              <Text style={styles.cancelBtnText}>Hủy đơn</Text>
                            </TouchableOpacity>
                          )}
                          <TouchableOpacity onPress={() => handleReorder(order)} style={styles.reorderBtn}>
                            <Text style={styles.reorderBtnText}>Mua lại</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          )}

          {activeTab === 'favorites' && (
            <View style={styles.section}>
              {favorites.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="heart-outline" size={40} color="#cbd5e1" />
                  <Text style={styles.emptyText}>Chưa có sản phẩm yêu thích nào.</Text>
                </View>
              ) : (
                favorites.map((item) => (
                  <TouchableOpacity
                    key={getProductKey(item)}
                    onPress={() => navigation.navigate('ProductDetail', { product: item })}
                    style={styles.favCard}
                  >
                    <Image
                      source={{ uri: getProductImage(item) }}
                      style={styles.favImg}
                      contentFit="contain"
                      cachePolicy="memory-disk"
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.favName} numberOfLines={2}>
                        {item.name}
                      </Text>
                      <Text style={styles.favPrice}>{formatCurrency(item.price)}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        addToCart(item, 1);
                        Alert.alert('Thành công', 'Đã thêm vào giỏ hàng.');
                      }}
                      style={styles.miniBtn}
                    >
                      <Ionicons name="cart-outline" size={18} color="#ffffff" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => toggleFavorite(item)} style={styles.miniDelBtn}>
                      <Ionicons name="heart-dislike-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))
              )}
            </View>
          )}

          {activeTab === 'support' && (
            <View style={styles.section}>
              {supports.map((s, idx) => (
                <View key={s._id || idx} style={styles.supportCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="chatbubble-outline" size={15} color="#0c4a6e" />
                    <Text style={styles.supportQ}>Bạn: {s.issue}</Text>
                  </View>
                  {s.admin_reply ? (
                    <View style={styles.replyBox}>
                      <Text style={styles.replyText}>Admin: {s.admin_reply}</Text>
                    </View>
                  ) : (
                    <Text style={styles.waitingText}>Đang chờ quản trị viên phản hồi...</Text>
                  )}
                </View>
              ))}

              <View style={styles.formCard}>
                <Text style={styles.label}>Gửi tin nhắn hỗ trợ mới</Text>
                <TextInput
                  value={supportIssue}
                  onChangeText={setSupportIssue}
                  placeholder="Nhập câu hỏi hoặc vấn đề của bạn..."
                  placeholderTextColor="#94a3b8"
                  multiline
                  style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
                />
                <TouchableOpacity
                  onPress={handleSendSupport}
                  disabled={sendingSupport}
                  style={styles.primaryBtn}
                >
                  <Text style={styles.primaryBtnText}>
                    {sendingSupport ? 'Đang gửi...' : 'Gửi tin nhắn'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {activeTab === 'info' && (
            <View style={{ gap: 12 }}>
              <View style={styles.formCard}>
                <Text style={styles.cardHeading}>Cập nhật hồ sơ</Text>
                <Text style={styles.label}>Tên hiển thị / Tên đăng nhập</Text>
                <TextInput value={editUsername} onChangeText={setEditUsername} style={styles.input} />
                <Text style={styles.label}>Số điện thoại</Text>
                <TextInput
                  value={editPhone}
                  onChangeText={setEditPhone}
                  keyboardType="phone-pad"
                  placeholder="Nhập số điện thoại..."
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                />
                <Text style={styles.label}>Email</Text>
                <TextInput
                  value={editEmail}
                  onChangeText={setEditEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={styles.input}
                />
                <TouchableOpacity onPress={handleSaveProfile} disabled={savingInfo} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>
                    {savingInfo ? 'Đang lưu...' : 'Lưu thông tin'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.formCard}>
                <Text style={styles.cardHeading}>Đổi mật khẩu</Text>
                <TextInput
                  value={oldPass}
                  onChangeText={setOldPass}
                  placeholder="Mật khẩu hiện tại"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry
                  style={styles.input}
                />
                <TextInput
                  value={newPass}
                  onChangeText={setNewPass}
                  placeholder="Mật khẩu mới (tối thiểu 6 ký tự)"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry
                  style={styles.input}
                />
                <TextInput
                  value={confirmPass}
                  onChangeText={setConfirmPass}
                  placeholder="Nhập lại mật khẩu mới"
                  placeholderTextColor="#94a3b8"
                  secureTextEntry
                  style={styles.input}
                />
                <TouchableOpacity
                  onPress={handleChangePassword}
                  disabled={changingPass}
                  style={[styles.primaryBtn, { backgroundColor: '#0c4a6e' }]}
                >
                  <Text style={styles.primaryBtnText}>
                    {changingPass ? 'Đang đổi...' : 'Đổi mật khẩu'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {renderVersionCard()}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  scrollWrap: { paddingBottom: 28 },
  memberBanner: {
    backgroundColor: '#0c4a6e',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 34,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  guestHero: {
    backgroundColor: '#0c4a6e',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
    alignItems: 'center',
  },
  guestTopBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  bannerTitle: { color: '#ffffff', fontSize: 18, fontWeight: '900' },
  guestAvatarWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  guestHeroTitle: { color: '#ffffff', fontSize: 18.5, fontWeight: '900', textAlign: 'center' },
  guestHeroSub: { color: '#bae6fd', fontSize: 12.8, textAlign: 'center', marginTop: 4, lineHeight: 19 },
  guestBtnsRow: { flexDirection: 'row', gap: 10, marginTop: 16, width: '100%' },
  guestPrimaryBtn: {
    flex: 1,
    backgroundColor: '#0284c7',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  guestPrimaryText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  guestOutlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  guestOutlineText: { color: '#ffffff', fontWeight: '700', fontSize: 14 },
  bannerTopActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  mallChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  mallChipText: { color: '#ffffff', fontSize: 11, fontWeight: '900' },
  bannerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bannerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    position: 'absolute',
    top: 4,
    right: 4,
    borderWidth: 1,
    borderColor: '#0c4a6e',
  },
  profileIdentityRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarRing: {
    position: 'relative',
    padding: 2.5,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: '#38bdf8',
  },
  avatarImg: { width: 58, height: 58, borderRadius: 29 },
  avatarFallback: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { color: '#ffffff', fontSize: 22, fontWeight: '900' },
  vipStarDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#f59e0b',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#0c4a6e',
  },
  memberName: { fontSize: 18, fontWeight: '900', color: '#ffffff' },
  memberEmail: { fontSize: 12.5, color: '#bae6fd', marginTop: 1 },
  tierRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  tierText: { color: '#fef08a', fontSize: 11, fontWeight: '800' },
  phoneBadge: { color: '#e0f2fe', fontSize: 11.5, fontWeight: '600' },
  bodyPadding: { paddingHorizontal: 12, gap: 12 },
  walletStrip: {
    marginTop: -20,
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#bae6fd',
    shadowColor: '#0c4a6e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  walletItem: { flex: 1, alignItems: 'center', gap: 3 },
  walletIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletNum: { fontSize: 15, fontWeight: '900', color: '#0c4a6e', marginTop: 2 },
  walletLbl: { fontSize: 11, color: '#64748b', fontWeight: '600' },
  sellerBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#0c4a6e',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#0284c7',
  },
  sellerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerTitle: { color: '#ffffff', fontSize: 13, fontWeight: '900', letterSpacing: 0.3 },
  sellerSub: { color: '#bae6fd', fontSize: 11.5, marginTop: 2 },
  sellerArrow: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#f8fafc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  underlineTabsCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 4,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  underlineTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 11,
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  underlineTabItemActive: { borderBottomColor: '#0284c7' },
  underlineTabText: { fontSize: 12, fontWeight: '700', color: '#64748b' },
  underlineTabTextActive: { color: '#0284c7', fontWeight: '800' },
  statusGridCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
  statusGridHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statusGridTitle: { fontSize: 14.5, fontWeight: '800', color: '#0c4a6e' },
  statusGridSub: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  statusGridRow: { flexDirection: 'row', gap: 8 },
  statusTile: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 5,
  },
  statusTileActive: { backgroundColor: '#e0f2fe', borderColor: '#7dd3fc' },
  statusIconWrap: { position: 'relative', padding: 2 },
  tileBadge: {
    position: 'absolute',
    top: -5,
    right: -8,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  tileBadgeText: { color: '#ffffff', fontSize: 9.5, fontWeight: '900' },
  statusTileLabel: { fontSize: 11.5, fontWeight: '700', color: '#475569' },
  statusTileLabelActive: { color: '#0284c7', fontWeight: '800' },
  emptyBox: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  emptyText: { color: '#64748b', fontSize: 13.5, fontWeight: '600' },
  infoNotice: {
    backgroundColor: '#fffbeb',
    borderColor: '#fcd34d',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  infoNoticeText: { color: '#92400e', fontSize: 13, lineHeight: 19 },
  shopeeOrderCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
  orderCardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  storeTag: { backgroundColor: '#0284c7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  storeTagText: { color: '#ffffff', fontSize: 9.5, fontWeight: '900' },
  storeName: { fontSize: 13, fontWeight: '800', color: '#0c4a6e' },
  statusPill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  statusPillText: { fontSize: 11, fontWeight: '800' },
  orderProdRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  orderProdImg: {
    width: 58,
    height: 58,
    borderRadius: 10,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  orderProdName: { fontSize: 13.5, fontWeight: '700', color: '#1e293b', lineHeight: 18 },
  orderProdMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  orderProdQty: { fontSize: 12, color: '#64748b', fontWeight: '700' },
  orderProdPrice: { fontSize: 13, fontWeight: '800', color: '#0c4a6e' },
  moreItemsText: { fontSize: 11.5, color: '#0284c7', fontWeight: '700', marginTop: 2 },
  orderAddressStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  orderAddressText: { flex: 1, fontSize: 11.5, color: '#64748b' },
  orderFoot: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  totalHint: { fontSize: 11, color: '#64748b' },
  orderTotal: { fontSize: 16, fontWeight: '900', color: '#e11d48' },
  orderActions: { flexDirection: 'row', gap: 8 },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  cancelBtnText: { color: '#64748b', fontWeight: '700', fontSize: 12.5 },
  reorderBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#0284c7',
  },
  reorderBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 12.5 },
  section: { gap: 10 },
  favCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  favImg: { width: 58, height: 58, borderRadius: 10, backgroundColor: '#f8fafc' },
  favName: { fontSize: 13.5, fontWeight: '700', color: '#0c4a6e' },
  favPrice: { fontSize: 14, fontWeight: '900', color: '#e11d48', marginTop: 3 },
  miniBtn: { backgroundColor: '#0284c7', padding: 8, borderRadius: 8 },
  miniDelBtn: { backgroundColor: '#fef2f2', padding: 8, borderRadius: 8 },
  supportCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 8,
  },
  supportQ: { flex: 1, fontSize: 13.5, fontWeight: '700', color: '#0f172a' },
  replyBox: { backgroundColor: '#ecfdf5', padding: 10, borderRadius: 8 },
  replyText: { color: '#065f46', fontSize: 13, fontWeight: '600' },
  waitingText: { color: '#64748b', fontSize: 12, fontStyle: 'italic' },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
  cardHeading: { fontSize: 15.5, fontWeight: '800', color: '#0c4a6e' },
  label: { fontSize: 12.5, fontWeight: '700', color: '#334155' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 12.5,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14.5 },
  versionCard: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  settingsLeadIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newPill: { backgroundColor: '#fef2f2', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  newPillText: { color: '#dc2626', fontSize: 10.5, fontWeight: '800' },
  versionTitle: { fontSize: 13.5, fontWeight: '800', color: '#0c4a6e' },
  versionSub: { fontSize: 11.5, color: '#64748b', marginTop: 2 },
});
