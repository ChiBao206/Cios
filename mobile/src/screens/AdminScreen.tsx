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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type {
  Category,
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
  replySupportTicket,
  saveSettings,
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
  | 'orders'
  | 'products'
  | 'categories'
  | 'projects'
  | 'vouchers'
  | 'customers'
  | 'support'
  | 'reviews'
  | 'settings';

const TABS: Array<{ key: AdminTab; label: string }> = [
  { key: 'overview', label: 'Tổng quan' },
  { key: 'orders', label: 'Đơn hàng' },
  { key: 'products', label: 'Sản phẩm' },
  { key: 'categories', label: 'Danh mục' },
  { key: 'projects', label: 'Dự án' },
  { key: 'vouchers', label: 'Mã giảm giá' },
  { key: 'customers', label: 'Khách hàng' },
  { key: 'support', label: 'Hỗ trợ' },
  { key: 'reviews', label: 'Đánh giá' },
  { key: 'settings', label: 'Cài đặt' },
];

const ORDER_STATUSES = ['Chờ xử lý', 'Đang giao hàng', 'Đã vận chuyển', 'Đã hoàn thành', 'Đã hủy'];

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
  const [settings, setSettings] = useState<StoreSettings>({
    saleDays: '1, 11, 15',
    saleDiscount: 5,
    feeHCM: 30000,
    feeSouth: 50000,
    feeOther: 80000,
  });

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
      const [pRes, cRes, oRes, uRes, prRes, vRes, sRes, rRes, setRes] = await Promise.all([
        fetchProducts(true),
        fetchCategories(),
        fetchAllOrders(),
        fetchAllUsers().catch(() => []),
        fetchProjects(),
        fetchVouchers(),
        fetchSupports(),
        fetchReviews(),
        fetchSettings(),
      ]);
      setProducts(pRes.data || []);
      setCategories(cRes.data || []);
      setOrders(oRes || []);
      setUsers(uRes || []);
      setProjects(prRes.data || []);
      setVouchers(vRes || []);
      setSupports(sRes || []);
      setReviews(rRes || []);
      if (setRes) setSettings(setRes);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => !(o.status || '').toLowerCase().includes('hủy'))
        .reduce((sum, o) => sum + Number(o.total_money || 0), 0),
    [orders]
  );

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '0.0';
    const sum = reviews.reduce((a, b) => a + Number(b.rating || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>QUẢN TRỊ CIOS ADMIN</Text>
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
          <Ionicons name="log-out-outline" size={22} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Horizontal Admin Tab Menu */}
      <View style={styles.tabsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsScroll}>
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={loadAll} colors={['#0284c7']} />}
      >
        {loading && products.length === 0 ? (
          <ActivityIndicator size="large" color="#0284c7" style={{ marginTop: 30 }} />
        ) : null}

        {/* 1. OVERVIEW */}
        {activeTab === 'overview' && (
          <View style={styles.gridStats}>
            <View style={[styles.statCard, { borderLeftColor: '#10b981' }]}>
              <Text style={styles.statLabel}>Tổng doanh thu</Text>
              <Text style={[styles.statVal, { color: '#10b981' }]}>{formatCurrency(totalRevenue)}</Text>
            </View>
            <View style={[styles.statCard, { borderLeftColor: '#0284c7' }]}>
              <Text style={styles.statLabel}>Tổng đơn hàng</Text>
              <Text style={[styles.statVal, { color: '#0284c7' }]}>{orders.length}</Text>
            </View>
            <View style={[styles.statCard, { borderLeftColor: '#8b5cf6' }]}>
              <Text style={styles.statLabel}>Sản phẩm</Text>
              <Text style={[styles.statVal, { color: '#8b5cf6' }]}>{products.length}</Text>
            </View>
            <View style={[styles.statCard, { borderLeftColor: '#f59e0b' }]}>
              <Text style={styles.statLabel}>Khách hàng</Text>
              <Text style={[styles.statVal, { color: '#f59e0b' }]}>{users.length}</Text>
            </View>
            <View style={[styles.statCard, { borderLeftColor: '#ef4444' }]}>
              <Text style={styles.statLabel}>Tin nhắn chờ trả lời</Text>
              <Text style={[styles.statVal, { color: '#ef4444' }]}>
                {supports.filter((s) => s.status !== 'Đã trả lời').length}
              </Text>
            </View>
          </View>
        )}

        {/* 2. ORDERS */}
        {activeTab === 'orders' && (
          <View style={{ gap: 10 }}>
            {orders.map((order, idx) => {
              const oid = String(order._id || order.id || idx);
              return (
                <View key={oid} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>
                      #{oid.slice(-6).toUpperCase()} — {order.customer_name}
                    </Text>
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
                    >
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.meta}>SĐT: {order.customer_phone}</Text>
                  <Text style={styles.meta}>Địa chỉ: {order.shipping_address}</Text>
                  <Text style={styles.priceText}>{formatCurrency(order.total_money)}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: 6 }}>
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
                          <Text style={[styles.miniChipText, active && styles.miniChipTextActive]}>{st}</Text>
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

            {products.map((p, idx) => {
              const pid = String(p._id || p.id || idx);
              return (
                <View key={pid} style={styles.card}>
                  <Text style={styles.cardTitle}>{p.name}</Text>
                  <Text style={styles.priceText}>{formatCurrency(p.price)}</Text>
                  <Text style={styles.meta}>
                    Tồn kho: {p.quantity ?? p.stock ?? 0} | Đã bán: {p.sold || 0}
                  </Text>
                  <View style={styles.rowActions}>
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
                      <Text style={styles.delBtnText}>Xóa</Text>
                    </TouchableOpacity>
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
              <Text style={styles.cardTitle}>{editingCat ? 'Sửa danh mục' : 'Thêm danh mục mới'}</Text>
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
                  <Text style={styles.cardTitle}>{cat.name}</Text>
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
              <Text style={styles.cardTitle}>Thêm dự án mới</Text>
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
              <View key={pr._id || idx} style={styles.card}>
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
                <Text style={styles.meta}>{pr.description}</Text>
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
              <View key={v._id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: '#e11d48' }]}>
                    {v.code} (-{v.discountPercent || 0}%)
                  </Text>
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
                  Đơn tối thiểu: {formatCurrency(v.minOrderValue || 0)} | Đã dùng: {v.usedCount || 0}/{v.maxUsage || 0}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* 7. CUSTOMERS */}
        {activeTab === 'customers' && (
          <View style={{ gap: 10 }}>
            {users.map((u, idx) => {
              const uid = String(u._id || u.id || idx);
              const uIsAdmin = String(u.role) === '1';
              return (
                <View key={uid} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.cardTitle}>
                      {u.username} ({uIsAdmin ? 'Admin' : 'Khách'})
                    </Text>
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
                        <Text style={styles.delBtnText}>Xóa</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text style={styles.meta}>Email: {u.email}</Text>
                  <Text style={styles.meta}>SĐT: {u.phone || 'Chưa có'}</Text>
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
              return (
                <View key={sid} style={styles.card}>
                  <Text style={styles.cardTitle}>
                    {s.customer} ({s.phone})
                  </Text>
                  <Text style={styles.meta}>Hỏi: {s.issue}</Text>
                  {s.admin_reply ? (
                    <View style={styles.replyBox}>
                      <Text style={styles.replyText}>Đã trả lời: {s.admin_reply}</Text>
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
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Điểm đánh giá trung bình: {avgRating} ★ ({reviews.length} lượt)
              </Text>
            </View>
            {reviews.map((rev, idx) => (
              <View key={rev._id || idx} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>{rev.username || rev.customer_name || 'Khách'}</Text>
                  <Text style={{ color: '#f59e0b', fontWeight: '800' }}>{rev.rating}/5 ★</Text>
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
  safeArea: { flex: 1, backgroundColor: '#f1f5f9' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0c4a6e',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  iconBtn: { padding: 4 },
  topTitle: { color: '#ffffff', fontSize: 16, fontWeight: '900', letterSpacing: 0.5 },
  tabsWrap: { backgroundColor: '#ffffff', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  tabsScroll: { paddingHorizontal: 12, paddingVertical: 10, gap: 8 },
  tabPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#f1f5f9',
  },
  tabPillActive: { backgroundColor: '#0284c7' },
  tabPillText: { fontSize: 12.5, fontWeight: '700', color: '#475569' },
  tabPillTextActive: { color: '#ffffff' },
  content: { padding: 14, gap: 10, paddingBottom: 32 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 },
  deniedTitle: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  gridStats: { gap: 10 },
  statCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderLeftWidth: 5,
    elevation: 2,
  },
  statLabel: { fontSize: 13, color: '#64748b', fontWeight: '700' },
  statVal: { fontSize: 22, fontWeight: '900', marginTop: 4 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 6,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowActions: { flexDirection: 'row', gap: 8, marginTop: 6 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0c4a6e' },
  meta: { fontSize: 13, color: '#475569' },
  priceText: { fontSize: 15, fontWeight: '800', color: '#e11d48' },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  miniChipActive: { backgroundColor: '#0284c7' },
  miniChipText: { fontSize: 11.5, fontWeight: '700', color: '#475569' },
  miniChipTextActive: { color: '#ffffff' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#10b981',
    paddingVertical: 12,
    borderRadius: 12,
  },
  addBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14 },
  editBtn: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editBtnText: { color: '#0369a1', fontWeight: '700', fontSize: 12.5 },
  delBtn: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  delBtnText: { color: '#ef4444', fontWeight: '700', fontSize: 12.5 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
    marginBottom: 8,
  },
  label: { fontSize: 12.5, fontWeight: '700', color: '#0c4a6e', marginBottom: 4 },
  inlineSaveBtn: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  inlineSaveText: { color: '#ffffff', fontWeight: '700', fontSize: 13.5 },
  primaryBtn: {
    backgroundColor: '#0284c7',
    paddingVertical: 13,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 14.5 },
  replyBox: { backgroundColor: '#ecfdf5', padding: 9, borderRadius: 8 },
  replyText: { color: '#065f46', fontSize: 13, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 18,
    gap: 8,
  },
});
