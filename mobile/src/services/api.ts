import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  CartItem,
  Category,
  ChatConversation,
  ChatMessage,
  LocationItem,
  Order,
  Product,
  ProjectItem,
  ReviewItem,
  StoreSettings,
  SupportTicket,
  User,
  VoucherInfo,
} from '../types';

export const API_BASE_URL = 'https://cios-vert.vercel.app';
const REQUEST_TIMEOUT_MS = 12000;
const AUTH_TOKEN_KEY = 'cios_auth_token';

let inMemoryAuthToken: string | null = null;

export async function hydrateAuthToken(): Promise<string | null> {
  if (inMemoryAuthToken) return inMemoryAuthToken;
  const saved = await AsyncStorage.getItem(AUTH_TOKEN_KEY).catch(() => null);
  inMemoryAuthToken = saved;
  return saved;
}

export async function setAuthToken(token: string | null | undefined): Promise<void> {
  if (token) {
    inMemoryAuthToken = token;
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token).catch(() => {});
  }
}

export async function clearAuthToken(): Promise<void> {
  inMemoryAuthToken = null;
  await AsyncStorage.removeItem(AUTH_TOKEN_KEY).catch(() => {});
}

const CACHE_KEYS = {
  PRODUCTS: 'cios_cache_products',
  CATEGORIES: 'cios_cache_categories',
  PROJECTS: 'cios_cache_projects',
  SETTINGS: 'cios_cache_settings',
  VOUCHERS: 'cios_cache_vouchers',
};

export function getProductKey(product: Pick<Product, '_id' | 'id' | 'name'>): string {
  return String(product._id || product.id || product.name);
}

export function resolveImageUrl(rawPath?: string): string {
  if (!rawPath || typeof rawPath !== 'string') {
    return `${API_BASE_URL}/icons/icon-192x192.png`;
  }
  const trimmed = rawPath.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  return `${API_BASE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
}

export function getProductImage(product: Product): string {
  const first =
    (Array.isArray(product.images) && product.images.length > 0 ? product.images[0] : '') ||
    product.image ||
    product.img ||
    product.image_url;
  return resolveImageUrl(first);
}

export function formatCurrency(amount: number | string | undefined): string {
  const num = Number(amount || 0);
  if (Number.isNaN(num)) return '0 đ';
  return `${num.toLocaleString('vi-VN')} đ`;
}

async function fetchWithTimeout(path: string, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const isExternal = path.startsWith('http') && !path.startsWith(API_BASE_URL);
    const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
    const headers = new Headers(init?.headers || {});
    if (!isExternal) {
      headers.set('X-Client-Platform', 'mobile');
      if (!headers.has('Authorization')) {
        const token = inMemoryAuthToken || (await hydrateAuthToken());
        if (token) {
          headers.set('Authorization', `Bearer ${token}`);
        }
      }
    }
    return await fetch(url, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithCache<T>(path: string, cacheKey: string, fallback: T): Promise<{ data: T; fromCache: boolean }> {
  try {
    const res = await fetchWithTimeout(path);
    if (!res.ok) throw new Error('request_failed');
    const data = (await res.json()) as T;
    await AsyncStorage.setItem(cacheKey, JSON.stringify(data)).catch(() => {});
    return { data, fromCache: false };
  } catch {
    const cachedRaw = await AsyncStorage.getItem(cacheKey).catch(() => null);
    if (cachedRaw) {
      try {
        return { data: JSON.parse(cachedRaw) as T, fromCache: true };
      } catch {
        // ignore invalid json
      }
    }
    return { data: fallback, fromCache: true };
  }
}

// ==========================================
// CATALOG: PRODUCTS, CATEGORIES, PROJECTS, SETTINGS, VOUCHERS
// ==========================================
const DEFAULT_SETTINGS: StoreSettings = {
  saleDays: '1, 11, 15',
  saleDiscount: 5,
  feeHCM: 30000,
  feeSouth: 50000,
  feeOther: 80000,
};

function parseJsonSafe<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function readCatalogCacheSnapshot(): Promise<{
  products: Product[];
  categories: Category[];
  projects: ProjectItem[];
  vouchers: VoucherInfo[];
  settings: StoreSettings;
}> {
  try {
    const entries = await AsyncStorage.multiGet([
      CACHE_KEYS.PRODUCTS,
      CACHE_KEYS.CATEGORIES,
      CACHE_KEYS.PROJECTS,
      CACHE_KEYS.VOUCHERS,
      CACHE_KEYS.SETTINGS,
    ]);
    const map = new Map(entries);
    return {
      products: parseJsonSafe<Product[]>(map.get(CACHE_KEYS.PRODUCTS), []),
      categories: parseJsonSafe<Category[]>(map.get(CACHE_KEYS.CATEGORIES), []),
      projects: parseJsonSafe<ProjectItem[]>(map.get(CACHE_KEYS.PROJECTS), []),
      vouchers: parseJsonSafe<VoucherInfo[]>(map.get(CACHE_KEYS.VOUCHERS), []),
      settings: parseJsonSafe<StoreSettings>(map.get(CACHE_KEYS.SETTINGS), DEFAULT_SETTINGS),
    };
  } catch {
    return {
      products: [],
      categories: [],
      projects: [],
      vouchers: [],
      settings: DEFAULT_SETTINGS,
    };
  }
}

export async function fetchProducts(fresh = false): Promise<{ data: Product[]; fromCache: boolean }> {
  const path = fresh ? '/api/products?fresh=1' : '/api/products';
  return fetchJsonWithCache<Product[]>(path, CACHE_KEYS.PRODUCTS, []);
}

export async function fetchCategories(): Promise<{ data: Category[]; fromCache: boolean }> {
  return fetchJsonWithCache<Category[]>('/api/categories', CACHE_KEYS.CATEGORIES, []);
}

export async function fetchProjects(): Promise<{ data: ProjectItem[]; fromCache: boolean }> {
  return fetchJsonWithCache<ProjectItem[]>('/api/projects', CACHE_KEYS.PROJECTS, []);
}

export async function fetchSettings(): Promise<StoreSettings> {
  const { data } = await fetchJsonWithCache<StoreSettings>(
    '/api/settings',
    CACHE_KEYS.SETTINGS,
    DEFAULT_SETTINGS
  );
  return data;
}

export async function preloadCatalogData(): Promise<void> {
  await Promise.all([
    fetchProducts(),
    fetchCategories(),
    fetchVouchers(),
    fetchSettings(),
    fetchProjects(),
  ]).catch(() => {});
}

export async function clearCatalogCaches(): Promise<void> {
  await AsyncStorage.multiRemove(Object.values(CACHE_KEYS)).catch(() => {});
}

export async function saveSettings(payload: StoreSettings): Promise<StoreSettings> {
  const res = await fetchWithTimeout('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Không thể lưu cài đặt hệ thống.');
  return (await res.json()) as StoreSettings;
}

export async function fetchVouchers(): Promise<VoucherInfo[]> {
  const { data } = await fetchJsonWithCache<VoucherInfo[]>('/api/vouchers', CACHE_KEYS.VOUCHERS, []);
  return Array.isArray(data) ? data : [];
}

export async function validateVoucher(code: string): Promise<VoucherInfo> {
  const res = await fetchWithTimeout(`/api/vouchers?code=${encodeURIComponent(code.trim().toUpperCase())}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || 'Mã giảm giá không hợp lệ.');
  }
  return data as VoucherInfo;
}

// ==========================================
// REVIEWS
// ==========================================
export async function fetchReviews(productId?: string): Promise<ReviewItem[]> {
  try {
    const query = productId ? `?product_id=${encodeURIComponent(productId)}` : '';
    const res = await fetchWithTimeout(`/api/reviews${query}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function submitReview(payload: {
  product_id: string;
  username: string;
  rating: number;
  comment: string;
}): Promise<ReviewItem> {
  const res = await fetchWithTimeout('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Không thể gửi đánh giá lúc này. Vui lòng thử lại.');
  }
  return (await res.json()) as ReviewItem;
}

// ==========================================
// AUTH, GOOGLE OAUTH, OTP FORGOT PASSWORD, PROFILE
// ==========================================
export async function fetchAllUsers(): Promise<User[]> {
  const res = await fetchWithTimeout('/api/users');
  if (!res.ok) throw new Error('Không thể kết nối máy chủ.');
  const users = (await res.json()) as Array<User & { password?: string }>;
  return Array.isArray(users)
    ? users.map((u) => {
        const copy = { ...u };
        delete copy.password;
        return copy;
      })
    : [];
}

export async function loginUser(usernameOrEmail: string, password: string): Promise<User> {
  const res = await fetchWithTimeout('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ usernameOrEmail: usernameOrEmail.trim(), password }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    user?: User;
    token?: string;
    message?: string;
  };
  if (!res.ok || !data.user) {
    throw new Error(data.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
  }
  await setAuthToken(data.token);
  return data.user;
}

export async function registerUser(payload: {
  full_name: string;
  username: string;
  phone: string;
  email: string;
  password: string;
}): Promise<User> {
  const createRes = await fetchWithTimeout('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: payload.username.trim(),
      full_name: payload.full_name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      password: payload.password,
    }),
  });
  const data = (await createRes.json().catch(() => ({}))) as {
    user?: User;
    token?: string;
    message?: string;
    error?: string;
  };
  if (!createRes.ok || !data.user) {
    throw new Error(data.message || data.error || 'Đăng ký tài khoản thất bại. Vui lòng thử lại.');
  }
  await setAuthToken(data.token);
  return data.user;
}

export function getGoogleAuthStartUrl(mobileRedirect: string): string {
  return `${API_BASE_URL}/api/auth/google?mobile_redirect=${encodeURIComponent(mobileRedirect)}`;
}

export async function fetchGoogleSessionByToken(token: string): Promise<User> {
  const res = await fetchWithTimeout(`/api/auth/google/session?token=${encodeURIComponent(token)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = (await res.json().catch(() => ({}))) as {
    user?: User;
    token?: string;
    error?: string;
  };
  if (!res.ok || !data.user) {
    throw new Error('Không thể hoàn tất đăng nhập Google. Vui lòng thử lại.');
  }
  await setAuthToken(data.token);
  return data.user;
}

export async function sendForgotOtp(email: string): Promise<{ challengeToken: string }> {
  const normalized = email.trim().toLowerCase();
  const res = await fetchWithTimeout('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'send', email: normalized }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    challengeToken?: string;
    message?: string;
  };
  if (!res.ok || !data.challengeToken) {
    throw new Error(data.message || 'Không thể gửi email OTP lúc này.');
  }
  return { challengeToken: data.challengeToken };
}

export async function verifyForgotOtp(email: string, otp: string, challengeToken: string): Promise<void> {
  const res = await fetchWithTimeout('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'verify',
      email: email.trim().toLowerCase(),
      otp: otp.trim(),
      challengeToken,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || 'Mã OTP không chính xác hoặc đã hết hạn.');
  }
}

export async function resetUserPasswordWithChallenge(
  email: string,
  otp: string,
  challengeToken: string,
  newPassword: string
): Promise<void> {
  const res = await fetchWithTimeout('/api/auth/forgot-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'reset',
      email: email.trim().toLowerCase(),
      otp: otp.trim(),
      challengeToken,
      newPassword,
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || 'Không thể đặt lại mật khẩu.');
  }
}

export async function changeUserPassword(_userId: string, oldPass: string, newPass: string): Promise<void> {
  const res = await fetchWithTimeout('/api/auth/change-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ oldPassword: oldPass, newPassword: newPass }),
  });
  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || 'Mật khẩu hiện tại không đúng hoặc phiên đã hết hạn.');
  }
}

export async function updateUserProfile(
  userId: string,
  payload: Partial<User> & { password?: string }
): Promise<User> {
  const res = await fetchWithTimeout(`/api/users?id=${encodeURIComponent(userId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Cập nhật thông tin thất bại.');
  }
  const updated = (await res.json()) as User & { password?: string };
  const safeUser: User = { ...updated };
  delete (safeUser as { password?: string }).password;
  return safeUser;
}

export async function deleteUserById(userId: string): Promise<void> {
  const res = await fetchWithTimeout(`/api/users?id=${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Không thể xóa tài khoản.');
}

// ==========================================
// ORDERS & VIETNAM PROVINCES
// ==========================================
export async function fetchAllOrders(): Promise<Order[]> {
  try {
    const res = await fetchWithTimeout('/api/orders');
    if (!res.ok) return [];
    const orders = await res.json();
    return Array.isArray(orders) ? orders : [];
  } catch {
    return [];
  }
}

export async function fetchUserOrders(phone: string): Promise<Order[]> {
  if (!phone) return [];
  const orders = await fetchAllOrders();
  return orders.filter((o) => o.customer_phone === phone);
}

export async function createOrder(
  payload: Omit<Order, '_id' | 'id' | 'createdAt' | 'updatedAt'> & {
    user_id?: string;
    email?: string;
    note?: string;
    voucherCode?: string;
  }
): Promise<Order> {
  const res = await fetchWithTimeout('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error('Đặt hàng thất bại. Vui lòng kiểm tra kết nối và thử lại.');
  }
  return (await res.json()) as Order;
}

export async function updateOrderStatus(orderId: string, status: string): Promise<Order> {
  const res = await fetchWithTimeout(`/api/orders?id=${encodeURIComponent(orderId)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error('Cập nhật trạng thái đơn hàng thất bại.');
  return (await res.json()) as Order;
}

export async function deleteOrder(orderId: string): Promise<void> {
  const res = await fetchWithTimeout(`/api/orders?id=${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Xóa đơn hàng thất bại.');
}

export async function fetchProvinces(): Promise<LocationItem[]> {
  try {
    const res = await fetchWithTimeout('https://provinces.open-api.vn/api/?depth=1');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function fetchDistricts(provinceCode: number): Promise<LocationItem[]> {
  try {
    const res = await fetchWithTimeout(`https://provinces.open-api.vn/api/p/${provinceCode}?depth=2`);
    if (!res.ok) return [];
    const data = (await res.json()) as { districts?: LocationItem[] };
    return Array.isArray(data.districts) ? data.districts : [];
  } catch {
    return [];
  }
}

export async function fetchWards(districtCode: number): Promise<LocationItem[]> {
  try {
    const res = await fetchWithTimeout(`https://provinces.open-api.vn/api/d/${districtCode}?depth=2`);
    if (!res.ok) return [];
    const data = (await res.json()) as { wards?: LocationItem[] };
    return Array.isArray(data.wards) ? data.wards : [];
  } catch {
    return [];
  }
}

// ==========================================
// CART, FAVORITES, SUPPORTS
// ==========================================
export async function fetchServerCart(username: string): Promise<CartItem[]> {
  if (!username) return [];
  try {
    const res = await fetchWithTimeout(`/api/cart?username=${encodeURIComponent(username)}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { cart?: CartItem[] };
    return Array.isArray(data.cart) ? data.cart : [];
  } catch {
    return [];
  }
}

export async function syncServerCart(username: string, cart: CartItem[]): Promise<void> {
  if (!username) return;
  await fetchWithTimeout('/api/cart', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, cart }),
  }).catch(() => {});
}

export async function fetchServerFavorites(username: string): Promise<Product[]> {
  if (!username) return [];
  try {
    const res = await fetchWithTimeout(`/api/favorites?username=${encodeURIComponent(username)}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { favorites?: Product[] };
    return Array.isArray(data.favorites) ? data.favorites : [];
  } catch {
    return [];
  }
}

export async function syncServerFavorites(username: string, favorites: Product[]): Promise<void> {
  if (!username) return;
  await fetchWithTimeout('/api/favorites', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, favorites }),
  }).catch(() => {});
}

export async function fetchSupports(): Promise<SupportTicket[]> {
  try {
    const res = await fetchWithTimeout('/api/supports');
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function submitSupportTicket(payload: {
  customer: string;
  phone: string;
  issue: string;
}): Promise<SupportTicket> {
  const res = await fetchWithTimeout('/api/supports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, status: 'Chưa trả lời' }),
  });
  if (!res.ok) {
    throw new Error('Gửi yêu cầu hỗ trợ thất bại. Vui lòng thử lại.');
  }
  return (await res.json()) as SupportTicket;
}

export async function replySupportTicket(id: string, admin_reply: string): Promise<SupportTicket> {
  const res = await fetchWithTimeout('/api/supports', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, admin_reply }),
  });
  if (!res.ok) throw new Error('Không thể gửi phản hồi.');
  return (await res.json()) as SupportTicket;
}

// ==========================================
// ADMIN CRUD HELPERS
// ==========================================
export async function createProduct(payload: Partial<Product>): Promise<void> {
  const res = await fetchWithTimeout('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Không thể thêm sản phẩm.');
}

export async function updateProduct(id: string, payload: Partial<Product>): Promise<void> {
  const res = await fetchWithTimeout(`/api/products?id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Không thể cập nhật sản phẩm.');
}

export async function deleteProduct(id: string): Promise<void> {
  const res = await fetchWithTimeout(`/api/products?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Không thể xóa sản phẩm.');
}

export async function createCategory(name: string): Promise<void> {
  const res = await fetchWithTimeout('/api/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error('Không thể thêm danh mục.');
}

export async function updateCategory(id: string, name: string): Promise<void> {
  const res = await fetchWithTimeout(`/api/categories?id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error('Không thể sửa danh mục.');
}

export async function deleteCategory(id: string): Promise<void> {
  const res = await fetchWithTimeout(`/api/categories?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Không thể xóa danh mục.');
}

export async function createProject(payload: Omit<ProjectItem, '_id'>): Promise<void> {
  const res = await fetchWithTimeout('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Không thể thêm dự án.');
}

export async function deleteProject(id: string): Promise<void> {
  const res = await fetchWithTimeout(`/api/projects?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Không thể xóa dự án.');
}

export async function createVoucher(payload: Partial<VoucherInfo>): Promise<void> {
  const res = await fetchWithTimeout('/api/vouchers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { message?: string }).message || 'Không thể tạo mã giảm giá.');
}

export async function updateVoucher(id: string, payload: Partial<VoucherInfo>): Promise<void> {
  const res = await fetchWithTimeout(`/api/vouchers?id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Không thể cập nhật mã giảm giá.');
}

export async function deleteVoucher(id: string): Promise<void> {
  const res = await fetchWithTimeout(`/api/vouchers?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Không thể xóa mã giảm giá.');
}

// ==========================================
// AI + LIVE SELLER CHATBOX
// ==========================================
const GUEST_CHAT_KEY = 'cios_mobile_chat_guest_key';

export async function getOrCreateMobileChatKey(userId?: string | number): Promise<string> {
  if (userId) return `user:${String(userId)}`;
  const existing = await AsyncStorage.getItem(GUEST_CHAT_KEY).catch(() => null);
  if (existing) return existing;
  const generated = `guest:${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
  await AsyncStorage.setItem(GUEST_CHAT_KEY, generated).catch(() => {});
  return generated;
}

export async function fetchCustomerChat(
  sessionKey: string,
  markRead = true
): Promise<{ conversation: ChatConversation; messages: ChatMessage[] }> {
  const res = await fetchWithTimeout(
    `/api/chat?sessionKey=${encodeURIComponent(sessionKey)}&markRead=${markRead ? '1' : '0'}`
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || 'Không thể tải cuộc trò chuyện.');
  }
  return {
    conversation: (data as { conversation?: ChatConversation }).conversation || { sessionKey, mode: 'ai' },
    messages: Array.isArray((data as { messages?: ChatMessage[] }).messages)
      ? ((data as { messages: ChatMessage[] }).messages)
      : [],
  };
}

export async function sendCustomerChatMessage(payload: {
  sessionKey: string;
  text: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
}): Promise<{ conversation: ChatConversation; messages: ChatMessage[] }> {
  const res = await fetchWithTimeout('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'send', ...payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || 'Không thể gửi tin nhắn.');
  }
  return {
    conversation: (data as { conversation?: ChatConversation }).conversation || {
      sessionKey: payload.sessionKey,
      mode: 'ai',
    },
    messages: Array.isArray((data as { messages?: ChatMessage[] }).messages)
      ? ((data as { messages: ChatMessage[] }).messages)
      : [],
  };
}

export async function switchChatMode(payload: {
  sessionKey?: string;
  conversationId?: string;
  mode: 'ai' | 'human';
  customerName?: string;
  customerPhone?: string;
}): Promise<{ conversation: ChatConversation; messages: ChatMessage[] }> {
  const res = await fetchWithTimeout('/api/chat', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || 'Không thể chuyển chế độ chat.');
  }
  return {
    conversation: (data as { conversation?: ChatConversation }).conversation || {
      sessionKey: payload.sessionKey || '',
      mode: payload.mode,
    },
    messages: Array.isArray((data as { messages?: ChatMessage[] }).messages)
      ? ((data as { messages: ChatMessage[] }).messages)
      : [],
  };
}

export async function fetchAdminChatList(): Promise<{
  conversations: ChatConversation[];
  totalUnread: number;
}> {
  const res = await fetchWithTimeout('/api/chat?scope=admin');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { conversations: [], totalUnread: 0 };
  return {
    conversations: Array.isArray((data as { conversations?: ChatConversation[] }).conversations)
      ? ((data as { conversations: ChatConversation[] }).conversations)
      : [],
    totalUnread: Number((data as { totalUnread?: number }).totalUnread || 0),
  };
}

export async function fetchAdminChatDetail(
  conversationId: string
): Promise<{ conversation: ChatConversation | null; messages: ChatMessage[] }> {
  const res = await fetchWithTimeout(
    `/api/chat?scope=admin&conversationId=${encodeURIComponent(conversationId)}`
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { conversation: null, messages: [] };
  return {
    conversation: (data as { conversation?: ChatConversation }).conversation || null,
    messages: Array.isArray((data as { messages?: ChatMessage[] }).messages)
      ? ((data as { messages: ChatMessage[] }).messages)
      : [],
  };
}

export async function sendAdminChatReply(
  conversationId: string,
  text: string
): Promise<{ conversation: ChatConversation | null; messages: ChatMessage[] }> {
  const res = await fetchWithTimeout('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'admin_reply', conversationId, text }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || 'Không thể gửi phản hồi.');
  }
  return {
    conversation: (data as { conversation?: ChatConversation }).conversation || null,
    messages: Array.isArray((data as { messages?: ChatMessage[] }).messages)
      ? ((data as { messages: ChatMessage[] }).messages)
      : [],
  };
}
