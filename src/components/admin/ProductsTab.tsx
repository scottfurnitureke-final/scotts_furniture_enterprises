import { useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatKES, slugify, stripToFilename } from '@/lib/format';
import { SUPABASE_URL, R2_PUBLIC_URL } from '@/lib/config';
import type { Category, Product, Subcategory } from '@/lib/types';

const EMPTY = {
  name: '',
  description: '',
  price: '',
  old_price: '',
  category_id: '',
  subcategory_id: '',
  image_url: '',
  stock: '0',
  featured: false,
};

interface Props {
  products: Product[];
  categories: Category[];
  subcategories: Subcategory[];
}

export default function ProductsTab({ products, categories, subcategories }: Props) {
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY });
    setShowForm(true);
    setSaveError(null);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description ?? '',
      price: String(p.price),
      old_price: p.old_price ? String(p.old_price) : '',
      category_id: p.category_id ?? '',
      subcategory_id: p.subcategory_id ?? '',
      image_url: p.image_url ?? '',
      stock: String(p.stock),
      featured: p.featured,
    });
    setShowForm(true);
    setSaveError(null);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);
    const payload = {
      name: form.name.trim(),
      slug: editing ? editing.slug : slugify(form.name),
      description: form.description.trim() || null,
      price: parseFloat(form.price) || 0,
      old_price: form.old_price ? parseFloat(form.old_price) : null,
      category_id: form.category_id || null,
      subcategory_id: form.subcategory_id || null,
      image_url: form.image_url.trim() || null,
      stock: parseInt(form.stock, 10) || 0,
      featured: form.featured,
    };
    const { error } = editing
      ? await supabase.from('products').update(payload).eq('id', editing.id)
      : await supabase.from('products').insert(payload);
    setSaving(false);
    if (error) {
      setSaveError(error.message);
      return;
    }
    setShowForm(false);
    window.location.reload();
  };

  const remove = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    await supabase.from('products').delete().eq('id', p.id);
    window.location.reload();
  };

  const uploadPhoto = (file: File) => {
    setSaveError(null);
    setUploading(true);
    setUploadProgress(0);

    const fd = new FormData();
    fd.append('file', file);
    fd.append('path', `${Date.now()}-${slugify(file.name.replace(/\.[^.]+$/, ''))}`);

    const xhr = new XMLHttpRequest();
    const url = `${(SUPABASE_URL ?? '').replace(/\/+$/, '')}/functions/v1/r2-upload`;
    xhr.open('POST', url);
    xhr.timeout = 60_000;
    xhr.ontimeout = () => {
      setUploading(false);
      setSaveError('Upload timed out after 60 seconds. Try a smaller image or check your connection.');
    };
    // Attach the caller's access token so the function's JWT check passes.
    supabase.auth.getSession().then(({ data }) => {
      const token = data.session?.access_token;
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.send(fd);
    });

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      setUploading(false);
      setUploadProgress(100);
      try {
        const body = JSON.parse(xhr.responseText || '{}') as { filename?: string; url?: string; error?: string };
        if (xhr.status >= 200 && xhr.status < 300 && body.filename) {
          setForm((f) => ({ ...f, image_url: body.filename! }));
        } else if (xhr.status === 401 || xhr.status === 403) {
          setSaveError('Your admin session expired. Sign in again and retry the upload.');
        } else {
          setSaveError(body.error || `Upload failed (${xhr.status}).`);
          // Surface the raw server response for debugging (console only).
          console.error(`[r2-upload] ${xhr.status} ${url}`, xhr.responseText);
        }
      } catch {
        console.error(`[r2-upload] ${xhr.status} ${url} — unparseable response:`, xhr.responseText);
        setSaveError(`Upload failed (${xhr.status}). Unexpected server response.`);
      }
    };
    xhr.onerror = () => {
      setUploading(false);
      console.error(`[r2-upload] Network/CORS failure calling ${url}. If the browser log shows a CORS error, confirm the function is deployed and reachable.`);
      setSaveError(
        `Upload failed — could not reach the upload service. Check your connection; if it persists the upload service may be unavailable.`,
      );
    };
  };

  return (
    <div>
      <button onClick={openNew} className="btn-gold">
        <Plus size={16} /> Add Product
      </button>

      {showForm && (
        <form onSubmit={save} className="mt-4 rounded-xl bg-white p-5 shadow-card">
          <h2 className="mb-4 text-lg font-bold text-wood-900">
            {editing ? `Edit: ${editing.name}` : 'New Product'}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="p-name">Name</label>
              <input id="p-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div>
              <label className="label" htmlFor="p-price">Price (KSh)</label>
              <input id="p-price" type="number" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            </div>
            <div>
              <label className="label" htmlFor="p-old">Old Price (optional)</label>
              <input id="p-old" type="number" className="input" value={form.old_price} onChange={(e) => setForm({ ...form, old_price: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="p-stock">Stock (0 = Out of Stock)</label>
              <input id="p-stock" type="number" className="input" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="p-cat">Category</label>
              <select id="p-cat" className="input" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value, subcategory_id: '' })}>
                <option value="">—</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="p-sub">Subcategory</label>
              <select id="p-sub" className="input" value={form.subcategory_id} onChange={(e) => setForm({ ...form, subcategory_id: e.target.value })}>
                <option value="">—</option>
                {subcategories.filter((s) => !form.category_id || s.category_id === form.category_id).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="p-img">Photo (upload or paste URL)</label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="btn-outline cursor-pointer">
                  {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                  {uploading ? 'Uploading…' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadPhoto(f);
                    }}
                  />
                </label>
                <input
                  id="p-img"
                  className="input flex-1"
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  placeholder="sofa-3-seater.webp or https://…"
                />
              </div>
              {uploading && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream-dark">
                    <div
                      className="h-full rounded-full bg-gold-500 transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-wood-900/60">{uploadProgress}%</span>
                </div>
              )}
              <p className="mt-1 text-xs text-wood-900/50">
                Uploads go to your Cloudflare R2 bucket; only the filename is saved here.
              </p>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="p-desc">Description</label>
              <textarea id="p-desc" className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-wood-900">
              <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-[#F5B301]" />
              Featured product
            </label>
          </div>
          {saveError && <p className="mt-4 rounded-lg bg-error/10 p-3 text-sm text-error">{saveError}</p>}
          <div className="mt-5 flex gap-2">
            <button type="submit" disabled={saving} className="btn-gold">
              {saving ? 'Saving…' : 'Save Product'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      <div className="mt-4 overflow-x-auto rounded-xl bg-white shadow-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-wood-900/10 bg-cream-dark/60 text-xs uppercase tracking-wide text-wood-900/60">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-wood-900/5">
            {products.map((p) => (
              <tr key={p.id} className="hover:bg-cream/50">
                <td className="px-4 py-3 font-medium text-wood-900">{p.name}</td>
                <td className="px-4 py-3">{formatKES(p.price)}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${p.stock > 0 ? 'bg-success/10 text-success' : 'bg-error/10 text-error'}`}>
                    {p.stock > 0 ? `In Stock (${p.stock})` : 'Out of Stock'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    <button onClick={() => openEdit(p)} aria-label={`Edit ${p.name}`} className="rounded-lg p-2 text-wood-900/60 hover:bg-gold-100 hover:text-gold-600">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => remove(p)} aria-label={`Delete ${p.name}`} className="rounded-lg p-2 text-wood-900/60 hover:bg-error/10 hover:text-error">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
