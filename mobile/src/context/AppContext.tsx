import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import type { CartItem, Product, User } from '../types';
import {
  fetchAllOrders,
  fetchServerCart,
  fetchServerFavorites,
  fetchSupports,
  getProductKey,
  syncServerCart,
  syncServerFavorites,
} from '../services/api';

const USER_STORAGE_KEY = 'cios_current_user';
const LAST_READ_NOTIFS_KEY = 'cios_last_read_notifs';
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
  totalCartItems: number;
  cartSubtotal: number;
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

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(offline);
    });
    return () => unsubscribe();
  }, []);

  const computeUnreadForUser = useCallback(async (activeUser: User | null) => {
    if (!activeUser) {
      setUnreadNotifCount(0);
      return;
    }
    try {
      const [orders, supports, lastReadRaw] = await Promise.all([
        fetchAllOrders(),
        fetchSupports(),
        AsyncStorage.getItem(LAST_READ_NOTIFS_KEY).catch(() => '0'),
      ]);
      const lastRead = Number(lastReadRaw || 0);
      const timestamps: number[] = [];

      if (activeUser.phone) {
        orders
          .filter((o) => o.customer_phone === activeUser.phone)
          .forEach((o) => {
            if (o.createdAt) timestamps.push(new Date(o.createdAt).getTime());
            if (o.status === 'Đang giao hàng' || o.status === 'Đã vận chuyển') {
              timestamps.push(new Date(o.updatedAt || o.createdAt || Date.now()).getTime());
            }
          });
      }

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

      setUnreadNotifCount(timestamps.filter((ts) => ts > lastRead).length);
    } catch {
      // ignore offline notif fetch failures
    }
  }, []);

  const loadUserCollections = useCallback(
    async (activeUser: User | null) => {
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

      if (username) {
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

      computeUnreadForUser(activeUser);
    },
    [computeUnreadForUser]
  );

  useEffect(() => {
    (async () => {
      try {
        const storedUser = await AsyncStorage.getItem(USER_STORAGE_KEY);
        const parsedUser = storedUser ? (JSON.parse(storedUser) as User) : null;
        setUser(parsedUser);
        await loadUserCollections(parsedUser);
      } finally {
        setIsHydrated(true);
      }
    })();
  }, [loadUserCollections]);

  const persistCart = useCallback((nextCart: CartItem[], activeUser: User | null) => {
    AsyncStorage.setItem(cartStorageKey(activeUser?.username), JSON.stringify(nextCart)).catch(() => {});
    if (activeUser?.username) {
      syncServerCart(activeUser.username, nextCart);
    }
  }, []);

  const persistFavorites = useCallback((nextFavs: Product[], activeUser: User | null) => {
    AsyncStorage.setItem(favStorageKey(activeUser?.username), JSON.stringify(nextFavs)).catch(() => {});
    if (activeUser?.username) {
      syncServerFavorites(activeUser.username, nextFavs);
    }
  }, []);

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
    await AsyncStorage.removeItem(USER_STORAGE_KEY);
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
        totalCartItems,
        cartSubtotal,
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
