import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useApp } from '../context/AppContext';
import { fetchAllOrders, fetchSettings, fetchSupports, fetchVouchers, formatCurrency } from '../services/api';
import OfflineNotice from '../components/OfflineNotice';
import { getLabels } from '../i18n/translations';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Notifications'>;

interface NotifEntry {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  title: string;
  message: string;
  date: string;
}

export default function NotificationsScreen({ navigation }: Props) {
  const { user, markNotifsRead, prefs, usedVoucherCodes } = useApp();
  const labels = getLabels(prefs.language);
  const t = labels.notifications;
  const [items, setItems] = useState<NotifEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const [orders, supports, vouchers, settings] = await Promise.all([
          user && prefs.notifyOrders ? fetchAllOrders() : Promise.resolve([]),
          user && prefs.notifySupportReplies ? fetchSupports() : Promise.resolve([]),
          prefs.notifyPromotions ? fetchVouchers() : Promise.resolve([]),
          prefs.notifyPromotions ? fetchSettings() : Promise.resolve(null),
        ]);
        const list: NotifEntry[] = [];

        if (prefs.notifyPromotions) {
          if (settings && Number(settings.saleDiscount || 0) > 0) {
            const today = new Date().getDate();
            const saleDays = String(settings.saleDays || '')
              .split(',')
              .map((d) => parseInt(d.trim(), 10))
              .filter((n) => !Number.isNaN(n));
            if (saleDays.includes(today)) {
              const startOfDay = new Date();
              startOfDay.setHours(0, 0, 0, 0);
              list.push({
                id: `promo_sale_${today}`,
                icon: 'flame',
                color: '#e11d48',
                title: t.saleDayTitle,
                message: `Giảm thêm ${settings.saleDiscount}% tự động cho mọi đơn hàng hôm nay.`,
                date: startOfDay.toISOString(),
              });
            }
          }

          const now = new Date();
          vouchers
            .filter(
              (v) =>
                v.isActive !== false &&
                !usedVoucherCodes.includes(v.code.toUpperCase()) &&
                Number(v.usedCount || 0) < Number(v.maxUsage || 9999) &&
                (!v.expireDate || new Date(v.expireDate) >= now)
            )
            .slice(0, 4)
            .forEach((v, idx) => {
              list.push({
                id: `promo_v_${v._id || idx}`,
                icon: 'ticket',
                color: '#f59e0b',
                title: `${t.voucherAvailableTitle}: ${v.code}`,
                message: `Giảm ${v.discountPercent || 0}% cho đơn từ ${formatCurrency(v.minOrderValue || 0)}.`,
                date: (v as { createdAt?: string }).createdAt || now.toISOString(),
              });
            });
        }

        if (user && prefs.notifyOrders && user.phone) {
          orders
            .filter((o) => o.customer_phone === user.phone)
            .forEach((o, idx) => {
              const code = String(o._id || o.id || idx).slice(-6).toUpperCase();
              list.push({
                id: `order_${o._id || idx}`,
                icon: 'checkmark-circle',
                color: '#10b981',
                title: 'Đặt hàng thành công',
                message: `Đơn hàng #${code} trị giá ${formatCurrency(o.total_money)} đã được ghi nhận.`,
                date: o.createdAt || new Date().toISOString(),
              });
              if (o.status === 'Đang giao hàng' || o.status === 'Đã vận chuyển') {
                list.push({
                  id: `ship_${o._id || idx}`,
                  icon: 'car',
                  color: '#0284c7',
                  title: `Cập nhật đơn hàng #${code}`,
                  message: `Trạng thái mới: ${o.status}.`,
                  date: o.updatedAt || o.createdAt || new Date().toISOString(),
                });
              }
            });
        }

        if (user && prefs.notifySupportReplies) {
          supports
            .filter(
              (s) =>
                (s.customer === user.username || (user.phone && s.phone === user.phone)) &&
                s.status === 'Đã trả lời' &&
                Boolean(s.admin_reply)
            )
            .forEach((s, idx) => {
              list.push({
                id: `support_${s._id || idx}`,
                icon: 'chatbubble-ellipses',
                color: '#8b5cf6',
                title: 'Phản hồi từ Hỗ trợ kỹ thuật',
                message: `Câu hỏi: "${s.issue}" → Trả lời: ${s.admin_reply}`,
                date: s.updatedAt || s.createdAt || new Date().toISOString(),
              });
            });
        }

        list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        setItems(list);
        await markNotifsRead();
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [markNotifsRead, prefs.notifyOrders, prefs.notifyPromotions, prefs.notifySupportReplies, t.saleDayTitle, t.voucherAvailableTitle, usedVoucherCodes, user]
  );

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#0c4a6e" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t.headerTitle}</Text>
        <View style={{ width: 34 }} />
      </View>

      <OfflineNotice />

      {!user && !prefs.notifyPromotions ? (
        <View style={styles.centerBox}>
          <Ionicons name="notifications-off-outline" size={56} color="#94a3b8" />
          <Text style={styles.emptyTitle}>{t.loginPrompt}</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.loginBtn}>
            <Text style={styles.loginBtnText}>{t.loginNow}</Text>
          </TouchableOpacity>
        </View>
      ) : loading && items.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#0284c7" />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadNotifications(true)}
              colors={['#0284c7']}
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('MainTabs', {
                  screen: item.id.startsWith('promo_') ? 'HomeTab' : 'ProfileTab',
                })
              }
              style={styles.card}
            >
              <View style={[styles.iconBox, { backgroundColor: `${item.color}18` }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.message}>{item.message}</Text>
                <Text style={styles.date}>{new Date(item.date).toLocaleString('vi-VN')}</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.centerBox}>
              <Ionicons name="notifications-outline" size={52} color="#94a3b8" />
              <Text style={styles.emptyTitle}>{t.emptyTitle}</Text>
            </View>
          }
        />
      )}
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
    paddingVertical: 11,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  backBtn: { padding: 6 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#0c4a6e' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#64748b' },
  loginBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 12,
  },
  loginBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  listContent: { padding: 14, gap: 10 },
  card: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 14.5, fontWeight: '800', color: '#0c4a6e', marginBottom: 4 },
  message: { fontSize: 13.5, color: '#334155', lineHeight: 19 },
  date: { fontSize: 11.5, color: '#94a3b8', marginTop: 6 },
});
