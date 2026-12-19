export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  parent_id: string | null;
  image: string | null;
  image_url: string | null;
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
  delivery_option: string | null;
  delivery_fee: number | null;
  payment_method: string | null;
  mpesa_code: string | null;
  mpesa_amount: number | null;
  notes: string | null;
  created_at: string;
}

export interface Guide {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image: string | null;
  category_tag: string | null;
  meta_description: string | null;
  published: boolean;
  created_at: string;
}
