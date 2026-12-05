import React, { useCallback, useEffect, useState } from 'react';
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
  submitSupportTicket,
  updateOrderStatus,
  updateUserProfile,
} from '../services/api';
import OfflineNotice from '../components/OfflineNotice';
import { useAppUpdate } from '../components/UpdateChecker';
import { getLabels } from '../i18n/translations';
import type { RootStackParamList } from '../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export default function ProfileScreen() {
  const navigation = useNavigation<NavProp>();
  const { user, favorites, signOut, updateUserLocal, addToCart, toggleFavorite, isOffline, prefs } =
    useApp();
  const { appVersion, availableUpdate } = useAppUpdate();
  const labels = getLabels(prefs.language);

  const renderSettingsButton = () => (
    <TouchableOpacity
      onPress={() => navigation.navigate('MainTabs', { screen: 'SettingsTab' })}
      style={styles.settingsHeaderBtn}
      accessibilityLabel={labels.common.settings}
    >
      <Ionicons name="settings-outline" size={20} color="#0c4a6e" />
      <Text style={styles.settingsHeaderText}>{labels.common.settings}</Text>
      {Boolean(availableUpdate) && <View style={styles.settingsHeaderDot} />}
    </TouchableOpacity>
  );

  const renderVersionCard = () => (
    <TouchableOpacity
      onPress={() => navigation.navigate('MainTabs', { screen: 'SettingsTab' })}
      activeOpacity={0.85}
      style={styles.versionCard}
    >
      <View style={styles.settingsLeadIcon}>
        <Ionicons name="settings" size={20} color="#0284c7" />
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
      const [orderList, supportList] = await Promise.all([
        user.phone ? fetchUserOrders(user.phone) : Promise.resolve([]),
        fetchSupports(),
      ]);
      setOrders(orderList);
      setSupports(
        supportList.filter(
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

  const handleCancelOrder = (orderId: string) => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để hủy đơn.');
      return;
    }
    Alert.alert('Xác nhận hủy đơn', 'Bạn có chắc chắn muốn hủy đơn hàng này?', [
      { text: 'Không', style: 'cancel' },
      {
        text: 'Hủy đơn',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateOrderStatus(orderId, 'Đã hủy');
            setOrders((prev) =>
              prev.map((o) => (String(o._id || o.id) === orderId ? { ...o, status: 'Đã hủy' } : o))
            );
            Alert.alert('Thành công', 'Đã hủy đơn hàng.');
          } catch (err) {
            Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể hủy đơn.');
          }
        },
      },
    ]);
  };

  const handleReorder = (order: Order) => {
    if (!order.items || order.items.length === 0) {
      Alert.alert('Thông báo', 'Đơn hàng này không có chi tiết sản phẩm để mua lại.');
      return;
    }
    order.items.forEach((item) => {
      addToCart(
        {
          _id: item._id,
          id: item.id,
          name: item.name,
          price: item.price,
          image: item.image,
        },
        Number(item.cartQty || item.quantity || 1)
      );
    });
    navigation.navigate('MainTabs', { screen: 'CartTab' });
  };

  const handleSendSupport = async () => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để gửi tin nhắn.');
      return;
    }
    if (!user || !supportIssue.trim()) return;
    setSendingSupport(true);
    try {
      const created = await submitSupportTicket({
        customer: user.username,
        phone: user.phone || 'Chưa cập nhật',
        issue: supportIssue.trim(),
      });
      setSupports((prev) => [...prev, created]);
      setSupportIssue('');
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Gửi tin nhắn thất bại.');
    } finally {
      setSendingSupport(false);
    }
  };

  const handleSaveProfile = async () => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để cập nhật thông tin.');
      return;
    }
    if (!user) return;
    const userId = String(user._id || user.id || '');
    if (!userId) return;

    setSavingInfo(true);
    try {
      const updated = await updateUserProfile(userId, {
        username: editUsername.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim(),
      });
      await updateUserLocal({ ...user, ...updated });
      Alert.alert('Thành công', 'Đã cập nhật thông tin tài khoản.');
    } catch (err) {
      Alert.alert('Thông báo', err instanceof Error ? err.message : 'Cập nhật thất bại.');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePassword = async () => {
    if (isOffline) {
      Alert.alert('Không có mạng', 'Vui lòng kết nối mạng để đổi mật khẩu.');
      return;
    }
    if (!user) return;
    if (newPass.length < 6) {
      Alert.alert('Mật khẩu yếu', 'Mật khẩu mới phải dài ít nhất 6 ký tự.');
      return;
    }
    if (newPass !== confirmPass) {
      Alert.alert('Không khớp', 'Mật khẩu nhập lại không khớp.');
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

  const filteredOrders = orders.filter((o) => {
    const st = (o.status || 'Chờ xử lý').toLowerCase();
    if (orderSubTab === 'cancelled') return st.includes('hủy') || st.includes('cancel');
    if (orderSubTab === 'done') return st.includes('giao') || st.includes('hoàn') || st.includes('vận chuyển');
    return !st.includes('hủy') && !st.includes('cancel') && !st.includes('hoàn');
  });

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{labels.profile.title}</Text>
          {renderSettingsButton()}
        </View>
        <OfflineNotice />
        <View style={styles.guestBox}>
          <Ionicons name="person-circle-outline" size={76} color="#0284c7" />
          <Text style={styles.guestTitle}>{labels.profile.guestTitle}</Text>
          <Text style={styles.guestSub}>
            Đăng nhập bằng tài khoản hoặc Google để theo dõi đơn hàng, đồng bộ giỏ hàng và nhận hỗ trợ trực tiếp.
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Đăng nhập</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.outlineBtn}>
            <Text style={styles.outlineBtnText}>Tạo tài khoản mới</Text>
          </TouchableOpacity>
          {renderVersionCard()}
        </View>
      </SafeAreaView>
    );
  }

  const avatarUri = user.avatar || user.image;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{labels.profile.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {renderSettingsButton()}
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Đăng xuất', 'Bạn muốn đăng xuất khỏi tài khoản này?', [
                { text: 'Hủy', style: 'cancel' },
                { text: 'Đăng xuất', style: 'destructive', onPress: () => signOut() },
              ])
            }
            style={styles.logoutBtn}
          >
            <Ionicons name="log-out-outline" size={18} color="#ef4444" />
            <Text style={styles.logoutText}>Đăng xuất</Text>
          </TouchableOpacity>
        </View>
      </View>

      <OfflineNotice />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadAccountData} colors={['#0284c7']} />
        }
      >
        {/* User Card */}
        <View style={styles.userCard}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImg} contentFit="cover" cachePolicy="memory-disk" />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitial}>
                {(user.username || user.email || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user.username}</Text>
            <Text style={styles.userEmail}>{user.email}</Text>
            <View style={styles.rolePill}>
              <Text style={styles.roleText}>
                {isAdmin ? 'Quản trị viên' : 'Khách hàng thân thiết'}
              </Text>
            </View>
          </View>
        </View>

        {/* Admin Dashboard Entry */}
        {isAdmin && (
          <TouchableOpacity onPress={() => navigation.navigate('Admin')} style={styles.adminEntryBtn}>
            <Ionicons name="settings" size={18} color="#ffffff" />
            <Text style={styles.adminEntryText}>MỞ TRANG QUẢN TRỊ (ADMIN DASHBOARD)</Text>
            <Ionicons name="chevron-forward" size={18} color="#ffffff" />
          </TouchableOpacity>
        )}

        {/* Sub-navigation Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabRow}>
          {[
            { key: 'orders' as const, label: `Đơn hàng (${orders.length})` },
            { key: 'favorites' as const, label: `Yêu thích (${favorites.length})` },
            { key: 'support' as const, label: `Hỗ trợ (${supports.length})` },
            { key: 'info' as const, label: 'Hồ sơ & MK' },
          ].map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {activeTab === 'orders' && (
          <View style={styles.section}>
            <View style={styles.subTabRow}>
              {[
                { key: 'active' as const, label: 'Đang xử lý' },
                { key: 'done' as const, label: 'Đang/Đã giao' },
                { key: 'cancelled' as const, label: 'Đã hủy' },
              ].map((st) => (
                <TouchableOpacity
                  key={st.key}
                  onPress={() => setOrderSubTab(st.key)}
                  style={[styles.subTab, orderSubTab === st.key && styles.subTabActive]}
                >
                  <Text style={[styles.subTabText, orderSubTab === st.key && styles.subTabTextActive]}>
                    {st.label}
                  </Text>
                </TouchableOpacity>
              ))}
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
              <Text style={styles.emptyText}>Không có đơn hàng nào trong mục này.</Text>
            ) : (
              filteredOrders.map((order, idx) => {
                const oid = String(order._id || order.id || idx);
                const statusLower = (order.status || 'Chờ xử lý').toLowerCase();
                const isCancelled = statusLower.includes('hủy');
                return (
                  <View key={oid} style={styles.orderCard}>
                    <View style={styles.orderHead}>
                      <Text style={styles.orderCode}>Đơn #{oid.slice(-6).toUpperCase()}</Text>
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>{order.status || 'Chờ xử lý'}</Text>
                      </View>
                    </View>
                    <Text style={styles.orderMeta}>
                      Ngày: {order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : 'Hôm nay'}
                    </Text>
                    <Text style={styles.orderMeta} numberOfLines={2}>
                      Địa chỉ: {order.shipping_address}
                    </Text>
                    <Text style={styles.orderTotal}>Tổng: {formatCurrency(order.total_money)}</Text>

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
                );
              })
            )}
          </View>
        )}

        {activeTab === 'favorites' && (
          <View style={styles.section}>
            {favorites.length === 0 ? (
              <Text style={styles.emptyText}>Chưa có sản phẩm yêu thích nào.</Text>
            ) : (
              favorites.map((item) => (
                <TouchableOpacity
                  key={getProductKey(item)}
                  onPress={() => navigation.navigate('ProductDetail', { product: item })}
                  style={styles.favCard}
                >
                  <Image source={{ uri: getProductImage(item) }} style={styles.favImg} contentFit="contain" cachePolicy="memory-disk" />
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
                <Text style={styles.supportQ}>Bạn: {s.issue}</Text>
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
                <Text style={styles.primaryBtnText}>{sendingSupport ? 'Đang gửi...' : 'Gửi tin nhắn'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {activeTab === 'info' && (
          <View style={{ gap: 14 }}>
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
                <Text style={styles.primaryBtnText}>{savingInfo ? 'Đang lưu...' : 'Lưu thông tin'}</Text>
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
                <Text style={styles.primaryBtnText}>{changingPass ? 'Đang đổi...' : 'Đổi mật khẩu'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {renderVersionCard()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#0c4a6e' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  logoutText: { color: '#ef4444', fontWeight: '700', fontSize: 13.5 },
  guestBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  guestTitle: { fontSize: 19, fontWeight: '800', color: '#0c4a6e', textAlign: 'center' },
  guestSub: { fontSize: 13.5, color: '#475569', textAlign: 'center', lineHeight: 20, marginBottom: 8 },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 15 },
  outlineBtn: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  outlineBtnText: { color: '#0284c7', fontWeight: '800', fontSize: 15 },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 28 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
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
  avatarInitial: { color: '#ffffff', fontSize: 22, fontWeight: '800' },
  userName: { fontSize: 17, fontWeight: '800', color: '#0c4a6e' },
  userEmail: { fontSize: 13, color: '#64748b', marginTop: 2 },
  rolePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 6,
  },
  roleText: { fontSize: 11, fontWeight: '700', color: '#0369a1' },
  adminEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#7c3aed',
    borderRadius: 14,
    padding: 14,
  },
  adminEntryText: { flex: 1, marginLeft: 10, color: '#ffffff', fontWeight: '800', fontSize: 13.5 },
  tabRow: { gap: 8, paddingVertical: 2 },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  tabBtnActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  tabText: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#ffffff' },
  subTabRow: { flexDirection: 'row', gap: 6 },
  subTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e0f2fe',
    alignItems: 'center',
  },
  subTabActive: { backgroundColor: '#0c4a6e' },
  subTabText: { fontSize: 12, fontWeight: '700', color: '#0369a1' },
  subTabTextActive: { color: '#ffffff' },
  section: { gap: 10 },
  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 20, fontSize: 14 },
  infoNotice: {
    backgroundColor: '#fffbeb',
    borderColor: '#fcd34d',
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
  },
  infoNoticeText: { color: '#92400e', fontSize: 13, lineHeight: 19 },
  orderCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 5,
  },
  orderHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderCode: { fontSize: 14.5, fontWeight: '800', color: '#0c4a6e' },
  statusBadge: { backgroundColor: '#e0f2fe', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999 },
  statusText: { fontSize: 11.5, fontWeight: '700', color: '#0369a1' },
  orderMeta: { fontSize: 13, color: '#475569' },
  orderTotal: { fontSize: 15, fontWeight: '800', color: '#e11d48', marginTop: 4 },
  orderActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
  },
  cancelBtnText: { color: '#ef4444', fontWeight: '700', fontSize: 12.5 },
  reorderBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#0284c7',
  },
  reorderBtnText: { color: '#ffffff', fontWeight: '700', fontSize: 12.5 },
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
  favImg: { width: 58, height: 58, borderRadius: 8, backgroundColor: '#f8fafc' },
  favName: { fontSize: 13.5, fontWeight: '700', color: '#0f172a' },
  favPrice: { fontSize: 13.5, fontWeight: '800', color: '#e11d48', marginTop: 3 },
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
  supportQ: { fontSize: 14, fontWeight: '700', color: '#0c4a6e' },
  replyBox: { backgroundColor: '#ecfdf5', padding: 10, borderRadius: 8 },
  replyText: { color: '#065f46', fontSize: 13.5, fontWeight: '600' },
  waitingText: { color: '#64748b', fontSize: 12.5, fontStyle: 'italic' },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
  cardHeading: { fontSize: 15.5, fontWeight: '800', color: '#0c4a6e' },
  label: { fontSize: 13, fontWeight: '700', color: '#0c4a6e' },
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
  versionCard: {
    width: '100%',
    marginTop: 8,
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
  newPill: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  newPillText: { color: '#dc2626', fontSize: 10.5, fontWeight: '800' },
  settingsHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f0f9ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#bae6fd',
    position: 'relative',
  },
  settingsHeaderText: { fontSize: 12, fontWeight: '700', color: '#0c4a6e' },
  settingsHeaderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    position: 'absolute',
    top: -1,
    right: -1,
  },
  versionTitle: { fontSize: 13.5, fontWeight: '800', color: '#0c4a6e' },
  versionSub: { fontSize: 11.5, color: '#64748b', marginTop: 2 },
});
