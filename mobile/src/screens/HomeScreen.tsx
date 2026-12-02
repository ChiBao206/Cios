import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import type { Category, Product } from '../types';
import { fetchCategories, fetchProducts, getProductKey } from '../services/api';
import { useApp } from '../context/AppContext';
import OfflineNotice from '../components/OfflineNotice';
import ProductCard from '../components/ProductCard';
import type { RootStackParamList } from '../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const PRICE_RANGES = [
  { key: 'all', label: 'Tất cả giá' },
  { key: 'under1m', label: 'Dưới 1 triệu' },
  { key: '1to3m', label: '1 - 3 triệu' },
  { key: 'over3m', label: 'Trên 3 triệu' },
] as const;

export default function HomeScreen() {
  const navigation = useNavigation<NavProp>();
  const { addToCart, isFavorite, toggleFavorite, totalCartItems } = useApp();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<string>('all');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([fetchProducts(), fetchCategories()]);
      setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
      setCategories(Array.isArray(catRes.data) ? catRes.data : []);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return products.filter((item) => {
      if (query) {
        const hay = `${item.name || ''} ${item.description || ''} ${item.category || ''}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (selectedCat !== 'all') {
        const catId = String(item.category_id || '');
        const catName = String(item.category || '').toLowerCase();
        const activeCat = categories.find((c) => String(c.id || c._id) === selectedCat);
        const matchesId = catId === selectedCat;
        const matchesName = activeCat ? catName.includes(activeCat.name.toLowerCase()) : false;
        if (!matchesId && !matchesName) return false;
      }
      const price = Number(item.price || 0);
      if (priceRange === 'under1m' && price >= 1000000) return false;
      if (priceRange === '1to3m' && (price < 1000000 || price > 3000000)) return false;
      if (priceRange === 'over3m' && price <= 3000000) return false;
      return true;
    });
  }, [products, categories, searchText, selectedCat, priceRange]);

  const handleAdd = (product: Product) => {
    addToCart(product, 1);
    Alert.alert('Đã thêm vào giỏ', `${product.name} đã được thêm vào giỏ hàng.`);
  };

  const renderHeader = () => (
    <View>
      {/* Hero Banner */}
      <View style={styles.heroCard}>
        <View style={styles.heroPill}>
          <Ionicons name="shield-checkmark" size={14} color="#bae6fd" />
          <Text style={styles.heroPillText}>Giải pháp An Ninh & Nhà Thông Minh</Text>
        </View>
        <Text style={styles.heroTitle}>CIOs Camera AI 4.0</Text>
        <Text style={styles.heroSub}>
          Camera quan sát sắc nét, thiết bị mạng chuyên dụng, bảo hành chính hãng 24 tháng.
        </Text>
      </View>

      {/* Search Bar */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#64748b" />
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Tìm camera, wifi, đầu ghi..."
          placeholderTextColor="#94a3b8"
          style={styles.searchInput}
          returnKeyType="search"
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => setSearchText('')}>
            <Ionicons name="close-circle" size={18} color="#94a3b8" />
          </TouchableOpacity>
        )}
      </View>

      {/* Categories */}
      <Text style={styles.sectionLabel}>Danh mục thiết bị</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
        <TouchableOpacity
          onPress={() => setSelectedCat('all')}
          style={[styles.chip, selectedCat === 'all' && styles.chipActive]}
        >
          <Text style={[styles.chipText, selectedCat === 'all' && styles.chipTextActive]}>Tất cả</Text>
        </TouchableOpacity>
        {categories.map((cat) => {
          const catKey = String(cat.id || cat._id || cat.name);
          const active = selectedCat === catKey;
          return (
            <TouchableOpacity
              key={catKey}
              onPress={() => setSelectedCat(catKey)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Price Filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
        {PRICE_RANGES.map((range) => {
          const active = priceRange === range.key;
          return (
            <TouchableOpacity
              key={range.key}
              onPress={() => setPriceRange(range.key)}
              style={[styles.priceChip, active && styles.priceChipActive]}
            >
              <Text style={[styles.priceChipText, active && styles.priceChipTextActive]}>{range.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>Sản phẩm nổi bật ({filteredProducts.length})</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Navigation Header */}
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View style={styles.brandIcon}>
            <Ionicons name="videocam" size={20} color="#ffffff" />
          </View>
          <View>
            <Text style={styles.brandName}>CIOs Camera</Text>
            <Text style={styles.brandTag}>Security & Smart Solutions</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => navigation.navigate('MainTabs', { screen: 'CartTab' })}
          style={styles.headerCartBtn}
        >
          <Ionicons name="cart-outline" size={23} color="#0c4a6e" />
          {totalCartItems > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{totalCartItems > 99 ? '99+' : totalCartItems}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <OfflineNotice />

      {loading && products.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#0284c7" />
          <Text style={styles.loadingText}>Đang tải danh sách thiết bị...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => getProductKey(item)}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={renderHeader}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={['#0284c7']} />
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              isFav={isFavorite(item)}
              onPress={() => navigation.navigate('ProductDetail', { product: item })}
              onAddToCart={() => handleAdd(item)}
              onToggleFavorite={() => toggleFavorite(item)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={44} color="#94a3b8" />
              <Text style={styles.emptyText}>Không tìm thấy sản phẩm phù hợp.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f0f9ff',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0c4a6e',
  },
  brandTag: {
    fontSize: 11,
    color: '#64748b',
    fontWeight: '600',
  },
  headerCartBtn: {
    position: 'relative',
    padding: 6,
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -4,
    backgroundColor: '#ef4444',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  listContent: {
    padding: 14,
    paddingBottom: 24,
  },
  columnWrapper: {
    gap: 12,
  },
  heroCard: {
    backgroundColor: '#0c4a6e',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  heroPillText: {
    color: '#e0f2fe',
    fontSize: 11,
    fontWeight: '700',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 6,
  },
  heroSub: {
    fontSize: 13,
    lineHeight: 19,
    color: '#bae6fd',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0f172a',
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0c4a6e',
    marginBottom: 8,
  },
  chipsScroll: {
    gap: 8,
    paddingBottom: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  chipActive: {
    backgroundColor: '#0284c7',
    borderColor: '#0284c7',
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
  },
  chipTextActive: {
    color: '#ffffff',
  },
  priceChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#e0f2fe',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  priceChipActive: {
    backgroundColor: '#0c4a6e',
    borderColor: '#0c4a6e',
  },
  priceChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0369a1',
  },
  priceChipTextActive: {
    color: '#ffffff',
  },
  listHeader: {
    marginTop: 4,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0c4a6e',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
    fontWeight: '600',
  },
});
