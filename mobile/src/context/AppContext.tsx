import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { Image } from 'expo-image';
import type { AppPreferences, CartItem, Product, User } from '../types';
import { DEFAULT_LANGUAGE, isValidLanguage } from '../i18n/translations';
import {
  clearAuthToken,
  clearCatalogCaches,
  fetchAllOrders,
  fetchServerCart,
  fetchServerFavorites,
  fetchSettings,
  fetchSupports,
  fetchVouchers,
  getProductKey,
  hydrateAuthToken,
  syncServerCart,
  syncServerFavorites,
} from '../services/api';

const USER_STORAGE_KEY = 'cios_current_user';
const LAST_READ_NOTIFS_KEY = 'cios_last_read_notifs';
const PREFS_STORAGE_KEY = 'cios_app_preferences';
const SEARCH_HISTORY_KEY = 'cios_search_history';
const DEFAULT_PREFS: AppPreferences = {
  language: DEFAULT_LANGUAGE,
  notifyOrders: true,
  notifyPromotions: true,
  notifySupportReplies: true,
  saveSearchHistory: true,
  syncCloudData: true,
};
const cartStorageKey = (username?: string) => (username ? `cios_cart_${username}` : 'cios_cart_guest');
const favStorageKey = (username?: string) => (username ? `cios_favs_${username}` : 'cios_favs_guest');
const savedVoucherKey = (username?: string) =>
  username ? `cios_saved_vouchers_${username}` : 'cios_saved_vouchers_guest';
const usedVoucherKey = (username?: string) =>
  username ? `cios_used_vouchers_${username}` : 'cios_used_vouchers_guest';

interface AppContextValue {
  user: User | null;
  cart: CartItem[];
  favorites: Product[];
  savedVoucherCodes: string[];
  usedVoucherCodes: string[];
  unreadNotifCount: number;
  isOffline: boolean;
  isHydrated: boolean;
  prefs: AppPreferences;
  searchHistory: string[];
  totalCartItems: number;
  cartSubtotal: number;
  updatePrefs: (patch: Partial<AppPreferences>) => Promise<void>;
  clearDeviceCache: () => Promise<void>;
  recordSearchTerm: (term: string) => Promise<void>;
  clearSearchHistory: () => Promise<void>;
  addToCart: (product: Product, qty?: number) => void;
  updateCartQty: (productKey: string, delta: number) => void;
  removeFromCart: (productKey: string) => void;
  clearCart: () => void;
  isFavorite: (product: Product) => boolean;
  toggleFavorite: (product: Product) => void;
  saveVoucherCode: (code: string) => void;
  markVoucherUsed: (code: string) => void;
  refreshUnreadCount: () => Promise<void>;
  markNotifsRead: () => Promise<void>;
  signIn: (nextUser: User) => Promise<void>;
  signOut: () => Promise<void>;
  updateUserLocal: (nextUser: User) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [favorites, setFavorites] = useState<Product[]>([]);
  const [savedVoucherCodes, setSavedVoucherCodes] = useState<string[]>([]);
  const [usedVoucherCodes, setUsedVoucherCodes] = useState<string[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [isOffline, setIsOffline] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [prefs, setPrefs] = useState<AppPreferences>(DEFAULT_PREFS);
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(offline);
    });
    return () => unsubscribe();
  }, []);

  const computeUnreadForUser = useCallback(
    async (activeUser: User | null, activePrefs: AppPreferences = prefs) => {
      try {
        const [orders, supports, vouchers, settings, lastReadRaw] = await Promise.all([
          activeUser && activePrefs.notifyOrders ? fetchAllOrders() : Promise.resolve([]),
          activeUser && activePrefs.notifySupportReplies ? fetchSupports() : Promise.resolve([]),
          activePrefs.notifyPromotions ? fetchVouchers() : Promise.resolve([]),
          activePrefs.notifyPromotions ? fetchSettings() : Promise.resolve(null),
          AsyncStorage.getItem(LAST_READ_NOTIFS_KEY).catch(() => '0'),
        ]);
        const lastRead = Number(lastReadRaw || 0);
        const timestamps: number[] = [];

        if (activeUser && activePrefs.notifyOrders && activeUser.phone) {
          orders
            .filter((o) => o.customer_phone === activeUser.phone)
            .forEach((o) => {
              if (o.createdAt) timestamps.push(new Date(o.createdAt).getTime());
              if (o.status === 'Đang giao hàng' || o.status === 'Đã vận chuyển') {
                timestamps.push(new Date(o.updatedAt || o.createdAt || Date.now()).getTime());
              }
            });
        }

        if (activeUser && activePrefs.notifySupportReplies) {
          supports
            .filter(
              (s) =>
                (s.customer === activeUser.username || (activeUser.phone && s.phone === activeUser.phone)) &&
                s.status === 'Đã trả lời' &&
                Boolean(s.admin_reply)
            )
            .forEach((s) => {
              timestamps.push(new Date(s.updatedAt || s.createdAt || Date.now()).getTime());
            });
        }

        if (activePrefs.notifyPromotions) {
          const now = Date.now();
          if (settings && Number(settings.saleDiscount || 0) > 0) {
            const today = new Date().getDate();
            const days = String(settings.saleDays || '')
              .split(',')
              .map((d) => parseInt(d.trim(), 10))
              .filter((n) => !Number.isNaN(n));
            if (days.includes(today)) {
              const startOfDay = new Date();
              startOfDay.setHours(0, 0, 0, 0);
              timestamps.push(startOfDay.getTime());
            }
          }
          vouchers
            .filter(
              (v) =>
                v.isActive !== false &&
                Number(v.usedCount || 0) < Number(v.maxUsage || 9999) &&
                (!v.expireDate || new Date(v.expireDate).getTime() >= now)
            )
            .forEach((v) => {
              const createdTs = (v as { createdAt?: string }).createdAt
                ? new Date((v as { createdAt?: string }).createdAt as string).getTime()
                : 0;
              if (createdTs > 0) timestamps.push(createdTs);
            });
        }

        setUnreadNotifCount(timestamps.filter((ts) => ts > lastRead).length);
      } catch {
        // ignore offline notif fetch failures
      }
    },
    [prefs]
  );

  const loadUserCollections = useCallback(
    async (activeUser: User | null, activePrefs: AppPreferences = prefs) => {
      const username = activeUser?.username;
      const [localCartRaw, localFavRaw, savedVouchersRaw, usedVouchersRaw] = await Promise.all([
        AsyncStorage.getItem(cartStorageKey(username)).catch(() => null),
        AsyncStorage.getItem(favStorageKey(username)).catch(() => null),
        AsyncStorage.getItem(savedVoucherKey(username)).catch(() => null),
        AsyncStorage.getItem(usedVoucherKey(username)).catch(() => null),
      ]);

      const localCart: CartItem[] = localCartRaw ? JSON.parse(localCartRaw) : [];
      const localFavs: Product[] = localFavRaw ? JSON.parse(localFavRaw) : [];
      setCart(Array.isArray(localCart) ? localCart : []);
      setFavorites(Array.isArray(localFavs) ? localFavs : []);
      setSavedVoucherCodes(savedVouchersRaw ? JSON.parse(savedVouchersRaw) : []);
      setUsedVoucherCodes(usedVouchersRaw ? JSON.parse(usedVouchersRaw) : []);

      if (username && activePrefs.syncCloudData) {
        const [serverCart, serverFavs] = await Promise.all([
          fetchServerCart(username),
          fetchServerFavorites(username),
        ]);
        if (serverCart.length > 0) {
          setCart(serverCart);
          AsyncStorage.setItem(cartStorageKey(username), JSON.stringify(serverCart)).catch(() => {});
        }
        if (serverFavs.length > 0) {
          setFavorites(serverFavs);
          AsyncStorage.setItem(favStorageKey(username), JSON.stringify(serverFavs)).catch(() => {});
        }
      }

      computeUnreadForUser(activeUser, activePrefs);
    },
    [computeUnreadForUser, prefs]
  );

  useEffect(() => {
    (async () => {
      try {
        await hydrateAuthToken();
        const [storedUser, storedPrefsRaw, historyRaw] = await Promise.all([
          AsyncStorage.getItem(USER_STORAGE_KEY),
          AsyncStorage.getItem(PREFS_STORAGE_KEY).catch(() => null),
          AsyncStorage.getItem(SEARCH_HISTORY_KEY).catch(() => null),
        ]);
        const parsedRaw = storedPrefsRaw ? (JSON.parse(storedPrefsRaw) as Partial<AppPreferences>) : {};
        const parsedPrefs: AppPreferences = {
          ...DEFAULT_PREFS,
          ...parsedRaw,
          language: isValidLanguage(parsedRaw.language) ? parsedRaw.language : DEFAULT_LANGUAGE,
        };
        setPrefs(parsedPrefs);
        if (parsedPrefs.saveSearchHistory && historyRaw) {
          const parsedHistory = JSON.parse(historyRaw);
          if (Array.isArray(parsedHistory)) {
            setSearchHistory(parsedHistory.filter((x) => typeof x === 'string').slice(0, 8));
          }
        }
        const parsedUser = storedUser ? (JSON.parse(storedUser) as User) : null;
        setUser(parsedUser);
        await loadUserCollections(parsedUser, parsedPrefs);
      } finally {
        setIsHydrated(true);
      }
    })();
    // Hydrate once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updatePrefs = useCallback(
    async (patch: Partial<AppPreferences>) => {
      const next = { ...prefs, ...patch };
      setPrefs(next);
      await AsyncStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      if ('notifyOrders' in patch || 'notifySupportReplies' in patch || 'notifyPromotions' in patch) {
        computeUnreadForUser(user, next);
      }
      if (patch.saveSearchHistory === false) {
        setSearchHistory([]);
        await AsyncStorage.removeItem(SEARCH_HISTORY_KEY).catch(() => {});
      }
    },
    [computeUnreadForUser, prefs, user]
  );

  const recordSearchTerm = useCallback(
    async (term: string) => {
      const cleaned = term.trim();
      if (!cleaned || cleaned.length < 2 || !prefs.saveSearchHistory) return;
      setSearchHistory((prev) => {
        const next = [cleaned, ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(0, 8);
        AsyncStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [prefs.saveSearchHistory]
  );

  const clearSearchHistory = useCallback(async () => {
    setSearchHistory([]);
    await AsyncStorage.removeItem(SEARCH_HISTORY_KEY).catch(() => {});
  }, []);

  const clearDeviceCache = useCallback(async () => {
    await clearCatalogCaches();
    if (Platform.OS !== 'web') {
      await Promise.all([Image.clearMemoryCache(), Image.clearDiskCache()]).catch(() => {});
    }
  }, []);

  const persistCart = useCallback(
    (nextCart: CartItem[], activeUser: User | null) => {
      AsyncStorage.setItem(cartStorageKey(activeUser?.username), JSON.stringify(nextCart)).catch(() => {});
      if (activeUser?.username && prefs.syncCloudData) {
        syncServerCart(activeUser.username, nextCart);
      }
    },
    [prefs.syncCloudData]
  );

  const persistFavorites = useCallback(
    (nextFavs: Product[], activeUser: User | null) => {
      AsyncStorage.setItem(favStorageKey(activeUser?.username), JSON.stringify(nextFavs)).catch(() => {});
      if (activeUser?.username && prefs.syncCloudData) {
        syncServerFavorites(activeUser.username, nextFavs);
      }
    },
    [prefs.syncCloudData]
  );

  const addToCart = useCallback(
    (product: Product, qty = 1) => {
      setCart((prev) => {
        const targetKey = getProductKey(product);
        const idx = prev.findIndex((item) => getProductKey(item) === targetKey);
        const next =
          idx >= 0
            ? prev.map((item, i) => (i === idx ? { ...item, cartQty: item.cartQty + qty } : item))
            : [...prev, { ...product, cartQty: qty }];
        persistCart(next, user);
        return next;
      });
    },
    [persistCart, user]
  );

  const updateCartQty = useCallback(
    (productKey: string, delta: number) => {
      setCart((prev) => {
        const next = prev
          .map((item) => (getProductKey(item) === productKey ? { ...item, cartQty: item.cartQty + delta } : item))
          .filter((item) => item.cartQty > 0);
        persistCart(next, user);
        return next;
      });
    },
    [persistCart, user]
  );

  const removeFromCart = useCallback(
    (productKey: string) => {
      setCart((prev) => {
        const next = prev.filter((item) => getProductKey(item) !== productKey);
        persistCart(next, user);
        return next;
      });
    },
    [persistCart, user]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    persistCart([], user);
  }, [persistCart, user]);

  const isFavorite = useCallback(
    (product: Product) => {
      const targetKey = getProductKey(product);
      return favorites.some((fav) => getProductKey(fav) === targetKey);
    },
    [favorites]
  );

  const toggleFavorite = useCallback(
    (product: Product) => {
      setFavorites((prev) => {
        const targetKey = getProductKey(product);
        const exists = prev.some((fav) => getProductKey(fav) === targetKey);
        const next = exists ? prev.filter((fav) => getProductKey(fav) !== targetKey) : [product, ...prev];
        persistFavorites(next, user);
        return next;
      });
    },
    [persistFavorites, user]
  );

  const saveVoucherCode = useCallback(
    (code: string) => {
      const upper = code.trim().toUpperCase();
      setSavedVoucherCodes((prev) => {
        if (prev.includes(upper)) return prev;
        const next = [...prev, upper];
        AsyncStorage.setItem(savedVoucherKey(user?.username), JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [user?.username]
  );

  const markVoucherUsed = useCallback(
    (code: string) => {
      const upper = code.trim().toUpperCase();
      setUsedVoucherCodes((prev) => {
        if (prev.includes(upper)) return prev;
        const next = [...prev, upper];
        AsyncStorage.setItem(usedVoucherKey(user?.username), JSON.stringify(next)).catch(() => {});
        return next;
      });
    },
    [user?.username]
  );

  const refreshUnreadCount = useCallback(async () => {
    await computeUnreadForUser(user);
  }, [computeUnreadForUser, user]);

  const markNotifsRead = useCallback(async () => {
    await AsyncStorage.setItem(LAST_READ_NOTIFS_KEY, Date.now().toString()).catch(() => {});
    setUnreadNotifCount(0);
  }, []);

  const signIn = useCallback(
    async (nextUser: User) => {
      setUser(nextUser);
      await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      await loadUserCollections(nextUser);
    },
    [loadUserCollections]
  );

  const signOut = useCallback(async () => {
    setUser(null);
    await Promise.all([
      AsyncStorage.removeItem(USER_STORAGE_KEY),
      clearAuthToken(),
    ]).catch(() => {});
    await loadUserCollections(null);
  }, [loadUserCollections]);

  const updateUserLocal = useCallback(async (nextUser: User) => {
    setUser(nextUser);
    await AsyncStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
  }, []);

  const totalCartItems = useMemo(() => cart.reduce((sum, item) => sum + item.cartQty, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.price || 0) * item.cartQty, 0),
    [cart]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        cart,
        favorites,
        savedVoucherCodes,
        usedVoucherCodes,
        unreadNotifCount,
        isOffline,
        isHydrated,
        prefs,
        searchHistory,
        totalCartItems,
        cartSubtotal,
        updatePrefs,
        clearDeviceCache,
        recordSearchTerm,
        clearSearchHistory,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        isFavorite,
        toggleFavorite,
        saveVoucherCode,
        markVoucherUsed,
        refreshUnreadCount,
        markNotifsRead,
        signIn,
        signOut,
        updateUserLocal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
