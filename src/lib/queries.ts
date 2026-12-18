import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import type { Category, Product, Subcategory, Guide } from './types';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setError(error.message);
        else setCategories(data ?? []);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { categories, loading, error };
}

export function useSubcategories() {
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    supabase
      .from('subcategories')
      .select('*')
      .order('name', { ascending: true })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setError(error.message);
        else setSubcategories(data ?? []);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { subcategories, loading, error };
}

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';

export function useProducts(opts: {
  categoryId?: string | null;
  subcategoryId?: string | null;
  search?: string;
  sort?: SortOption;
  featuredOnly?: boolean;
  limit?: number;
}) {
  const { categoryId, subcategoryId, search, sort = 'featured', featuredOnly, limit } = opts;
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    let query = supabase.from('products').select('*');
    if (categoryId) query = query.eq('category_id', categoryId);
    if (subcategoryId) query = query.eq('subcategory_id', subcategoryId);
    if (featuredOnly) query = query.eq('featured', true);
    if (search && search.trim()) {
      const q = search.trim().replace(/[%,()]/g, '');
      query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
    }
    if (sort === 'price-asc') query = query.order('price', { ascending: true });
    else if (sort === 'price-desc') query = query.order('price', { ascending: false });
    else if (sort === 'newest') query = query.order('created_at', { ascending: false });
    else query = query.order('featured', { ascending: false }).order('created_at', { ascending: false });
    if (limit) query = query.limit(limit);

    query.then(({ data, error }) => {
      if (!alive) return;
      if (error) {
        setError(error.message);
        setProducts([]);
      } else {
        setProducts((data ?? []) as Product[]);
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [categoryId, subcategoryId, search, sort, featuredOnly, limit]);

  return { products, loading, error };
}

export function useProductBySlug(slug: string | undefined) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!slug) {
      setProduct(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    supabase
      .from('products')
      .select('*')
      .eq('slug', slug)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setError(error.message);
        else setProduct(data);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  return { product, loading, error };
}

export function useGuides() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    supabase
      .from('guides')
      .select('*')
      .eq('published', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setError(error.message);
        else setGuides((data ?? []) as Guide[]);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { guides, loading, error };
}

export function useGuideBySlug(slug: string | undefined) {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (!slug) {
      setGuide(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    supabase
      .from('guides')
      .select('*')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!alive) return;
        if (error) setError(error.message);
        else setGuide(data);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  return { guide, loading, error };
}
