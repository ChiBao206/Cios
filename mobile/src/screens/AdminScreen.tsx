import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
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
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type {
  Category,
  ChatConversation,
  ChatMessage,
  Order,
  Product,
  ProjectItem,
  ReviewItem,
  StoreSettings,
  SupportTicket,
  User,
  VoucherInfo,
} from '../types';
import {
  createCategory,
  createProduct,
  createProject,
  createVoucher,
  deleteCategory,
  deleteOrder,
  deleteProduct,
  deleteProject,
  deleteUserById,
  deleteVoucher,
  fetchAdminChatDetail,
  fetchAdminChatList,
  fetchAllOrders,
  fetchAllUsers,
  fetchCategories,
  fetchProducts,
  fetchProjects,
  fetchReviews,
  fetchSettings,
  fetchSupports,
  fetchVouchers,
  formatCurrency,
  getProductImage,
  getProductKey,
  replySupportTicket,
  resolveImageUrl,
  saveSettings,
  sendAdminChatReply,
  switchChatMode,
  updateCategory,
  updateOrderStatus,
  updateProduct,
  updateUserProfile,
  updateVoucher,
} from '../services/api';
import { useApp } from '../context/AppContext';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Admin'>;

type AdminTab =
  | 'overview'
  | 'chat'
  | 'orders'
  | 'products'
  | 'categories'
  | 'projects'
  | 'vouchers'
  | 'customers'
  | 'support'
  | 'reviews'
  | 'settings';

const TABS: Array<{ key: AdminTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'overview', label: 'Tổng quan', icon: 'grid-outline' },
  { key: 'chat', label: 'Chat AI', icon: 'chatbubble-ellipses-outline' },
  { key: 'orders', label: 'Đơn hàng', icon: 'receipt-outline' },
  { key: 'products', label: 'Sản phẩm', icon: 'cube-outline' },
  { key: 'categories', label: 'Danh mục', icon: 'pricetags-outline' },
  { key: 'projects', label: 'Dự án', icon: 'construct-outline' },
  { key: 'vouchers', label: 'Voucher', icon: 'ticket-outline' },
  { key: 'customers', label: 'Khách hàng', icon: 'people-outline' },
  { key: 'support', label: 'Hỗ trợ', icon: 'chatbubbles-outline' },
  { key: 'reviews', label: 'Đánh giá', icon: 'star-outline' },
  { key: 'settings', label: 'Cài đặt', icon: 'settings-outline' },
];

const ORDER_STATUSES = ['Chờ xử lý', 'Đang giao hàng', 'Đã vận chuyển', 'Đã hoàn thành', 'Đã hủy'];

function getStatusBadgeStyle(status?: string) {
  const lower = (status || '').toLowerCase();
  if (lower.includes('hoàn thành')) return { bg: '#ecfdf5', text: '#047857' };
  if (lower.includes('hủy')) return { bg: '#fef2f2', text: '#dc2626' };
  if (lower.includes('đang giao') || lower.includes('vận chuyển')) return { bg: '#dbeafe', text: '#1d4ed8' };
  return { bg: '#e0f2fe', text: '#0284c7' };
}

export default function AdminScreen({ navigation }: Props) {
  const { user, signOut } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [vouchers, setVouchers] = useState<VoucherInfo[]>([]);
  const [supports, setSupports] = useState<SupportTicket[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [chatConversations, setChatConversations] = useState<ChatConversation[]>([]);
  const [chatUnreadTotal, setChatUnreadTotal] = useState(0);
  const [selectedChatConv, setSelectedChatConv] = useState<ChatConversation | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatReplyInput, setChatReplyInput] = useState('');
  const [sendingChatReply, setSendingChatReply] = useState(false);
  const [settings, setSettings] = useState<StoreSettings>({
    saleDays: '1, 11, 15',
    saleDiscount: 5,
    feeHCM: 30000,
    feeSouth: 50000,
    feeOther: 80000,
  });

  // Search & filter state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [productSearch, setProductSearch] = useState('');
  const [customerSearch, setCustomerSearch] = useState('');

  // Modals & forms
  const [newCatName, setNewCatName] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  const [prodModal, setProdModal] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [prodForm, setProdForm] = useState({
    name: '',
    price: '',
    old_price: '',
    quantity: '20',
    category_id: '13',
    category: 'Wifi',
    image: '/uploads/32.jpg',
    description: '',
  });

  const [voucherForm, setVoucherForm] = useState({
    code: '',
    discountPercent: '10',
    minOrderValue: '500000',
    maxUsage: '50',
  });

  const [projectForm, setProjectForm] = useState({
    title: '',
    description: '',
    detailLine: '',
    image: '/uploads/oocl1.JPG',
  });

  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});

  const isAdmin =
    Boolean(user) &&
    (String(user?.role) === '1' || String(user?.role || '').toLowerCase() === 'admin');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, oRes, uRes, prRes, vRes, sRes, rRes, setRes, chatRes] = await Promise.all([
        fetchProducts(true),
        fetchCategories(),
        fetchAllOrders(),
        fetchAllUsers().catch(() => []),
        fetchProjects(),
        fetchVouchers(),
        fetchSupports(),
        fetchReviews(),
        fetchSettings(),
        fetchAdminChatList().catch(() => ({ conversations: [], totalUnread: 0 })),
      ]);
      setProducts(pRes.data || []);
      setCategories(cRes.data || []);
      setOrders(oRes || []);
      setUsers(uRes || []);
      setProjects(prRes.data || []);
      setVouchers(vRes || []);
      setSupports(sRes || []);
      setReviews(rRes || []);
      setChatConversations(chatRes.conversations || []);
      setChatUnreadTotal(chatRes.totalUnread || 0);
      if (setRes) setSettings(setRes);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openAdminChatRoom = useCallback(async (conv: ChatConversation) => {
    if (!conv._id) return;
    setSelectedChatConv(conv);
    const detail = await fetchAdminChatDetail(conv._id);
    if (detail.conversation) setSelectedChatConv(detail.conversation);
    setChatMessages(detail.messages);
    const list = await fetchAdminChatList().catch(() => ({ conversations: [], totalUnread: 0 }));
    setChatConversations(list.conversations);
    setChatUnreadTotal(list.totalUnread);
  }, []);

  useEffect(() => {
    if (activeTab !== 'chat') return;
    const timer = setInterval(async () => {
      const list = await fetchAdminChatList().catch(() => null);
      if (list) {
        setChatConversations(list.conversations);
        setChatUnreadTotal(list.totalUnread);
      }
      if (selectedChatConv?._id) {
        const detail = await fetchAdminChatDetail(selectedChatConv._id).catch(() => null);
        if (detail?.conversation) setSelectedChatConv(detail.conversation);
        if (detail?.messages) setChatMessages(detail.messages);
      }
    }, 4000);
    return () => clearInterval(timer);
  }, [activeTab, selectedChatConv?._id]);

  const metrics = useMemo(() => {
    let validOrders = 0;
    let pendingOrders = 0;
    let shippingOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;
    let revenue = 0;

    orders.forEach((o) => {
      const st = (o.status || 'Chờ xử lý').toLowerCase();
      if (st.includes('hủy')) {
        cancelledOrders += 1;
      } else {
        validOrders += 1;
        revenue += Number(o.total_money || 0);
        if (st.includes('hoàn thành')) completedOrders += 1;
        else if (st.includes('đang giao') || st.includes('vận chuyển')) shippingOrders += 1;
        else pendingOrders += 1;
      }
    });

    const lowStock = products.filter((p) => Number(p.quantity ?? p.stock ?? 0) <= 5).length;
    const pendingSupport = supports.filter((s) => s.status !== 'Đã trả lời' && !s.admin_reply).length;
    const avgOrder = validOrders > 0 ? Math.round(revenue / validOrders) : 0;

    return {
      revenue,
      validOrders,
      pendingOrders,
      shippingOrders,
      completedOrders,
      cancelledOrders,
      lowStock,
      pendingSupport,
      avgOrder,
    };
  }, [orders, products, supports]);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '0.0';
    const sum = reviews.reduce((a, b) => a + Number(b.rating || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const topProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0))
      .slice(0, 5);
  }, [products]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const oid = String(o._id || o.id || '').toLowerCase();
      const matchSearch =
        !q ||
        oid.includes(q) ||
        (o.customer_name || '').toLowerCase().includes(q) ||
        (o.customer_phone || '').toLowerCase().includes(q);
      const matchStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      return matchSearch && matchStatus;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [products, productSearch]);

  const filteredUsers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        (u.username || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q)
    );
  }, [users, customerSearch]);

  if (!isAdmin) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.centerBox}>
          <Ionicons name="lock-closed-outline" size={54} color="#ef4444" />
          <Text style={styles.deniedTitle}>Chỉ dành cho Quản trị viên</Text>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.primaryBtn}>
            <Text style={styles.primaryBtnText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleSaveProduct = async () => {
    if (!prodForm.name.trim() || !prodForm.price.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập Tên và Giá sản phẩm.');
      return;
    }
    const payload: Partial<Product> = {
      name: prodForm.name.trim(),
      price: Number(prodForm.price) || 0,
      old_price: Number(prodForm.old_price) || 0,
      quantity: Number(prodForm.quantity) || 0,
      category_id: prodForm.category_id,
      category: prodForm.category,
      image: prodForm.image.trim() || '/uploads/32.jpg',
      description: prodForm.description.trim(),
    };
    try {
      if (editingProdId) await updateProduct(editingProdId, payload);
      else await createProduct(payload);
      setProdModal(false);
      setEditingProdId(null);
      await loadAll();
      Alert.alert('Thành công', editingProdId ? 'Đã cập nhật sản phẩm.' : 'Đã thêm sản phẩm mới.');
    } catch (err) {
      Alert.alert('Lỗi', err instanceof Error ? err.message : 'Thao tác thất bại.');
    }
  };

  const handleSaveCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      if (editingCat) {
        await updateCategory(String(editingCat._id || editingCat.id), newCatName.trim());
        setEditingCat(null);
      } else {
        await createCategory(newCatName.trim());
      }
      setNewCatName('');
      await loadAll();
    } catch (err) {
      Alert.alert('Lỗi', err instanceof Error ? err.message : 'Thao tác thất bại.');
    }
  };

  const handleCreateVoucher = async () => {
    if (!voucherForm.code.trim()) {
      Alert.alert('Thiếu mã', 'Vui lòng nhập mã giảm giá.');
      return;
    }
    try {
      await createVoucher({
        code: voucherForm.code.trim().toUpperCase(),
        discountPercent: Number(voucherForm.discountPercent) || 10,
        minOrderValue: Number(voucherForm.minOrderValue) || 0,
        maxUsage: Number(voucherForm.maxUsage) || 50,
        usedCount: 0,
        isActive: true,
        expireDate: new Date(Date.now() + 30 * 86400000).toISOString(),
      });
      setVoucherForm({ code: '', discountPercent: '10', minOrderValue: '500000', maxUsage: '50' });
      await loadAll();
      Alert.alert('Thành công', 'Đã tạo mã giảm giá mới.');
    } catch (err) {
      Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể tạo mã.');
    }
  };

  const handleCreateProject = async () => {
    if (!projectForm.title.trim() || !projectForm.description.trim()) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập Tiêu đề và Mô tả dự án.');
      return;
    }
    try {
      await createProject({
        title: projectForm.title.trim(),
        description: projectForm.description.trim(),
        details: projectForm.detailLine
          ? projectForm.detailLine.split('\n').map((s) => s.trim()).filter(Boolean)
          : ['Thi công hoàn thiện hệ thống camera an ninh & mạng chuyên dụng.'],
        images: [projectForm.image.trim() || '/uploads/oocl1.JPG'],
      });
      setProjectForm({ title: '', description: '', detailLine: '', image: '/uploads/oocl1.JPG' });
      await loadAll();
      Alert.alert('Thành công', 'Đã thêm dự án mới.');
    } catch (err) {
      Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể thêm dự án.');
    }
  };

  const handleSaveSettings = async () => {
    try {
      await saveSettings({
        saleDays: settings.saleDays || '1, 11, 15',
        saleDiscount: Number(settings.saleDiscount) || 0,
        feeHCM: Number(settings.feeHCM) || 0,
        feeSouth: Number(settings.feeSouth) || 0,
        feeOther: Number(settings.feeOther) || 0,
      });
      Alert.alert('Thành công', 'Đã lưu cài đặt hệ thống.');
    } catch (err) {
      Alert.alert('Lỗi', err instanceof Error ? err.message : 'Không thể lưu cài đặt.');
    }
  };

  const maxSold = Math.max(1, Number(topProducts[0]?.sold || 1));

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* TikTok / Shopee Seller Center Dark Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={21} color="#ffffff" />
        </TouchableOpacity>

        <View style={styles.topCenter}>
          <View style={styles.sellerLogo}>
            <Ionicons name="storefront" size={14} color="#ffffff" />
          </View>
          <Text style={styles.topTitle}>CIOs Seller Center</Text>
          <View style={styles.liveChip}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        </View>

        <View style={styles.topActions}>
          <TouchableOpacity onPress={loadAll} style={styles.iconBtn}>
            <Ionicons name="refresh" size={19} color="#cbd5e1" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Đăng xuất', 'Đăng xuất tài khoản Admin?', [
                { text: 'Hủy', style: 'cancel' },
                {
                  text: 'Đăng xuất',
                  style: 'destructive',
                  onPress: async () => {
                    await signOut();
                    navigation.replace('MainTabs', { screen: 'HomeTab' });
                  },
                },
              ])
            }
            style={styles.iconBtn}
          >
            <Ionicons name="log-out-outline" size={20} color="#fca5a5" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Shopee Seller Underlined Horizontal Tab Menu */}
      <View style={styles.tabsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {TABS.map((t) => {
            const active = activeTab === t.key;
            const badgeNum =
              t.key === 'chat'
                ? chatUnreadTotal
                : t.key === 'orders'
                  ? metrics.pendingOrders
                  : t.key === 'support'
                    ? metrics.pendingSupport
                    : 0;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                style={[styles.tabItem, active && styles.tabItemActive]}
              >
                <Ionicons name={t.icon} size={15} color={active ? '#0284c7' : '#64748b'} />
                <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{t.label}</Text>
                {badgeNum > 0 && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>{badgeNum}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAll} colors={['#0284c7']} />}
        >
          {loading && products.length === 0 ? (
            <ActivityIndicator size="large" color="#0284c7" style={{ marginTop: 30 }} />
          ) : null}

          {/* 1. OVERVIEW SELLER DASHBOARD */}
          {activeTab === 'overview' && (
            <View style={{ gap: 12 }}>
              {/* Hero Revenue Card */}
              <View style={styles.revenueHero}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowCenter}>
                    <Ionicons name="trending-up" size={16} color="#10b981" />
                    <Text style={styles.revenueTag}>DOANH THU TẠM TÍNH</Text>
                  </View>
                  <Text style={styles.revenueCountPill}>{metrics.validOrders} đơn hợp lệ</Text>
                </View>

                <Text style={styles.revenueAmount}>{formatCurrency(metrics.revenue)}</Text>

                <View style={styles.revenueSubRow}>
                  <View style={styles.revenueSubItem}>
                    <Text style={styles.revenueSubLabel}>Hoàn thành</Text>
                    <Text style={styles.revenueSubVal}>{metrics.completedOrders} đơn</Text>
                  </View>
                  <View style={styles.revenueSubDivider} />
                  <View style={styles.revenueSubItem}>
                    <Text style={styles.revenueSubLabel}>TB / đơn</Text>
                    <Text style={styles.revenueSubVal}>{formatCurrency(metrics.avgOrder)}</Text>
                  </View>
                  <View style={styles.revenueSubDivider} />
                  <View style={styles.revenueSubItem}>
                    <Text style={styles.revenueSubLabel}>Đánh giá shop</Text>
                    <Text style={[styles.revenueSubVal, { color: '#fde047' }]}>{avgRating} ★</Text>
                  </View>
                </View>
              </View>

              {/* Việc cần làm ngay (Shopee Seller To-Do Grid) */}
              <View style={styles.sectionCard}>
                <View style={styles.rowBetween}>
                  <Text style={styles.sectionHeaderTitle}>Việc cần làm ngay</Text>
                  <Text style={styles.sectionHint}>Chạm để xử lý nhanh</Text>
                </View>
                <View style={styles.todoRow}>
                  <TouchableOpacity
                    onPress={() => {
                      setOrderStatusFilter('Chờ xử lý');
                      setActiveTab('orders');
                    }}
                    style={styles.todoTile}
                  >
                    <Text style={[styles.todoNum, { color: '#0284c7' }]}>{metrics.pendingOrders}</Text>
                    <Text style={styles.todoLabel} numberOfLines={2}>
                      Chờ xác nhận
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      setOrderStatusFilter('Đang giao hàng');
                      setActiveTab('orders');
                    }}
                    style={styles.todoTile}
                  >
                    <Text style={[styles.todoNum, { color: '#0ea5e9' }]}>{metrics.shippingOrders}</Text>
                    <Text style={styles.todoLabel} numberOfLines={2}>
                      Đang giao
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setActiveTab('support')} style={styles.todoTile}>
                    <Text style={[styles.todoNum, { color: '#ef4444' }]}>{metrics.pendingSupport}</Text>
                    <Text style={styles.todoLabel} numberOfLines={2}>
                      Hỗ trợ chờ
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setActiveTab('products')} style={styles.todoTile}>
                    <Text style={[styles.todoNum, { color: '#f59e0b' }]}>{metrics.lowStock}</Text>
                    <Text style={styles.todoLabel} numberOfLines={2}>
                      Sắp hết hàng
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* 2x2 KPI Summary Grid */}
              <View style={styles.kpiGrid}>
                <TouchableOpacity onPress={() => setActiveTab('orders')} style={styles.kpiCard}>
                  <View style={[styles.kpiIconBox, { backgroundColor: '#e0f2fe' }]}>
                    <Ionicons name="receipt" size={18} color="#0284c7" />
                  </View>
                  <Text style={styles.kpiVal}>{orders.length}</Text>
                  <Text style={styles.kpiLabel}>Tổng đơn hàng</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setActiveTab('products')} style={styles.kpiCard}>
                  <View style={[styles.kpiIconBox, { backgroundColor: '#f5f3ff' }]}>
                    <Ionicons name="cube" size={18} color="#7c3aed" />
                  </View>
                  <Text style={styles.kpiVal}>{products.length}</Text>
                  <Text style={styles.kpiLabel}>Sản phẩm kho</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setActiveTab('customers')} style={styles.kpiCard}>
                  <View style={[styles.kpiIconBox, { backgroundColor: '#fffbeb' }]}>
                    <Ionicons name="people" size={18} color="#d97706" />
                  </View>
                  <Text style={styles.kpiVal}>{users.length}</Text>
                  <Text style={styles.kpiLabel}>Khách hàng</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={() => setActiveTab('vouchers')} style={styles.kpiCard}>
                  <View style={[styles.kpiIconBox, { backgroundColor: '#fef2f2' }]}>
                    <Ionicons name="ticket" size={18} color="#ef4444" />
                  </View>
                  <Text style={styles.kpiVal}>{vouchers.length}</Text>
                  <Text style={styles.kpiLabel}>Mã khuyến mãi</Text>
                </TouchableOpacity>
              </View>

              {/* Order Status Breakdown Bar */}
              {orders.length > 0 && (
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionHeaderTitle}>Tỷ lệ trạng thái đơn hàng</Text>
                  <View style={styles.progressTrack}>
                    {metrics.pendingOrders > 0 && (
                      <View style={{ flex: metrics.pendingOrders, backgroundColor: '#0284c7' }} />
                    )}
                    {metrics.shippingOrders > 0 && (
                      <View style={{ flex: metrics.shippingOrders, backgroundColor: '#38bdf8' }} />
                    )}
                    {metrics.completedOrders > 0 && (
                      <View style={{ flex: metrics.completedOrders, backgroundColor: '#10b981' }} />
                    )}
                    {metrics.cancelledOrders > 0 && (
                      <View style={{ flex: metrics.cancelledOrders, backgroundColor: '#94a3b8' }} />
                    )}
                  </View>
                  <View style={styles.legendRow}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: '#0284c7' }]} />
                      <Text style={styles.legendText}>Chờ ({metrics.pendingOrders})</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: '#38bdf8' }]} />
                      <Text style={styles.legendText}>Giao ({metrics.shippingOrders})</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: '#10b981' }]} />
                      <Text style={styles.legendText}>Xong ({metrics.completedOrders})</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: '#94a3b8' }]} />
                      <Text style={styles.legendText}>Hủy ({metrics.cancelledOrders})</Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Top Bán Chạy Progress Bars */}
              {topProducts.length > 0 && (
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionHeaderTitle}>Top sản phẩm bán chạy</Text>
                  <View style={{ gap: 10 }}>
                    {topProducts.map((p, idx) => {
                      const sold = Number(p.sold || 0);
                      const pct = Math.max(8, Math.round((sold / maxSold) * 100));
                      return (
                        <View key={`top-${getProductKey(p)}`} style={styles.topProdRow}>
                          <Text style={styles.topProdRank}>#{idx + 1}</Text>
                          <Image
                            source={{ uri: getProductImage(p) }}
                            style={styles.topProdImg}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                          />
                          <View style={{ flex: 1, gap: 4 }}>
                            <View style={styles.rowBetween}>
                              <Text style={styles.topProdName} numberOfLines={1}>
                                {p.name}
                              </Text>
                              <Text style={styles.topProdSold}>Đã bán {sold}</Text>
                            </View>
                            <View style={styles.topBarTrack}>
                              <View style={[styles.topBarFill, { width: `${pct}%` }]} />
                            </View>
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}
            </View>
          )}

          {/* 1B. LIVE AI & SELLER CHAT INBOX */}
          {activeTab === 'chat' && (
            <View style={{ gap: 10 }}>
              {!selectedChatConv ? (
                <>
                  <View style={styles.sectionCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.sectionHeaderTitle}>
                        Hộp thư Chat AI &amp; Khách ({chatConversations.length})
                      </Text>
                      <TouchableOpacity
                        onPress={async () => {
                          const list = await fetchAdminChatList();
                          setChatConversations(list.conversations);
                          setChatUnreadTotal(list.totalUnread);
                        }}
                        style={styles.editBtn}
                      >
                        <Ionicons name="refresh" size={14} color="#0284c7" />
                        <Text style={styles.editBtnText}>Làm mới</Text>
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.meta}>
                      Chạm vào khách hàng để xem nội dung AI đã tư vấn hoặc tiếp nhận trả lời trực tiếp.
                    </Text>
                  </View>

                  {chatConversations.length === 0 ? (
                    <View style={styles.card}>
                      <Text style={styles.meta}>Chưa có khách hàng nào nhắn vào Chatbox AI.</Text>
                    </View>
                  ) : (
                    chatConversations.map((c, idx) => {
                      const unread = Number(c.unreadAdmin || 0);
                      return (
                        <TouchableOpacity
                          key={c._id || idx}
                          onPress={() => openAdminChatRoom(c)}
                          style={[
                            styles.card,
                            unread > 0 && { borderColor: '#0284c7', borderLeftWidth: 4 },
                          ]}
                        >
                          <View style={styles.rowBetween}>
                            <View style={styles.rowCenter}>
                              <View style={[styles.userAvatar, { backgroundColor: '#0284c7' }]}>
                                <Text style={styles.userAvatarText}>
                                  {(c.customerName || 'K').charAt(0).toUpperCase()}
                                </Text>
                              </View>
                              <View>
                                <Text style={styles.cardTitle}>{c.customerName || 'Khách hàng'}</Text>
                                <Text style={styles.meta}>
                                  {c.customerPhone || c.customerEmail || c.sessionKey}
                                </Text>
                              </View>
                            </View>
                            <View style={styles.rowCenter}>
                              <View
                                style={[
                                  styles.statusBadge,
                                  { backgroundColor: c.mode === 'human' ? '#fef2f2' : '#e0f2fe' },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.statusBadgeText,
                                    { color: c.mode === 'human' ? '#dc2626' : '#0284c7' },
                                  ]}
                                >
                                  {c.mode === 'human' ? 'Cần Shop' : 'AI trực'}
                                </Text>
                              </View>
                              {unread > 0 && (
                                <View style={styles.tabBadge}>
                                  <Text style={styles.tabBadgeText}>{unread}</Text>
                                </View>
                              )}
                            </View>
                          </View>
                          <Text style={styles.meta} numberOfLines={2}>
                            {c.lastMessage || 'Bắt đầu cuộc trò chuyện'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </>
              ) : (
                <View style={styles.card}>
                  <View style={styles.rowBetween}>
                    <TouchableOpacity
                      onPress={() => setSelectedChatConv(null)}
                      style={styles.rowCenter}
                    >
                      <Ionicons name="arrow-back" size={18} color="#0c4a6e" />
                      <Text style={styles.cardTitle}>
                        {selectedChatConv.customerName || 'Khách hàng'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={async () => {
                        if (!selectedChatConv._id) return;
                        const nextMode = selectedChatConv.mode === 'ai' ? 'human' : 'ai';
                        const res = await switchChatMode({
                          conversationId: selectedChatConv._id,
                          mode: nextMode,
                        });
                        setSelectedChatConv(res.conversation);
                        setChatMessages(res.messages);
                      }}
                      style={styles.editBtn}
                    >
                      <Text style={styles.editBtnText}>
                        {selectedChatConv.mode === 'ai' ? 'Tiếp nhận (Tắt AI)' : 'Bật lại AI'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={{ gap: 8, paddingVertical: 6 }}>
                    {chatMessages.map((m, i) => {
                      const isShop = m.sender === 'admin' || m.sender === 'ai';
                      if (m.sender === 'system') {
                        return (
                          <Text
                            key={m._id || i}
                            style={{
                              fontSize: 11,
                              color: '#0369a1',
                              textAlign: 'center',
                              backgroundColor: '#e0f2fe',
                              paddingVertical: 4,
                              paddingHorizontal: 10,
                              borderRadius: 999,
                            }}
                          >
                            {m.text}
                          </Text>
                        );
                      }
                      return (
                        <View
                          key={m._id || i}
                          style={{
                            alignSelf: isShop ? 'flex-end' : 'flex-start',
                            maxWidth: '86%',
                            backgroundColor:
                              m.sender === 'admin'
                                ? '#0284c7'
                                : m.sender === 'ai'
                                  ? '#e0f2fe'
                                  : '#f1f5f9',
                            padding: 10,
                            borderRadius: 12,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10,
                              fontWeight: '800',
                              color: m.sender === 'admin' ? '#e0f2fe' : '#0c4a6e',
                              marginBottom: 2,
                            }}
                          >
                            {m.sender === 'admin'
                              ? 'Shop CIOs (Bạn)'
                              : m.sender === 'ai'
                                ? 'Trợ lý AI CIOs'
                                : selectedChatConv.customerName || 'Khách'}
                          </Text>
                          <Text
                            style={{
                              fontSize: 13,
                              color: m.sender === 'admin' ? '#ffffff' : '#0f172a',
                              lineHeight: 18,
                            }}
                          >
                            {m.text}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.rowGap}>
                    <TextInput
                      value={chatReplyInput}
                      onChangeText={setChatReplyInput}
                      placeholder="Nhập trả lời trực tiếp cho khách..."
                      placeholderTextColor="#94a3b8"
                      style={[styles.input, { flex: 1, marginBottom: 0 }]}
                    />
                    <TouchableOpacity
                      disabled={sendingChatReply || !chatReplyInput.trim()}
                      onPress={async () => {
                        if (!selectedChatConv._id || !chatReplyInput.trim()) return;
                        setSendingChatReply(true);
                        try {
                          const res = await sendAdminChatReply(
                            selectedChatConv._id,
                            chatReplyInput.trim()
                          );
                          if (res.conversation) setSelectedChatConv(res.conversation);
                          setChatMessages(res.messages);
                          setChatReplyInput('');
                        } catch (err) {
                          Alert.alert('Lỗi', err instanceof Error ? err.message : 'Gửi thất bại.');
                        } finally {
                          setSendingChatReply(false);
                        }
                      }}
                      style={styles.inlineSaveBtn}
                    >
                      <Text style={styles.inlineSaveText}>Gửi</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* 2. ORDERS */}
          {activeTab === 'orders' && (
            <View style={{ gap: 10 }}>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={16} color="#94a3b8" />
                <TextInput
                  value={orderSearch}
                  onChangeText={setOrderSearch}
                  placeholder="Tìm mã đơn, tên khách, SĐT..."
                  placeholderTextColor="#94a3b8"
                  style={styles.searchInput}
                />
                {orderSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setOrderSearch('')}>
                    <Ionicons name="close-circle" size={16} color="#94a3b8" />
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                {['all', ...ORDER_STATUSES].map((st) => {
                  const active = orderStatusFilter === st;
                  return (
                    <TouchableOpacity
                      key={st}
                      onPress={() => setOrderStatusFilter(st)}
                      style={[styles.filterChip, active && styles.filterChipActive]}
                    >
                      <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                        {st === 'all' ? `Tất cả (${orders.length})` : st}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {filteredOrders.map((order, idx) => {
                const oid = String(order._id || order.id || idx);
                const firstItem = order.items?.[0];
                const badge = getStatusBadgeStyle(order.status);
                return (
                  <View key={oid} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <View style={styles.rowCenter}>
                        <View style={styles.orderTag}>
                          <Text style={styles.orderTagText}>#{oid.slice(-6).toUpperCase()}</Text>
                        </View>
                        <Text style={styles.cardTitle}>{order.customer_name}</Text>
                      </View>
                      <View style={styles.rowCenter}>
                        <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                          <Text style={[styles.statusBadgeText, { color: badge.text }]}>
                            {order.status || 'Chờ xử lý'}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() =>
                            Alert.alert('Xóa đơn', 'Xác nhận xóa đơn hàng này?', [
                              { text: 'Hủy', style: 'cancel' },
                              {
                                text: 'Xóa',
                                style: 'destructive',
                                onPress: async () => {
                                  await deleteOrder(oid);
                                  loadAll();
                                },
                              },
                            ])
                          }
                          style={{ paddingLeft: 6 }}
                        >
                          <Ionicons name="trash-outline" size={17} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {firstItem && (
                      <View style={styles.orderItemPreview}>
                        <Image
                          source={{ uri: resolveImageUrl(firstItem.image) }}
                          style={styles.orderItemThumb}
                          contentFit="cover"
                          cachePolicy="memory-disk"
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={styles.orderItemName} numberOfLines={1}>
                            {firstItem.name}
                          </Text>
                          <Text style={styles.meta}>
                            {(order.items?.length || 1) > 1
                              ? `+${(order.items?.length || 1) - 1} sản phẩm khác • `
                              : ''}
                            SĐT: {order.customer_phone}
                          </Text>
                        </View>
                      </View>
                    )}

                    {!firstItem && <Text style={styles.meta}>SĐT: {order.customer_phone}</Text>}
                    <Text style={styles.meta} numberOfLines={2}>
                      Địa chỉ: {order.shipping_address}
                    </Text>

                    <View style={styles.rowBetween}>
                      <Text style={styles.meta}>Tổng thanh toán:</Text>
                      <Text style={styles.priceText}>{formatCurrency(order.total_money)}</Text>
                    </View>

                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 6, marginTop: 4 }}
                    >
                      {ORDER_STATUSES.map((st) => {
                        const active = order.status === st;
                        return (
                          <TouchableOpacity
                            key={st}
                            onPress={async () => {
                              await updateOrderStatus(oid, st);
                              loadAll();
                            }}
                            style={[styles.miniChip, active && styles.miniChipActive]}
                          >
                            <Text style={[styles.miniChipText, active && styles.miniChipTextActive]}>
                              {st}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                );
              })}
            </View>
          )}

          {/* 3. PRODUCTS */}
          {activeTab === 'products' && (
            <View style={{ gap: 10 }}>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={16} color="#94a3b8" />
                <TextInput
                  value={productSearch}
                  onChangeText={setProductSearch}
                  placeholder="Tìm sản phẩm trong kho..."
                  placeholderTextColor="#94a3b8"
                  style={styles.searchInput}
                />
                {productSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setProductSearch('')}>
                    <Ionicons name="close-circle" size={16} color="#94a3b8" />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                onPress={() => {
                  setEditingProdId(null);
                  setProdForm({
                    name: '',
                    price: '',
                    old_price: '',
                    quantity: '20',
                    category_id: String(categories[0]?.id || '13'),
                    category: categories[0]?.name || 'Wifi',
                    image: '/uploads/32.jpg',
                    description: '',
                  });
                  setProdModal(true);
                }}
                style={styles.addBtn}
              >
                <Ionicons name="add-circle" size={18} color="#ffffff" />
                <Text style={styles.addBtnText}>Thêm sản phẩm mới</Text>
              </TouchableOpacity>

              {filteredProducts.map((p, idx) => {
                const pid = String(p._id || p.id || idx);
                const stock = Number(p.quantity ?? p.stock ?? 0);
                return (
                  <View key={pid} style={styles.productRowCard}>
                    <Image
                      source={{ uri: getProductImage(p) }}
                      style={styles.prodThumb}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                    />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.cardTitle} numberOfLines={2}>
                        {p.name}
                      </Text>
                      <View style={styles.rowCenter}>
                        <Text style={styles.priceText}>{formatCurrency(p.price)}</Text>
                        {Number(p.old_price || 0) > Number(p.price || 0) && (
                          <Text style={styles.oldPrice}>{formatCurrency(p.old_price)}</Text>
                        )}
                      </View>
                      <View style={styles.rowBetween}>
                        <View style={styles.rowCenter}>
                          <View style={[styles.stockPill, stock <= 5 && styles.stockPillLow]}>
                            <Text style={[styles.stockText, stock <= 5 && styles.stockTextLow]}>
                              Kho: {stock}
                            </Text>
                          </View>
                          <Text style={styles.meta}>Đã bán: {p.sold || 0}</Text>
                        </View>
                        <View style={styles.rowGap}>
                          <TouchableOpacity
                            onPress={() => {
                              setEditingProdId(pid);
                              setProdForm({
                                name: p.name || '',
                                price: String(p.price || ''),
                                old_price: String(p.old_price || ''),
                                quantity: String(p.quantity ?? p.stock ?? 0),
                                category_id: String(p.category_id || '13'),
                                category: p.category || 'Wifi',
                                image: p.image || '/uploads/32.jpg',
                                description: p.description || '',
                              });
                              setProdModal(true);
                            }}
                            style={styles.editBtn}
                          >
                            <Ionicons name="create-outline" size={14} color="#0284c7" />
                            <Text style={styles.editBtnText}>Sửa</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() =>
                              Alert.alert('Xóa sản phẩm', `Xóa "${p.name}"?`, [
                                { text: 'Hủy', style: 'cancel' },
                                {
                                  text: 'Xóa',
                                  style: 'destructive',
                                  onPress: async () => {
                                    await deleteProduct(pid);
                                    loadAll();
                                  },
                                },
                              ])
                            }
                            style={styles.delBtn}
                          >
                            <Ionicons name="trash-outline" size={14} color="#ef4444" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* 4. CATEGORIES */}
          {activeTab === 'categories' && (
            <View style={{ gap: 10 }}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  {editingCat ? 'Sửa danh mục' : 'Thêm danh mục mới'}
                </Text>
                <View style={styles.rowGap}>
                  <TextInput
                    value={newCatName}
                    onChangeText={setNewCatName}
                    placeholder="Tên danh mục..."
                    placeholderTextColor="#94a3b8"
                    style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  />
                  <TouchableOpacity onPress={handleSaveCategory} style={styles.inlineSaveBtn}>
                    <Text style={styles.inlineSaveText}>{editingCat ? 'Lưu' : 'Thêm'}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {categories.map((cat, idx) => {
                const cid = String(cat._id || cat.id || idx);
                return (
                  <View key={cid} style={[styles.card, styles.rowBetween]}>
                    <View style={styles.rowCenter}>
                      <View style={styles.catDot} />
                      <Text style={styles.cardTitle}>{cat.name}</Text>
                    </View>
                    <View style={styles.rowGap}>
                      <TouchableOpacity
                        onPress={() => {
                          setEditingCat(cat);
                          setNewCatName(cat.name);
                        }}
                        style={styles.editBtn}
                      >
                        <Text style={styles.editBtnText}>Sửa</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={async () => {
                          await deleteCategory(cid);
                          loadAll();
                        }}
                        style={styles.delBtn}
                      >
                        <Text style={styles.delBtnText}>Xóa</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {/* 5. PROJECTS */}
          {activeTab === 'projects' && (
            <View style={{ gap: 10 }}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Thêm dự án thi công mới</Text>
                <TextInput
                  value={projectForm.title}
                  onChangeText={(t) => setProjectForm({ ...projectForm, title: t })}
                  placeholder="Tiêu đề dự án"
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                />
                <TextInput
                  value={projectForm.description}
                  onChangeText={(t) => setProjectForm({ ...projectForm, description: t })}
                  placeholder="Mô tả ngắn"
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                />
                <TextInput
                  value={projectForm.detailLine}
                  onChangeText={(t) => setProjectForm({ ...projectForm, detailLine: t })}
                  placeholder="Chi tiết triển khai (mỗi dòng 1 ý)"
                  placeholderTextColor="#94a3b8"
                  multiline
                  style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
                />
                <TouchableOpacity onPress={handleCreateProject} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Thêm dự án</Text>
                </TouchableOpacity>
              </View>

              {projects.map((pr, idx) => (
                <View key={pr._id || idx} style={styles.productRowCard}>
                  <Image
                    source={{ uri: resolveImageUrl(pr.images?.[0]) }}
                    style={styles.prodThumb}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                  />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cardTitle, { flex: 1 }]}>{pr.title}</Text>
                      {pr._id && (
                        <TouchableOpacity
                          onPress={async () => {
                            await deleteProject(pr._id!);
                            loadAll();
                          }}
                        >
                          <Ionicons name="trash-outline" size={18} color="#ef4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                    <Text style={styles.meta} numberOfLines={3}>
                      {pr.description}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* 6. VOUCHERS */}
          {activeTab === 'vouchers' && (
            <View style={{ gap: 10 }}>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Tạo mã giảm giá mới</Text>
                <TextInput
                  value={voucherForm.code}
                  onChangeText={(t) => setVoucherForm({ ...voucherForm, code: t })}
                  placeholder="Mã voucher (VD: CIOS20)"
                  placeholderTextColor="#94a3b8"
                  autoCapitalize="characters"
                  style={styles.input}
                />
                <View style={styles.rowGap}>
                  <TextInput
                    value={voucherForm.discountPercent}
                    onChangeText={(t) => setVoucherForm({ ...voucherForm, discountPercent: t })}
                    placeholder="% giảm"
                    keyboardType="numeric"
                    style={[styles.input, { flex: 1 }]}
                  />
                  <TextInput
                    value={voucherForm.minOrderValue}
                    onChangeText={(t) => setVoucherForm({ ...voucherForm, minOrderValue: t })}
                    placeholder="Đơn tối thiểu"
                    keyboardType="numeric"
                    style={[styles.input, { flex: 1 }]}
                  />
                </View>
                <TouchableOpacity onPress={handleCreateVoucher} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Tạo Voucher</Text>
                </TouchableOpacity>
              </View>

              {vouchers.map((v, idx) => (
                <View key={v._id || idx} style={styles.voucherCard}>
                  <View style={[styles.voucherStub, !v.isActive && { backgroundColor: '#94a3b8' }]}>
                    <Text style={styles.voucherStubPct}>-{v.discountPercent || 0}%</Text>
                    <Text style={styles.voucherStubTag}>{v.isActive ? 'ACTIVE' : 'LOCKED'}</Text>
                  </View>
                  <View style={styles.voucherBody}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTitle}>{v.code}</Text>
                      <View style={styles.rowGap}>
                        {v._id && (
                          <>
                            <TouchableOpacity
                              onPress={async () => {
                                await updateVoucher(v._id!, { isActive: !v.isActive });
                                loadAll();
                              }}
                              style={styles.editBtn}
                            >
                              <Text style={styles.editBtnText}>{v.isActive ? 'Khóa' : 'Mở'}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={async () => {
                                await deleteVoucher(v._id!);
                                loadAll();
                              }}
                              style={styles.delBtn}
                            >
                              <Text style={styles.delBtnText}>Xóa</Text>
                            </TouchableOpacity>
                          </>
                        )}
                      </View>
                    </View>
                    <Text style={styles.meta}>
                      Đơn tối thiểu: {formatCurrency(v.minOrderValue || 0)}
                    </Text>
                    <Text style={styles.meta}>
                      Đã dùng: {v.usedCount || 0}/{v.maxUsage || 0} lượt
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* 7. CUSTOMERS */}
          {activeTab === 'customers' && (
            <View style={{ gap: 10 }}>
              <View style={styles.searchBar}>
                <Ionicons name="search" size={16} color="#94a3b8" />
                <TextInput
                  value={customerSearch}
                  onChangeText={setCustomerSearch}
                  placeholder="Tìm tên, email, SĐT khách hàng..."
                  placeholderTextColor="#94a3b8"
                  style={styles.searchInput}
                />
                {customerSearch.length > 0 && (
                  <TouchableOpacity onPress={() => setCustomerSearch('')}>
                    <Ionicons name="close-circle" size={16} color="#94a3b8" />
                  </TouchableOpacity>
                )}
              </View>

              {filteredUsers.map((u, idx) => {
                const uid = String(u._id || u.id || idx);
                const uIsAdmin = String(u.role) === '1';
                const initial = (u.username || 'U').trim().charAt(0).toUpperCase();
                return (
                  <View key={uid} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <View style={styles.rowCenter}>
                        <View
                          style={[
                            styles.userAvatar,
                            { backgroundColor: uIsAdmin ? '#0284c7' : '#0c4a6e' },
                          ]}
                        >
                          <Text style={styles.userAvatarText}>{initial}</Text>
                        </View>
                        <View>
                          <View style={styles.rowCenter}>
                            <Text style={styles.cardTitle}>{u.username}</Text>
                            <View
                              style={[
                                styles.roleBadge,
                                { backgroundColor: uIsAdmin ? '#e0f2fe' : '#f1f5f9' },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.roleBadgeText,
                                  { color: uIsAdmin ? '#0284c7' : '#475569' },
                                ]}
                              >
                                {uIsAdmin ? 'Admin' : 'Thành viên'}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.meta}>{u.email}</Text>
                        </View>
                      </View>
                      <View style={styles.rowGap}>
                        <TouchableOpacity
                          onPress={async () => {
                            await updateUserProfile(uid, { role: uIsAdmin ? '0' : '1' });
                            loadAll();
                          }}
                          style={styles.editBtn}
                        >
                          <Text style={styles.editBtnText}>
                            {uIsAdmin ? 'Hạ quyền' : 'Lên Admin'}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={async () => {
                            await deleteUserById(uid);
                            loadAll();
                          }}
                          style={styles.delBtn}
                        >
                          <Ionicons name="trash-outline" size={14} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <Text style={styles.meta}>SĐT: {u.phone || 'Chưa cập nhật'}</Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* 8. SUPPORT */}
          {activeTab === 'support' && (
            <View style={{ gap: 10 }}>
              {supports.map((s, idx) => {
                const sid = String(s._id || idx);
                const replied = Boolean(s.admin_reply);
                return (
                  <View key={sid} style={styles.card}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.cardTitle}>
                        {s.customer} ({s.phone})
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          { backgroundColor: replied ? '#ecfdf5' : '#fef2f2' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            { color: replied ? '#047857' : '#ef4444' },
                          ]}
                        >
                          {replied ? 'Đã trả lời' : 'Chờ phản hồi'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.meta}>Hỏi: {s.issue}</Text>
                    {s.admin_reply ? (
                      <View style={styles.replyBox}>
                        <Text style={styles.replyText}>Shop phản hồi: {s.admin_reply}</Text>
                      </View>
                    ) : (
                      <View style={styles.rowGap}>
                        <TextInput
                          value={replyTextMap[sid] || ''}
                          onChangeText={(txt) => setReplyTextMap((prev) => ({ ...prev, [sid]: txt }))}
                          placeholder="Nhập câu trả lời..."
                          placeholderTextColor="#94a3b8"
                          style={[styles.input, { flex: 1, marginBottom: 0 }]}
                        />
                        <TouchableOpacity
                          onPress={async () => {
                            const reply = (replyTextMap[sid] || '').trim();
                            if (!reply || !s._id) return;
                            await replySupportTicket(s._id, reply);
                            setReplyTextMap((prev) => ({ ...prev, [sid]: '' }));
                            loadAll();
                          }}
                          style={styles.inlineSaveBtn}
                        >
                          <Text style={styles.inlineSaveText}>Gửi</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* 9. REVIEWS */}
          {activeTab === 'reviews' && (
            <View style={{ gap: 10 }}>
              <View style={styles.revenueHero}>
                <View style={styles.rowBetween}>
                  <Text style={styles.revenueTag}>ĐIỂM ĐÁNH GIÁ CỬA HÀNG</Text>
                  <Text style={styles.revenueCountPill}>{reviews.length} đánh giá</Text>
                </View>
                <Text style={[styles.revenueAmount, { color: '#fde047' }]}>{avgRating} / 5.0 ★</Text>
              </View>
              {reviews.map((rev, idx) => (
                <View key={rev._id || idx} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>
                      {rev.username || rev.customer_name || 'Khách hàng'}
                    </Text>
                    <View style={styles.starPill}>
                      <Text style={styles.starPillText}>{rev.rating} ★</Text>
                    </View>
                  </View>
                  <Text style={styles.meta}>{rev.comment}</Text>
                </View>
              ))}
            </View>
          )}

          {/* 10. SETTINGS */}
          {activeTab === 'settings' && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Cấu hình Ngày Sale & Phí Ship</Text>
              <Text style={styles.label}>Các ngày Sale trong tháng (cách nhau dấu phẩy)</Text>
              <TextInput
                value={settings.saleDays || ''}
                onChangeText={(t) => setSettings({ ...settings, saleDays: t })}
                style={styles.input}
              />
              <Text style={styles.label}>Phần trăm giảm giá Ngày Sale (%)</Text>
              <TextInput
                value={String(settings.saleDiscount ?? 0)}
                onChangeText={(t) => setSettings({ ...settings, saleDiscount: Number(t) || 0 })}
                keyboardType="numeric"
                style={styles.input}
              />
              <Text style={styles.label}>Phí ship TP.HCM (đ)</Text>
              <TextInput
                value={String(settings.feeHCM ?? 30000)}
                onChangeText={(t) => setSettings({ ...settings, feeHCM: Number(t) || 0 })}
                keyboardType="numeric"
                style={styles.input}
              />
              <Text style={styles.label}>Phí ship Miền Nam (đ)</Text>
              <TextInput
                value={String(settings.feeSouth ?? 50000)}
                onChangeText={(t) => setSettings({ ...settings, feeSouth: Number(t) || 0 })}
                keyboardType="numeric"
                style={styles.input}
              />
              <Text style={styles.label}>Phí ship Tỉnh khác (đ)</Text>
              <TextInput
                value={String(settings.feeOther ?? 80000)}
                onChangeText={(t) => setSettings({ ...settings, feeOther: Number(t) || 0 })}
                keyboardType="numeric"
                style={styles.input}
              />
              <TouchableOpacity onPress={handleSaveSettings} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>Lưu cấu hình hệ thống</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>

      {/* Product Create/Edit Modal */}
      <Modal visible={prodModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView contentContainerStyle={styles.modalCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.cardTitle}>
                {editingProdId ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}
              </Text>
              <TouchableOpacity onPress={() => setProdModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>
            <TextInput
              value={prodForm.name}
              onChangeText={(t) => setProdForm({ ...prodForm, name: t })}
              placeholder="Tên sản phẩm *"
              placeholderTextColor="#94a3b8"
              style={styles.input}
            />
            <TextInput
              value={prodForm.price}
              onChangeText={(t) => setProdForm({ ...prodForm, price: t })}
              placeholder="Giá bán *"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
              style={styles.input}
            />
            <TextInput
              value={prodForm.old_price}
              onChangeText={(t) => setProdForm({ ...prodForm, old_price: t })}
              placeholder="Giá gốc (tùy chọn)"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
              style={styles.input}
            />
            <TextInput
              value={prodForm.quantity}
              onChangeText={(t) => setProdForm({ ...prodForm, quantity: t })}
              placeholder="Số lượng kho"
              placeholderTextColor="#94a3b8"
              keyboardType="numeric"
              style={styles.input}
            />
            <TextInput
              value={prodForm.image}
              onChangeText={(t) => setProdForm({ ...prodForm, image: t })}
              placeholder="Đường dẫn ảnh (VD: /uploads/32.jpg)"
              placeholderTextColor="#94a3b8"
              style={styles.input}
            />
            <TextInput
              value={prodForm.description}
              onChangeText={(t) => setProdForm({ ...prodForm, description: t })}
              placeholder="Mô tả sản phẩm"
              placeholderTextColor="#94a3b8"
              multiline
              style={[styles.input, { minHeight: 75, textAlignVertical: 'top' }]}
            />
            <TouchableOpacity onPress={handleSaveProduct} style={styles.primaryBtn}>
              <Text style={styles.primaryBtnText}>{editingProdId ? 'Cập nhật' : 'Lưu sản phẩm'}</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#0c4a6e' },
  body: { flex: 1, backgroundColor: '#f0f9ff' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0c4a6e',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  topCenter: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  sellerLogo: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { color: '#ffffff', fontSize: 15.5, fontWeight: '900' },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16,185,129,0.2)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#10b981' },
  liveText: { color: '#6ee7b7', fontSize: 9, fontWeight: '900' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconBtn: { padding: 4 },
  tabsWrap: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  tabsScroll: { paddingHorizontal: 10, gap: 4 },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: { borderBottomColor: '#0284c7' },
  tabLabel: { fontSize: 12.5, fontWeight: '700', color: '#64748b' },
  tabLabelActive: { color: '#0284c7', fontWeight: '800' },
  tabBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 999,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBadgeText: { color: '#ffffff', fontSize: 9.5, fontWeight: '800' },
  content: { padding: 12, gap: 10, paddingBottom: 32 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14, backgroundColor: '#f0f9ff' },
  deniedTitle: { fontSize: 17, fontWeight: '800', color: '#0c4a6e' },
  revenueHero: {
    backgroundColor: '#0c4a6e',
    borderRadius: 16,
    padding: 16,
    gap: 10,
  },
  revenueTag: { color: '#bae6fd', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  revenueCountPill: {
    color: '#e0f2fe',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  revenueAmount: { fontSize: 27, fontWeight: '900', color: '#34d399' },
  revenueSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.09)',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  revenueSubItem: { flex: 1, alignItems: 'center', gap: 2 },
  revenueSubDivider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.16)' },
  revenueSubLabel: { fontSize: 10.5, color: '#bae6fd', fontWeight: '600' },
  revenueSubVal: { fontSize: 13, color: '#ffffff', fontWeight: '800' },
  sectionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 10,
  },
  sectionHeaderTitle: { fontSize: 14.5, fontWeight: '800', color: '#0c4a6e' },
  sectionHint: { fontSize: 11, color: '#64748b', fontWeight: '600' },
  todoRow: { flexDirection: 'row', gap: 8 },
  todoTile: {
    flex: 1,
    backgroundColor: '#f0f9ff',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#e0f2fe',
  },
  todoNum: { fontSize: 18, fontWeight: '900' },
  todoLabel: { fontSize: 11, color: '#334155', fontWeight: '700', textAlign: 'center' },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: {
    width: '48.3%',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 5,
  },
  kpiIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  kpiVal: { fontSize: 20, fontWeight: '900', color: '#0c4a6e' },
  kpiLabel: { fontSize: 12, color: '#64748b', fontWeight: '600' },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: '#f1f5f9',
  },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11.5, color: '#475569', fontWeight: '600' },
  topProdRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  topProdRank: { width: 22, fontSize: 12, fontWeight: '900', color: '#0284c7' },
  topProdImg: { width: 38, height: 38, borderRadius: 8, backgroundColor: '#f8fafc' },
  topProdName: { flex: 1, fontSize: 12.5, fontWeight: '700', color: '#0f172a', paddingRight: 8 },
  topProdSold: { fontSize: 11.5, fontWeight: '700', color: '#64748b' },
  topBarTrack: { height: 6, backgroundColor: '#e0f2fe', borderRadius: 3, overflow: 'hidden' },
  topBarFill: { height: '100%', backgroundColor: '#0284c7', borderRadius: 3 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingHorizontal: 11,
    height: 40,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: '#0f172a' },
  filterChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  filterChipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  filterChipText: { fontSize: 11.5, fontWeight: '700', color: '#0369a1' },
  filterChipTextActive: { color: '#ffffff' },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 7,
  },
  productRowCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 11,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 11,
    alignItems: 'center',
  },
  prodThumb: { width: 66, height: 66, borderRadius: 10, backgroundColor: '#f8fafc' },
  orderTag: {
    backgroundColor: '#0c4a6e',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  orderTagText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  statusBadgeText: { fontSize: 11, fontWeight: '800' },
  orderItemPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#f0f9ff',
    padding: 8,
    borderRadius: 10,
  },
  orderItemThumb: { width: 42, height: 42, borderRadius: 7, backgroundColor: '#ffffff' },
  orderItemName: { fontSize: 13, fontWeight: '700', color: '#0c4a6e' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#0c4a6e' },
  meta: { fontSize: 12, color: '#64748b' },
  priceText: { fontSize: 14.5, fontWeight: '900', color: '#e11d48' },
  oldPrice: {
    fontSize: 11.5,
    color: '#94a3b8',
    textDecorationLine: 'line-through',
    marginLeft: 6,
  },
  stockPill: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    marginRight: 6,
  },
  stockPillLow: { backgroundColor: '#fef2f2' },
  stockText: { fontSize: 11, fontWeight: '700', color: '#0369a1' },
  stockTextLow: { color: '#dc2626' },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: '#e0f2fe',
  },
  miniChipActive: { backgroundColor: '#0284c7' },
  miniChipText: { fontSize: 11, fontWeight: '700', color: '#0369a1' },
  miniChipTextActive: { color: '#ffffff' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#0284c7',
    borderRadius: 12,
    paddingVertical: 12,
  },
  addBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowGap: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editBtnText: { color: '#0284c7', fontWeight: '700', fontSize: 12 },
  delBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
  },
  delBtnText: { color: '#ef4444', fontWeight: '700', fontSize: 12 },
  catDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#0284c7' },
  voucherCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#bae6fd',
    overflow: 'hidden',
  },
  voucherStub: {
    width: 78,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRightWidth: 1.5,
    borderStyle: 'dashed',
    borderRightColor: '#ffffff',
  },
  voucherStubPct: { color: '#ffffff', fontSize: 17, fontWeight: '900' },
  voucherStubTag: { color: '#e0f2fe', fontSize: 9, fontWeight: '800', marginTop: 2 },
  voucherBody: { flex: 1, padding: 11, gap: 4 },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatarText: { color: '#ffffff', fontSize: 14, fontWeight: '900' },
  roleBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999 },
  roleBadgeText: { fontSize: 10, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700', color: '#475569', marginTop: 4 },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: '#0f172a',
    marginBottom: 8,
  },
  inlineSaveBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  inlineSaveText: { color: '#ffffff', fontWeight: '800', fontSize: 13 },
  primaryBtn: {
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  replyBox: { backgroundColor: '#ecfdf5', padding: 10, borderRadius: 10 },
  replyText: { color: '#047857', fontSize: 12.5, fontWeight: '600' },
  starPill: {
    backgroundColor: '#fffbeb',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  starPillText: { color: '#d97706', fontWeight: '800', fontSize: 12 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 74, 110, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    gap: 6,
  },
});
