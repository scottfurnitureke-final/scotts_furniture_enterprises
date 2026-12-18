export interface Category {
  id: string;
  name: string;
  slug: string;
  image: string | null;
  image_url: string | null;
  parent_id: string | null;
  description: string | null;
  sort_order: number;
}

export interface Subcategory {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  image: string | null;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  old_price: number | null;
  category_id: string | null;
  subcategory_id: string | null;
  image_url: string | null;
  images: string[];
  stock: number;
  featured: boolean;
  created_at: string;
}

export interface CartItem {
  product: Product;
  qty: number;
}

export interface OrderRecord {
  id: string;
  customer_name: string;
  phone: string;
  location: string;
  items: { product_id?: string; name: string; price: number; qty: number }[];
  total: number;
  status: string;
  created_at: string;
  delivery_location?: string | null;
  delivery_address?: string | null;
  delivery_option?: 'pickup' | 'delivery' | null;
  delivery_fee?: number | null;
  payment_method?: 'on_delivery' | 'mpesa' | null;
  mpesa_code?: string | null;
  mpesa_amount?: number | null;
  notes?: string | null;
}
