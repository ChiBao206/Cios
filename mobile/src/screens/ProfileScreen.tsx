import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  RefreshControl,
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
import type { Order } from '../types';
import { useApp } from '../context/AppContext';
import {
  fetchUserOrders,
  formatCurrency,
  getProductImage,
  getProductKey,
  updateUserProfile,
} from '../services/api';
import OfflineNotice from '../components/OfflineNotice';
import type { RootStackParamList } from '../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

export default function ProfileScreen() {
  const navigation = useNavigation<NavProp>();
  const { user, favorites, signOut, updateUserLocal, addToCart, toggleFavorite, isOffline } = useApp();

  const [activeTab, setActiveTab] = useState<'orders' | 'favorites' | 'info'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [editUsername, setEditUsername] = useState(user?.username || '');
  const [editPhone, setEditPhone] = useState(user?.phone || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [savingInfo, setSavingInfo] = useState(false);

  useEffect(() => {
    if (user) {
      setEditUsername(user.username || '');
      setEditPhone(user.phone || '');
      setEditEmail(user.email || '');
    }
  }, [user]);

  const loadOrders = useCallback(async () => {
    if (!user?.phone) {
      setOrders([]);
      return;
    }
    setLoadingOrders(true);
    try {
      const list = await fetchUserOrders(user.phone);
      setOrders(list);
    } finally {
      setLoadingOrders(false);
    }
  }, [user?.phone]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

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

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Tài khoản</Text>
        </View>
        <OfflineNotice />
        <View style={styles.guestBox}>
          <View style={styles.guestIcon}>
            <Ionicons name="person-circle-outline" size={72} color="#0284c7" />
          </View>
          <Text style={styles.guestTitle}>Chào mừng đến với CIOs Camera</Text>
          <Text style={styles.guestSub}>
            Đăng nhập để theo dõi đơn hàng, đồng bộ giỏ hàng và danh sách yêu thích của bạn.
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Đăng nhập</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.outlineBtn}>
            <Text style={styles.outlineBtnText}>Tạo tài khoản mới</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const avatarUri = user.avatar || user.image;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tài khoản</Text>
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

      <OfflineNotice />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={loadingOrders} onRefresh={loadOrders} colors={['#0284c7']} />
        }
      >
        {/* User Summary Card */}
        <View style={styles.userCard}>
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImg} />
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
                {String(user.role) === '1' ? 'Quản trị viên' : 'Khách hàng thân thiết'}
              </Text>
            </View>
          </View>
        </View>

        {/* Sub-navigation Tabs */}
        <View style={styles.tabRow}>
          {[
            { key: 'orders' as const, label: `Đơn hàng (${orders.length})` },
            { key: 'favorites' as const, label: `Yêu thích (${favorites.length})` },
            { key: 'info' as const, label: 'Thông tin' },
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
        </View>

        {activeTab === 'orders' && (
          <View style={styles.section}>
            {!user.phone ? (
              <View style={styles.infoNotice}>
                <Text style={styles.infoNoticeText}>
                  Bạn chưa cập nhật số điện thoại. Hãy sang tab "Thông tin" để thêm SĐT và xem đơn hàng.
                </Text>
              </View>
            ) : loadingOrders && orders.length === 0 ? (
              <ActivityIndicator color="#0284c7" style={{ marginVertical: 20 }} />
            ) : orders.length === 0 ? (
              <Text style={styles.emptyText}>Bạn chưa có đơn hàng nào.</Text>
            ) : (
              orders.map((order, idx) => (
                <View key={order._id || idx} style={styles.orderCard}>
                  <View style={styles.orderHead}>
                    <Text style={styles.orderCode}>
                      Đơn #{String(order._id || order.id || '').slice(-6).toUpperCase()}
                    </Text>
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusText}>{order.status || 'Chờ xử lý'}</Text>
                    </View>
                  </View>
                  <Text style={styles.orderMeta}>
                    Ngày đặt: {order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : 'Hôm nay'}
                  </Text>
                  <Text style={styles.orderMeta} numberOfLines={2}>
                    Giao tới: {order.shipping_address}
                  </Text>
                  <Text style={styles.orderTotal}>Tổng: {formatCurrency(order.total_money)}</Text>
                </View>
              ))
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
                  <Image source={{ uri: getProductImage(item) }} style={styles.favImg} resizeMode="contain" />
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

        {activeTab === 'info' && (
          <View style={styles.formCard}>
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
        )}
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
  guestIcon: { marginBottom: 4 },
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
  scrollContent: { padding: 14, gap: 14, paddingBottom: 28 },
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
  tabRow: { flexDirection: 'row', gap: 8 },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  tabText: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  tabTextActive: { color: '#ffffff' },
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
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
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
});
