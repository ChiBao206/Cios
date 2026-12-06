import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Linking,
  Platform,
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
import type { Category, Product, StoreSettings, VoucherInfo } from '../types';
import {
  fetchCategories,
  fetchProducts,
  fetchSettings,
  fetchVouchers,
  formatCurrency,
  getProductImage,
  getProductKey,
  readCatalogCacheSnapshot,
} from '../services/api';
import { useApp } from '../context/AppContext';
import { useAppUpdate } from '../components/UpdateChecker';
import { getLabels } from '../i18n/translations';
import OfflineNotice from '../components/OfflineNotice';
import ProductCard from '../components/ProductCard';
import type { RootStackParamList } from '../navigation/types';

type NavProp = NativeStackNavigationProp<RootStackParamList>;

const SORT_OPTIONS = [
  { key: 'default', labelKey: 'sortDefault' as const },
  { key: 'best_selling', labelKey: 'sortBest' as const },
  { key: 'price_asc', labelKey: 'sortPriceAsc' as const },
  { key: 'price_desc', labelKey: 'sortPriceDesc' as const },
] as const;

type SortKey = (typeof SORT_OPTIONS)[number]['key'];

function filterActiveVouchers(list: VoucherInfo[]): VoucherInfo[] {
  const now = new Date();
  return (Array.isArray(list) ? list : []).filter(
    (v) =>
      v.isActive !== false &&
      Number(v.usedCount || 0) < Number(v.maxUsage || 9999) &&
      (!v.expireDate || new Date(v.expireDate) >= now)
  );
}

interface HomeListHeaderProps {
  isSaleDay: boolean;
  saleDiscount?: number;
  searchText: string;
  onChangeSearch: (text: string) => void;
  onSubmitSearch: () => void;
  showHistory: boolean;
  searchHistory: string[];
  onPickHistory: (term: string) => void;
  onClearHistory: () => void;
  vouchers: VoucherInfo[];
  savedVoucherCodes: string[];
  onSaveVoucher: (code: string) => void;
  hotProducts: Product[];
  onOpenProduct: (product: Product) => void;
  categories: Category[];
  selectedCat: string;
  onSelectCat: (key: string) => void;
  priceRange: string;
  onSelectPriceRange: (key: string) => void;
  sortBy: SortKey;
  onSelectSort: (key: SortKey) => void;
  filteredCount: number;
  onGoContact: () => void;
  onGoProjects: () => void;
  homeLabels: ReturnType<typeof getLabels>['home'];
}

const HomeListHeader = memo(function HomeListHeader({
  isSaleDay,
  saleDiscount,
  searchText,
  onChangeSearch,
  onSubmitSearch,
  showHistory,
  searchHistory,
  onPickHistory,
  onClearHistory,
  vouchers,
  savedVoucherCodes,
  onSaveVoucher,
  hotProducts,
  onOpenProduct,
  categories,
  selectedCat,
  onSelectCat,
  priceRange,
  onSelectPriceRange,
  sortBy,
  onSelectSort,
  filteredCount,
  onGoContact,
  onGoProjects,
  homeLabels,
}: HomeListHeaderProps) {
  return (
    <View>
      {isSaleDay && (
        <View style={styles.saleBanner}>
          <Ionicons name="flame" size={20} color="#fde047" />
          <Text style={styles.saleBannerText}>
            NGÀY VÀNG KHUYẾN MÃI: Tự động giảm thêm {saleDiscount}% cho mọi đơn hàng hôm nay!
          </Text>
        </View>
      )}

      <View style={styles.heroCard}>
        <View style={styles.heroPill}>
          <Ionicons name="shield-checkmark" size={14} color="#bae6fd" />
          <Text style={styles.heroPillText}>{homeLabels.heroTag}</Text>
        </View>
        <Text style={styles.heroTitle}>{homeLabels.heroTitle}</Text>
        <Text style={styles.heroSub}>
          Camera 4K Ultra HD, thiết bị mạng chuyên dụng, bảo hành 24 tháng 1 đổi 1.
        </Text>
        <View style={styles.heroActions}>
          <TouchableOpacity onPress={onGoContact} style={styles.heroPrimaryBtn}>
            <Ionicons name="call" size={14} color="#0c4a6e" />
            <Text style={styles.heroPrimaryText}>{homeLabels.consultBtn}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onGoProjects} style={styles.heroOutlineBtn}>
            <Text style={styles.heroOutlineText}>{homeLabels.projectsBtn}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#64748b" />
        <TextInput
          value={searchText}
          onChangeText={onChangeSearch}
          onSubmitEditing={onSubmitSearch}
          placeholder={homeLabels.searchPlaceholder}
          placeholderTextColor="#94a3b8"
          style={styles.searchInput}
          returnKeyType="search"
        />
        {searchText.length > 0 && (
          <TouchableOpacity onPress={() => onChangeSearch('')}>
            <Ionicons name="close-circle" size={18} color="#94a3b8" />
          </TouchableOpacity>
        )}
      </View>

      {showHistory && searchHistory.length > 0 && (
        <View style={styles.historyBlock}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyLabel}>
              <Ionicons name="time-outline" size={13} color="#64748b" /> {homeLabels.recentSearches}
            </Text>
            <TouchableOpacity onPress={onClearHistory}>
              <Text style={styles.historyClear}>{homeLabels.clearHistory}</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {searchHistory.map((term) => (
              <TouchableOpacity
                key={term}
                onPress={() => onPickHistory(term)}
                style={styles.historyChip}
              >
                <Text style={styles.historyChipText}>{term}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {vouchers.length > 0 && (
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>{homeLabels.voucherWarehouse}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {vouchers.map((v) => {
              const saved = savedVoucherCodes.includes(v.code.toUpperCase());
              return (
                <View key={v._id || v.code} style={styles.voucherCard}>
                  <View style={styles.voucherTop}>
                    <Ionicons name="ticket" size={16} color="#e11d48" />
                    <Text style={styles.voucherCode}>{v.code}</Text>
                  </View>
                  <Text style={styles.voucherDesc}>
                    -{v.discountPercent || 0}% ({formatCurrency(v.minOrderValue || 0)}+)
                  </Text>
                  <TouchableOpacity
                    disabled={saved}
                    onPress={() => onSaveVoucher(v.code)}
                    style={[styles.voucherSaveBtn, saved && styles.voucherSavedBtn]}
                  >
                    <Text style={styles.voucherSaveText}>
                      {saved ? homeLabels.savedCode : homeLabels.saveCode}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}

      {hotProducts.length > 0 && (
        <View style={styles.sectionBlock}>
          <Text style={styles.sectionLabel}>{homeLabels.topSelling}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {hotProducts.map((item) => (
              <TouchableOpacity
                key={`hot-${getProductKey(item)}`}
                onPress={() => onOpenProduct(item)}
                style={styles.hotCard}
              >
                <Image
                  source={{ uri: getProductImage(item) }}
                  style={styles.hotImg}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                />
                <Text style={styles.hotName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.hotPrice}>{formatCurrency(item.price)}</Text>
                <Text style={styles.hotSold}>
                  {homeLabels.soldPrefix} {item.sold || 0}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <Text style={styles.sectionLabel}>{homeLabels.categories}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
        <TouchableOpacity
          onPress={() => onSelectCat('all')}
          style={[styles.chip, selectedCat === 'all' && styles.chipActive]}
        >
          <Text style={[styles.chipText, selectedCat === 'all' && styles.chipTextActive]}>
            {homeLabels.catAll}
          </Text>
        </TouchableOpacity>
        {categories.map((cat) => {
          const catKey = String(cat.id || cat._id || cat.name);
          const active = selectedCat === catKey;
          return (
            <TouchableOpacity
              key={catKey}
              onPress={() => onSelectCat(catKey)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat.name}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
        {[
          { key: 'all', label: homeLabels.priceAll },
          { key: 'under1m', label: homeLabels.priceUnder1m },
          { key: '1to3m', label: homeLabels.price1to3m },
          { key: 'over3m', label: homeLabels.priceOver3m },
        ].map((range) => {
          const active = priceRange === range.key;
          return (
            <TouchableOpacity
              key={range.key}
              onPress={() => onSelectPriceRange(range.key)}
              style={[styles.priceChip, active && styles.priceChipActive]}
            >
              <Text style={[styles.priceChipText, active && styles.priceChipTextActive]}>{range.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
        {SORT_OPTIONS.map((opt) => {
          const active = sortBy === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              onPress={() => onSelectSort(opt.key)}
              style={[styles.sortChip, active && styles.sortChipActive]}
            >
              <Ionicons
                name={
                  opt.key === 'best_selling'
                    ? 'flame-outline'
                    : opt.key === 'price_asc'
                      ? 'arrow-up-outline'
                      : opt.key === 'price_desc'
                        ? 'arrow-down-outline'
                        : 'apps-outline'
                }
                size={13}
                color={active ? '#ffffff' : '#0369a1'}
              />
              <Text style={[styles.sortChipText, active && styles.sortChipTextActive]}>
                {homeLabels[opt.labelKey]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.listHeader}>
        <Text style={styles.sectionTitle}>{homeLabels.allProducts} ({filteredCount})</Text>
      </View>
    </View>
  );
});

export default function HomeScreen() {
  const navigation = useNavigation<NavProp>();
  const {
    user,
    addToCart,
    isFavorite,
    toggleFavorite,
    totalCartItems,
    unreadNotifCount,
    savedVoucherCodes,
    saveVoucherCode,
    prefs,
    searchHistory,
    recordSearchTerm,
    clearSearchHistory,
  } = useApp();
  const { availableUpdate } = useAppUpdate();
  const homeLabels = useMemo(() => getLabels(prefs.language).home, [prefs.language]);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [vouchers, setVouchers] = useState<VoucherInfo[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortKey>('default');

  const isAdmin =
    Boolean(user) &&
    (String(user?.role) === '1' || String(user?.role || '').toLowerCase() === 'admin');

  const loadData = useCallback(async (isRefresh = false) => {
    let hasCachedProducts = false;
    if (isRefresh) {
      setRefreshing(true);
    } else {
      const snap = await readCatalogCacheSnapshot();
      if (snap.products.length > 0) {
        hasCachedProducts = true;
        setProducts(snap.products);
        setCategories(snap.categories);
        setSettings(snap.settings);
        setVouchers(filterActiveVouchers(snap.vouchers));
        setLoading(false);
      } else {
        setLoading(true);
      }
    }
    try {
      const [prodRes, catRes, vouRes, setRes] = await Promise.all([
        fetchProducts(isRefresh),
        fetchCategories(),
        fetchVouchers(),
        fetchSettings(),
      ]);
      const nextProducts = Array.isArray(prodRes.data) ? prodRes.data : [];
      if (nextProducts.length > 0 || !hasCachedProducts) {
        setProducts(nextProducts);
      }
      setCategories(Array.isArray(catRes.data) ? catRes.data : []);
      setSettings(setRes || {});
      setVouchers(filterActiveVouchers(vouRes));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isSaleDay = useMemo(() => {
    const today = new Date().getDate();
    const saleDays = (settings.saleDays || '')
      .split(',')
      .map((d) => parseInt(d.trim(), 10))
      .filter((n) => !Number.isNaN(n));
    return saleDays.includes(today) && Number(settings.saleDiscount || 0) > 0;
  }, [settings]);

  const hotProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0))
      .slice(0, 6);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    const list = products.filter((item) => {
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
    if (sortBy === 'best_selling') {
      return [...list].sort((a, b) => Number(b.sold || 0) - Number(a.sold || 0));
    }
    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }
    return list;
  }, [products, categories, searchText, selectedCat, priceRange, sortBy]);

  const handleSubmitSearch = useCallback(() => {
    if (searchText.trim()) {
      recordSearchTerm(searchText);
    }
  }, [searchText, recordSearchTerm]);

  const handlePickHistory = useCallback(
    (term: string) => {
      setSearchText(term);
      recordSearchTerm(term);
    },
    [recordSearchTerm]
  );

  const handleAdd = useCallback(
    (product: Product) => {
      addToCart(product, 1);
      Alert.alert('Đã thêm vào giỏ', `${product.name} đã được thêm vào giỏ hàng.`);
    },
    [addToCart]
  );

  const handleOpenProduct = useCallback(
    (product: Product) => {
      if (searchText.trim()) {
        recordSearchTerm(searchText);
      }
      navigation.navigate('ProductDetail', { product });
    },
    [navigation, searchText, recordSearchTerm]
  );

  const handleSaveVoucher = useCallback(
    (code: string) => {
      saveVoucherCode(code);
      Alert.alert('Đã lưu mã', `Mã ${code} đã được lưu vào ví voucher của bạn.`);
    },
    [saveVoucherCode]
  );

  const handleGoContact = useCallback(() => {
    navigation.navigate('MainTabs', { screen: 'ContactTab' });
  }, [navigation]);

  const handleGoProjects = useCallback(() => {
    navigation.navigate('MainTabs', { screen: 'ProjectsTab' });
  }, [navigation]);

  const keyExtractor = useCallback((item: Product) => getProductKey(item), []);

  const renderProductItem = useCallback(
    ({ item }: { item: Product }) => (
      <ProductCard
        product={item}
        isFav={isFavorite(item)}
        onPress={handleOpenProduct}
        onAddToCart={handleAdd}
        onToggleFavorite={toggleFavorite}
      />
    ),
    [handleAdd, handleOpenProduct, isFavorite, toggleFavorite]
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

        <View style={styles.headerRight}>
          {isAdmin && (
            <TouchableOpacity onPress={() => navigation.navigate('Admin')} style={styles.adminPill}>
              <Ionicons name="shield" size={14} color="#ffffff" />
              <Text style={styles.adminPillText}>Admin</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => navigation.navigate('Notifications')} style={styles.headerIconBtn}>
            <Ionicons name="notifications-outline" size={22} color="#0c4a6e" />
            {unreadNotifCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{unreadNotifCount > 99 ? '99+' : unreadNotifCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs', { screen: 'CartTab' })}
            style={styles.headerIconBtn}
          >
            <Ionicons name="cart-outline" size={23} color="#0c4a6e" />
            {totalCartItems > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{totalCartItems > 99 ? '99+' : totalCartItems}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs', { screen: 'SettingsTab' })}
            style={styles.headerIconBtn}
          >
            <Ionicons name="settings-outline" size={22} color="#0c4a6e" />
            {Boolean(availableUpdate) && <View style={styles.settingsDot} />}
          </TouchableOpacity>
        </View>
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
          keyExtractor={keyExtractor}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={styles.listContent}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <HomeListHeader
              isSaleDay={isSaleDay}
              saleDiscount={settings.saleDiscount}
              searchText={searchText}
              onChangeSearch={setSearchText}
              onSubmitSearch={handleSubmitSearch}
              showHistory={prefs.saveSearchHistory}
              searchHistory={searchHistory}
              onPickHistory={handlePickHistory}
              onClearHistory={clearSearchHistory}
              vouchers={vouchers}
              savedVoucherCodes={savedVoucherCodes}
              onSaveVoucher={handleSaveVoucher}
              hotProducts={hotProducts}
              onOpenProduct={handleOpenProduct}
              categories={categories}
              selectedCat={selectedCat}
              onSelectCat={setSelectedCat}
              priceRange={priceRange}
              onSelectPriceRange={setPriceRange}
              sortBy={sortBy}
              onSelectSort={setSortBy}
              filteredCount={filteredProducts.length}
              onGoContact={handleGoContact}
              onGoProjects={handleGoProjects}
              homeLabels={homeLabels}
            />
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={['#0284c7']} />
          }
          renderItem={renderProductItem}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="search-outline" size={44} color="#94a3b8" />
              <Text style={styles.emptyText}>Không tìm thấy sản phẩm phù hợp.</Text>
            </View>
          }
        />
      )}

      {/* Floating Hotline & Zalo Quick Buttons */}
      <View style={styles.floatingBox}>
        <TouchableOpacity
          onPress={() => Linking.openURL('https://zalo.me/0971024173')}
          style={[styles.floatCircle, { backgroundColor: '#0284c7' }]}
        >
          <Ionicons name="chatbubble-ellipses" size={20} color="#ffffff" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => Linking.openURL('tel:0971024173')}
          style={[styles.floatCircle, { backgroundColor: '#10b981' }]}
        >
          <Ionicons name="call" size={20} color="#ffffff" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: 16.5, fontWeight: '800', color: '#0c4a6e' },
  brandTag: { fontSize: 10.5, color: '#64748b', fontWeight: '600' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#7c3aed',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  adminPillText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  headerIconBtn: { position: 'relative', padding: 6 },
  settingsDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ef4444',
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badge: {
    position: 'absolute',
    top: -1,
    right: -2,
    backgroundColor: '#ef4444',
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  badgeText: { color: '#ffffff', fontSize: 9.5, fontWeight: '800' },
  listContent: { padding: 14, paddingBottom: 80 },
  columnWrapper: { gap: 12 },
  saleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#e11d48',
    padding: 10,
    borderRadius: 12,
    marginBottom: 12,
  },
  saleBannerText: { flex: 1, color: '#ffffff', fontSize: 12.5, fontWeight: '800' },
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
  heroPillText: { color: '#e0f2fe', fontSize: 11, fontWeight: '700' },
  heroTitle: { fontSize: 21, fontWeight: '900', color: '#ffffff', marginBottom: 6 },
  heroSub: { fontSize: 13, lineHeight: 19, color: '#bae6fd', marginBottom: 14 },
  heroActions: { flexDirection: 'row', gap: 10 },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ffffff',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  heroPrimaryText: { color: '#0c4a6e', fontWeight: '800', fontSize: 12.5 },
  heroOutlineBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  heroOutlineText: { color: '#ffffff', fontWeight: '700', fontSize: 12.5 },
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
  searchInput: { flex: 1, fontSize: 14, color: '#0f172a' },
  sectionBlock: { marginBottom: 8 },
  sectionLabel: { fontSize: 13.5, fontWeight: '800', color: '#0c4a6e', marginBottom: 8 },
  chipsScroll: { gap: 10, paddingBottom: 10 },
  voucherCard: {
    width: 195,
    backgroundColor: '#fff1f2',
    borderWidth: 1,
    borderColor: '#fecdd3',
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  voucherTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  voucherCode: { fontSize: 14, fontWeight: '900', color: '#be123c' },
  voucherDesc: { fontSize: 12, color: '#475569' },
  voucherSaveBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#e11d48',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  voucherSavedBtn: { backgroundColor: '#94a3b8' },
  voucherSaveText: { color: '#ffffff', fontSize: 11.5, fontWeight: '700' },
  hotCard: {
    width: 145,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 4,
  },
  hotImg: { width: '100%', height: 90, backgroundColor: '#f8fafc', borderRadius: 8 },
  hotName: { fontSize: 12.5, fontWeight: '700', color: '#0f172a', minHeight: 34 },
  hotPrice: { fontSize: 13.5, fontWeight: '800', color: '#e11d48' },
  hotSold: { fontSize: 11, color: '#0284c7', fontWeight: '600' },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  chipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  chipText: { fontSize: 12.5, fontWeight: '700', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  priceChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#e0f2fe',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  priceChipActive: { backgroundColor: '#0c4a6e', borderColor: '#0c4a6e' },
  priceChipText: { fontSize: 12, fontWeight: '600', color: '#0369a1' },
  priceChipTextActive: { color: '#ffffff' },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#bae6fd',
    backgroundColor: '#ffffff',
  },
  sortChipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  sortChipText: { fontSize: 12, fontWeight: '700', color: '#0369a1' },
  sortChipTextActive: { color: '#ffffff' },
  historyBlock: { marginBottom: 8 },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  historyLabel: { fontSize: 12, fontWeight: '700', color: '#64748b' },
  historyClear: { fontSize: 12, fontWeight: '700', color: '#ef4444' },
  historyChip: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  historyChipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  listHeader: { marginTop: 4, marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0c4a6e' },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  loadingText: { color: '#475569', fontSize: 14, fontWeight: '600' },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 8 },
  emptyText: { color: '#64748b', fontSize: 14, fontWeight: '600' },
  floatingBox: {
    position: 'absolute',
    right: 14,
    bottom: 16,
    gap: 10,
  },
  floatCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
});
