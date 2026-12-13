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
      {/* Search Bar */}
      <View style={styles.searchBox}>
        <Ionicons name="search" size={18} color="#0284c7" />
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
        <TouchableOpacity onPress={onSubmitSearch} style={styles.searchSubmitBtn}>
          <Ionicons name="arrow-forward" size={14} color="#ffffff" />
        </TouchableOpacity>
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

      {isSaleDay && (
        <View style={styles.saleBanner}>
          <Ionicons name="flame" size={18} color="#fde047" />
          <Text style={styles.saleBannerText}>
            NGÀY VÀNG KHUYẾN MÃI: Giảm thêm {saleDiscount}% cho mọi đơn hàng hôm nay!
          </Text>
        </View>
      )}

      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroPill}>
            <Ionicons name="shield-checkmark" size={13} color="#fde047" />
            <Text style={styles.heroPillText}>{homeLabels.heroTag}</Text>
          </View>
          <View style={styles.heroLivePill}>
            <View style={styles.heroLiveDot} />
            <Text style={styles.heroLiveText}>MALL</Text>
          </View>
        </View>
        <Text style={styles.heroTitle}>{homeLabels.heroTitle}</Text>
        <Text style={styles.heroSub}>
          Camera 4K Ultra HD, thiết bị mạng chuyên dụng, bảo hành 24 tháng 1 đổi 1.
        </Text>
        <View style={styles.heroActions}>
          <TouchableOpacity onPress={onGoContact} style={styles.heroPrimaryBtn}>
            <Ionicons name="call" size={14} color="#ffffff" />
            <Text style={styles.heroPrimaryText}>{homeLabels.consultBtn}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onGoProjects} style={styles.heroOutlineBtn}>
            <Text style={styles.heroOutlineText}>{homeLabels.projectsBtn}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {vouchers.length > 0 && (
        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionLabel}>{homeLabels.voucherWarehouse}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {vouchers.map((v) => {
              const saved = savedVoucherCodes.includes(v.code.toUpperCase());
              return (
                <View key={v._id || v.code} style={styles.voucherCard}>
                  <View style={styles.voucherStub}>
                    <Text style={styles.voucherStubPct}>-{v.discountPercent || 0}%</Text>
                    <Text style={styles.voucherStubTag}>VOUCHER</Text>
                  </View>
                  <View style={styles.voucherBody}>
                    <Text style={styles.voucherCode} numberOfLines={1}>
                      {v.code}
                    </Text>
                    <Text style={styles.voucherDesc} numberOfLines={1}>
                      Đơn từ {formatCurrency(v.minOrderValue || 0)}
                    </Text>
                    <TouchableOpacity
                      disabled={saved}
                      onPress={() => onSaveVoucher(v.code)}
                      style={[styles.voucherSaveBtn, saved && styles.voucherSavedBtn]}
                    >
                      <Text style={[styles.voucherSaveText, saved && styles.voucherSavedText]}>
                        {saved ? homeLabels.savedCode : homeLabels.saveCode}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}

      {hotProducts.length > 0 && (
        <View style={styles.sectionBlock}>
          <View style={styles.flashHeaderRow}>
            <View style={styles.flashBadge}>
              <Ionicons name="flash" size={13} color="#fde047" />
              <Text style={styles.flashBadgeText}>FLASH SALE</Text>
            </View>
            <Text style={styles.sectionLabel}>{homeLabels.topSelling}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {hotProducts.map((item, idx) => (
              <TouchableOpacity
                key={`hot-${getProductKey(item)}`}
                onPress={() => onOpenProduct(item)}
                style={styles.hotCard}
              >
                <View style={styles.hotImgWrap}>
                  <Image
                    source={{ uri: getProductImage(item) }}
                    style={styles.hotImg}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                  />
                  <View style={styles.hotRankBadge}>
                    <Text style={styles.hotRankText}>TOP {idx + 1}</Text>
                  </View>
                </View>
                <Text style={styles.hotName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.hotPrice}>{formatCurrency(item.price)}</Text>
                <View style={styles.hotSoldPill}>
                  <Ionicons name="flame" size={11} color="#0284c7" />
                  <Text style={styles.hotSold}>
                    {homeLabels.soldPrefix} {item.sold || 0}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <View style={styles.sectionHeaderRow}>
        <View style={styles.sectionAccent} />
        <Text style={styles.sectionLabel}>{homeLabels.categories}</Text>
      </View>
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
        <View style={styles.sectionHeaderRow}>
          <View style={styles.sectionAccent} />
          <Text style={styles.sectionTitle}>{homeLabels.allProducts} ({filteredCount})</Text>
        </View>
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
    isOffline,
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
      {/* Top Navigation Header (Original Blue Theme) */}
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View style={styles.brandIcon}>
            <Image
              source={require('../../assets/logo-cios.png')}
              style={styles.brandLogoImg}
              contentFit="cover"
            />
          </View>
          <View>
            <View style={styles.brandTitleRow}>
              <Text style={styles.brandName}>CIOs Camera</Text>
              <View style={styles.mallBadge}>
                <Text style={styles.mallBadgeText}>Mall</Text>
              </View>
            </View>
            <Text style={styles.brandTag}>Security & Smart Solutions</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {isAdmin && (
            <TouchableOpacity onPress={() => navigation.navigate('Admin')} style={styles.adminPill}>
              <Ionicons name="storefront" size={13} color="#ffffff" />
              <Text style={styles.adminPillText}>Seller</Text>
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
            <Ionicons name="settings-outline" size={21} color="#0c4a6e" />
            {Boolean(availableUpdate) && <View style={styles.settingsDot} />}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.contentBody}>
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

        {/* Floating AI Chat, Zalo & Hotline Quick Buttons */}
        <View style={styles.floatingBox}>
          <TouchableOpacity
            onPress={() => navigation.navigate('Chat')}
            style={[styles.floatCircle, { backgroundColor: '#0c4a6e', borderWidth: 1.5, borderColor: '#38bdf8' }]}
          >
            <Ionicons name="sparkles" size={20} color="#ffffff" />
            <View style={styles.chatOnlineDot} />
          </TouchableOpacity>
          {!isOffline && (
            <TouchableOpacity
              onPress={() => Linking.openURL('https://zalo.me/0971024173')}
              style={[styles.floatCircle, { backgroundColor: '#0284c7' }]}
            >
              <Ionicons name="chatbubble-ellipses" size={20} color="#ffffff" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => Linking.openURL('tel:0971024173')}
            style={[styles.floatCircle, { backgroundColor: '#10b981' }]}
          >
            <Ionicons name="call" size={20} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#f0f9ff' },
  contentBody: { flex: 1, backgroundColor: '#f0f9ff' },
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
    backgroundColor: 'transparent',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogoImg: {
    width: '100%',
    height: '100%',
  },
  brandTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  brandName: { fontSize: 16, fontWeight: '900', color: '#0c4a6e' },
  mallBadge: {
    backgroundColor: '#0284c7',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  mallBadgeText: { color: '#ffffff', fontSize: 9.5, fontWeight: '900', textTransform: 'uppercase' },
  brandTag: { fontSize: 10, color: '#64748b', fontWeight: '600' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0c4a6e',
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
  listContent: { padding: 12, paddingBottom: 80 },
  columnWrapper: { gap: 10 },
  saleBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#e11d48',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    marginBottom: 10,
  },
  saleBannerText: { flex: 1, color: '#ffffff', fontSize: 12, fontWeight: '800' },
  heroCard: {
    backgroundColor: '#0c4a6e',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  heroPillText: { color: '#e0f2fe', fontSize: 10.5, fontWeight: '700' },
  heroLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0284c7',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 4,
  },
  heroLiveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#fde047' },
  heroLiveText: { color: '#ffffff', fontSize: 9.5, fontWeight: '900' },
  heroTitle: { fontSize: 19.5, fontWeight: '900', color: '#ffffff', marginBottom: 4 },
  heroSub: { fontSize: 12.5, lineHeight: 18, color: '#bae6fd', marginBottom: 12 },
  heroActions: { flexDirection: 'row', gap: 10 },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#0284c7',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  heroPrimaryText: { color: '#ffffff', fontWeight: '800', fontSize: 12.5 },
  heroOutlineBtn: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.38)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  heroOutlineText: { color: '#ffffff', fontWeight: '700', fontSize: 12.5 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderWidth: 1.5,
    borderColor: '#bae6fd',
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 6,
    height: 44,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 13.5, color: '#0f172a' },
  searchSubmitBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionBlock: { marginBottom: 8 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
  sectionAccent: { width: 4, height: 15, borderRadius: 2, backgroundColor: '#0284c7' },
  sectionLabel: { fontSize: 13.5, fontWeight: '800', color: '#0c4a6e' },
  flashHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  flashBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0284c7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  flashBadgeText: { color: '#ffffff', fontSize: 11, fontWeight: '900', letterSpacing: 0.4 },
  chipsScroll: { gap: 8, paddingBottom: 10 },
  voucherCard: {
    width: 215,
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    overflow: 'hidden',
  },
  voucherStub: {
    width: 68,
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRightWidth: 1.5,
    borderStyle: 'dashed',
    borderRightColor: '#ffffff',
  },
  voucherStubPct: { color: '#ffffff', fontSize: 16, fontWeight: '900' },
  voucherStubTag: { color: '#e0f2fe', fontSize: 8.5, fontWeight: '800', marginTop: 2 },
  voucherBody: { flex: 1, padding: 9, justifyContent: 'space-between', gap: 3 },
  voucherCode: { fontSize: 13, fontWeight: '900', color: '#0c4a6e' },
  voucherDesc: { fontSize: 11, color: '#64748b' },
  voucherSaveBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#0284c7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 5,
    marginTop: 2,
  },
  voucherSavedBtn: { backgroundColor: '#f1f5f9' },
  voucherSaveText: { color: '#ffffff', fontSize: 11, fontWeight: '800' },
  voucherSavedText: { color: '#94a3b8' },
  hotCard: {
    width: 140,
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: '#bae6fd',
    gap: 5,
  },
  hotImgWrap: { position: 'relative' },
  hotImg: { width: '100%', height: 92, backgroundColor: '#f8fafc', borderRadius: 7 },
  hotRankBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: '#0284c7',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  hotRankText: { color: '#ffffff', fontSize: 8.5, fontWeight: '900' },
  hotName: { fontSize: 12, fontWeight: '600', color: '#0f172a', minHeight: 32 },
  hotPrice: { fontSize: 13.5, fontWeight: '900', color: '#e11d48' },
  hotSoldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#e0f2fe',
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 6,
  },
  hotSold: { fontSize: 10.5, color: '#0284c7', fontWeight: '700' },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  chipActive: { backgroundColor: '#0284c7', borderColor: '#0284c7' },
  chipText: { fontSize: 12.5, fontWeight: '700', color: '#334155' },
  chipTextActive: { color: '#ffffff' },
  priceChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 8,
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
    borderRadius: 8,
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
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  historyChipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  listHeader: { marginTop: 2, marginBottom: 4 },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: '#0c4a6e' },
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
    position: 'relative',
    shadowColor: '#0c4a6e',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  chatOnlineDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#4ade80',
    borderWidth: 1.5,
    borderColor: '#0c4a6e',
  },
});
