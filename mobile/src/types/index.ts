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
  product_id: string;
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
}

export interface StoreSettings {
  saleDays?: string;
  saleDiscount?: number;
  feeHCM?: number;
  feeSouth?: number;
  feeOther?: number;
}
