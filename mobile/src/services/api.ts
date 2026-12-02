import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  CartItem,
  Category,
  Order,
  Product,
  ProjectItem,
  ReviewItem,
  StoreSettings,
  User,
  VoucherInfo,
} from '../types';

const API_BASE_URL = 'https://cios-vert.vercel.app';
const REQUEST_TIMEOUT_MS = 10000;

const CACHE_KEYS = {
  PRODUCTS: 'cios_cache_products',
  CATEGORIES: 'cios_cache_categories',
  PROJECTS: 'cios_cache_projects',
  SETTINGS: 'cios_cache_settings',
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
    return await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithCache<T>(path: string, cacheKey: string, fallback: T): Promise<{ data: T; fromCache: boolean }> {
  try {
    const res = await fetchWithTimeout(path);
    if (!res.ok) {
      throw new Error('request_failed');
    }
    const data = (await res.json()) as T;
    await AsyncStorage.setItem(cacheKey, JSON.stringify(data)).catch(() => {});
    return { data, fromCache: false };
  } catch {
    const cachedRaw = await AsyncStorage.getItem(cacheKey).catch(() => null);
    if (cachedRaw) {
      try {
        return { data: JSON.parse(cachedRaw) as T, fromCache: true };
      } catch {
        // Ignore malformed cache
      }
    }
    return { data: fallback, fromCache: true };
  }
}

export async function fetchProducts(): Promise<{ data: Product[]; fromCache: boolean }> {
  return fetchJsonWithCache<Product[]>('/api/products', CACHE_KEYS.PRODUCTS, []);
}

export async function fetchCategories(): Promise<{ data: Category[]; fromCache: boolean }> {
  return fetchJsonWithCache<Category[]>('/api/categories', CACHE_KEYS.CATEGORIES, []);
}

export async function fetchProjects(): Promise<{ data: ProjectItem[]; fromCache: boolean }> {
  return fetchJsonWithCache<ProjectItem[]>('/api/projects', CACHE_KEYS.PROJECTS, []);
}

export async function fetchSettings(): Promise<StoreSettings> {
  const { data } = await fetchJsonWithCache<StoreSettings>('/api/settings', CACHE_KEYS.SETTINGS, {
    feeHCM: 30000,
    feeSouth: 50000,
    feeOther: 80000,
  });
  return data;
}

export async function fetchReviews(productId: string): Promise<ReviewItem[]> {
  try {
    const res = await fetchWithTimeout(`/api/reviews?product_id=${encodeURIComponent(productId)}`);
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

export async function loginUser(usernameOrEmail: string, password: string): Promise<User> {
  const res = await fetchWithTimeout('/api/users');
  if (!res.ok) {
    throw new Error('Không thể kết nối máy chủ. Vui lòng kiểm tra lại mạng.');
  }
  const users = (await res.json()) as Array<User & { password?: string }>;
  const normalized = usernameOrEmail.trim();
  const matched = users.find(
    (u) => (u.username === normalized || u.email === normalized) && u.password === password
  );
  if (!matched) {
    throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
  }
  const safeUser: User = { ...matched };
  delete (safeUser as { password?: string }).password;
  return safeUser;
}

export async function registerUser(payload: {
  full_name: string;
  username: string;
  phone: string;
  email: string;
  password: string;
}): Promise<User> {
  const checkRes = await fetchWithTimeout('/api/users');
  if (!checkRes.ok) {
    throw new Error('Không thể kiểm tra tài khoản lúc này. Vui lòng thử lại.');
  }
  const existingUsers = (await checkRes.json()) as User[];
  const conflict = existingUsers.find(
    (u) =>
      u.username.toLowerCase() === payload.username.trim().toLowerCase() ||
      u.email.toLowerCase() === payload.email.trim().toLowerCase()
  );
  if (conflict) {
    throw new Error('Tên đăng nhập hoặc Email đã được sử dụng.');
  }

  const createRes = await fetchWithTimeout('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: payload.username.trim(),
      full_name: payload.full_name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      password: payload.password,
      role: '0',
    }),
  });
  if (!createRes.ok) {
    throw new Error('Đăng ký tài khoản thất bại. Vui lòng thử lại.');
  }
  const created = (await createRes.json()) as User & { password?: string };
  const safeUser: User = { ...created };
  delete (safeUser as { password?: string }).password;
  return safeUser;
}

export async function updateUserProfile(
  userId: string,
  payload: { username: string; phone: string; email: string }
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

export async function fetchUserOrders(phone: string): Promise<Order[]> {
  if (!phone) return [];
  const res = await fetchWithTimeout('/api/orders');
  if (!res.ok) return [];
  const orders = (await res.json()) as Order[];
  return Array.isArray(orders) ? orders.filter((o) => o.customer_phone === phone) : [];
}

export async function createOrder(payload: Omit<Order, '_id' | 'id' | 'createdAt'> & { user_id?: string; email?: string; note?: string }): Promise<Order> {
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

export async function validateVoucher(code: string): Promise<VoucherInfo> {
  const res = await fetchWithTimeout(`/api/vouchers?code=${encodeURIComponent(code.trim().toUpperCase())}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { message?: string }).message || 'Mã giảm giá không hợp lệ.');
  }
  return data as VoucherInfo;
}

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

export async function submitSupportTicket(payload: {
  customer: string;
  phone: string;
  issue: string;
}): Promise<void> {
  const res = await fetchWithTimeout('/api/supports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, status: 'Chưa trả lời' }),
  });
  if (!res.ok) {
    throw new Error('Gửi yêu cầu hỗ trợ thất bại. Vui lòng thử lại.');
  }
}
