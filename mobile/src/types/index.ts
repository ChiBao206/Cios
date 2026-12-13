export interface Category {
  _id?: string;
  id?: string | number;
  name: string;
}

export interface Product {
  _id?: string;
  id?: string | number;
  category_id?: string | number;
  category?: string;
  name: string;
  price: number | string;
  old_price?: number | string;
  image?: string;
  img?: string;
  image_url?: string;
  images?: string[];
  description?: string;
  resolution?: string | null;
  quantity?: number | string;
  stock?: number | string;
  sold?: number;
}

export interface CartItem extends Product {
  cartQty: number;
}

export interface User {
  _id?: string;
  id?: string | number;
  username: string;
  full_name?: string;
  email: string;
  phone?: string;
  role?: string;
  avatar?: string;
  image?: string;
  authProvider?: string;
}

export interface OrderItem {
  _id?: string;
  id?: string | number;
  name: string;
  price: number;
  cartQty?: number;
  quantity?: number;
  image?: string;
}

export interface Order {
  _id?: string;
  id?: string;
  user_id?: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  payment_method?: string;
  subtotal?: number;
  discount?: number;
  shipping_fee?: number;
  total_money: number;
  status?: string;
  items?: OrderItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ProjectItem {
  _id?: string;
  title: string;
  description: string;
  details: string[];
  images: string[];
}

export interface ReviewItem {
  _id?: string;
  product_id?: string;
  productId?: string;
  username?: string;
  customer_name?: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

export interface VoucherInfo {
  _id?: string;
  code: string;
  discountPercent?: number;
  discountAmount?: number;
  minOrderValue?: number;
  maxUsage?: number;
  usedCount?: number;
  expireDate?: string;
  isActive?: boolean;
}

export interface StoreSettings {
  saleDays?: string;
  saleDiscount?: number;
  feeHCM?: number;
  feeSouth?: number;
  feeOther?: number;
}

export interface SupportTicket {
  _id?: string;
  customer: string;
  phone: string;
  issue: string;
  status?: string;
  admin_reply?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LocationItem {
  code: number;
  name: string;
}

export type AppLanguage =
  | 'vi'
  | 'en'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'fr'
  | 'de'
  | 'es'
  | 'pt'
  | 'ru'
  | 'th'
  | 'id'
  | 'hi'
  | 'ar';

export interface AppPreferences {
  language: AppLanguage;
  notifyOrders: boolean;
  notifyPromotions: boolean;
  notifySupportReplies: boolean;
  saveSearchHistory: boolean;
  syncCloudData: boolean;
}

export interface ChatProductCard {
  id: string;
  name: string;
  price: number;
  old_price?: number;
  image?: string;
  sold?: number;
  quantity?: number;
}

export interface ChatMessage {
  _id?: string;
  sender: 'user' | 'ai' | 'admin' | 'system';
  senderName?: string;
  text: string;
  products?: ChatProductCard[];
  createdAt?: string;
}

export interface ChatConversation {
  _id?: string;
  sessionKey: string;
  userId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  mode: 'ai' | 'human';
  lastMessage?: string;
  lastSender?: string;
  unreadAdmin?: number;
  unreadUser?: number;
  lastMessageAt?: string;
}
