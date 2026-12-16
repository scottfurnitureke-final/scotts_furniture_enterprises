import { useState } from 'react';
import { Plus, Pencil, Trash2, Upload, Loader2, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatKES, slugify, stripToFilename } from '@/lib/format';
import { SUPABASE_URL, R2_PUBLIC_URL } from '@/lib/config';
import { resolveImageUrl } from '@/lib/images';
import type { Category, Product, Subcategory } from '@/lib/types';

const EMPTY = {
  name: '',
  description: '',
  price: '',
  old_price: '',
  category_id: '',
  subcategory_id: '',
  photos: ['', '', '', ''] as string[],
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
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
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
      photos: [
        p.image_url ?? '',
        ...(p.images ?? []),
        '', '', '', '',
      ].slice(0, 4) as string[],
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
    const photos = form.photos.map((p) => p.trim()).filter(Boolean).slice(0, 4);
    const payload = {
      name: form.name.trim(),
      slug: editing ? editing.slug : slugify(form.name),
      description: form.description.trim() || null,
      price: parseFloat(form.price) || 0,
      old_price: form.old_price ? parseFloat(form.old_price) : null,
      category_id: form.category_id || null,
      subcategory_id: form.subcategory_id || null,
      image_url: photos[0] ?? null,
      images: photos.slice(1),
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

  const uploadPhoto = async (file: File, slot: number) => {
    setSaveError(null);
    setUploadingSlot(slot);
    setUploadProgress(0);

    const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
    if (!ALLOWED.includes(file.type)) {
      setUploadingSlot(null);
      setSaveError('Only JPG, PNG or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadingSlot(null);
      setSaveError('Image is larger than 5 MB. Please choose a smaller file.');
      return;
    }

    const endpoint = `${(SUPABASE_URL ?? '').replace(/\/+$/, '')}/functions/v1/r2-upload`;

    try {
      // Step 1: ask the upload service for a short-lived presigned PUT URL.
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setUploadingSlot(null);
        setSaveError('Your admin session expired. Sign in again and retry the upload.');
        return;
      }

      const signRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ filename: file.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9.-]/g, ''), contentType: file.type }),
      });

      if (!signRes.ok) {
        const body = (await signRes.json().catch(() => null)) as
          | { error?: string; missing?: string[] }
          | null;
        if (signRes.status === 500 && body?.missing) {
          console.error('[r2-upload] Upload service not configured. Missing env vars:', body.missing);
          setSaveError('Upload service not configured. The R2 credentials are missing on the server.');
        } else if (signRes.status === 401 || signRes.status === 403) {
          setSaveError('Your admin session expired. Sign in again and retry the upload.');
        } else {
          console.error(`[r2-upload] ${signRes.status} ${endpoint}`, body);
          setSaveError(body?.error || `Could not start the upload (${signRes.status}).`);
        }
        setUploadingSlot(null);
        return;
      }

      const sign = (await signRes.json()) as { filename: string; uploadUrl?: string; url?: string; publicUrl?: string };
    const uploadUrl = sign?.uploadUrl ?? sign?.url;
      if (!uploadUrl || !sign?.filename) {
        console.error('[r2-upload] unexpected presign response', sign);
        setSaveError('Unexpected response from the upload service.');
        setUploadingSlot(null);
        return;
      }

      // Step 2: PUT the file straight to R2 with progress tracking.
      await new Promise<void>((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', uploadUrl);
        xhr.timeout = 120_000;
        xhr.setRequestHeader('Content-Type', file.type);
        xhr.ontimeout = () => {
          setUploadingSlot(null);
          setSaveError('Upload timed out. Check your connection and try again.');
          resolve();
        };
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) setUploadProgress(Math.round((e.loaded / e.total) * 100));
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadProgress(100);
            setForm((f) => {
              const photos = [...f.photos];
              photos[slot] = sign.filename;
              return { ...f, photos };
            });
          } else {
            console.error(`[r2-upload] R2 PUT ${xhr.status}`, xhr.responseText);
            setSaveError(
              xhr.status === 403
                ? 'R2 rejected the upload (signature or CORS). Confirm the bucket CORS policy allows PUT from this site.'
                : `Upload failed (${xhr.status}).`,
            );
          }
          setUploadingSlot(null);
          resolve();
        };
        xhr.onerror = () => {
          console.error(`[r2-upload] Network/CORS failure on PUT to R2. Confirm bucket CORS allows PUT from ${window.location.origin}.`);
          setSaveError('Upload failed — the browser could not reach the storage service (CORS).');
          setUploadingSlot(null);
          resolve();
        };
        xhr.send(file);
      });
    } catch (err) {
      console.error('[r2-upload] unexpected failure', err);
      setSaveError(err instanceof Error ? err.message : 'Upload failed.');
      setUploadingSlot(null);
    }
  };

  const setPhoto = (slot: number, value: string) => {
    setForm((f) => {
      const photos = [...f.photos];
      photos[slot] = value;
      return { ...f, photos };
    });
  };

  const removePhoto = (slot: number) => {
    setForm((f) => {
      const photos = [...f.photos];
      photos.splice(slot, 1);
      while (photos.length < 4) photos.push('');
      return { ...f, photos };
    });
  };

  const movePhoto = (slot: number, dir: -1 | 1) => {
    setForm((f) => {
      const photos = [...f.photos];
      const target = slot + dir;
      if (target < 0 || target >= 4) return f;
      [photos[slot], photos[target]] = [photos[target], photos[slot]];
      return { ...f, photos };
    });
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
              <span className="label">Photos (Photo 1 is the main photo — up to 4)</span>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {form.photos.map((photo, slot) => (
                  <div key={slot} className="rounded-lg border border-wood-900/10 bg-cream/40 p-2">
                    <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-wood-900/60">
                      {slot === 0 ? 'Photo 1 · Main' : `Photo ${slot + 1}`}
                    </p>
                    {photo ? (
                      <div className="relative">
                        <img
                          src={resolveImageUrl(photo)}
                          alt={`Photo ${slot + 1}`}
                          className="aspect-square w-full rounded-md object-cover"
                        />
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => movePhoto(slot, -1)}
                              disabled={slot === 0}
                              aria-label="Move left"
                              className="rounded p-1 text-wood-900/50 hover:bg-wood-900/5 hover:text-wood-900 disabled:opacity-30"
                            >
                              <ChevronLeft size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => movePhoto(slot, 1)}
                              disabled={slot === 3 || (!form.photos[slot + 1] && slot !== 0)}
                              aria-label="Move right"
                              className="rounded p-1 text-wood-900/50 hover:bg-wood-900/5 hover:text-wood-900 disabled:opacity-30"
                            >
                              <ChevronRight size={14} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removePhoto(slot)}
                            aria-label="Remove photo"
                            className="rounded p-1 text-error hover:bg-error/10"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <label className="mt-1 flex cursor-pointer items-center justify-center gap-1 rounded-md border border-wood-900/15 py-1 text-[11px] font-semibold text-wood-900/70 hover:bg-cream-dark">
                          <Upload size={11} /> Replace
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) uploadPhoto(f, slot);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    ) : (
                      <label
                        className={`flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-md border-2 border-dashed border-wood-900/20 text-wood-900/40 hover:border-gold-500 hover:text-gold-600 ${
                          uploadingSlot === slot ? 'border-gold-500 text-gold-600' : ''
                        }`}
                      >
                        {uploadingSlot === slot ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
                        <span className="text-[11px] font-semibold">
                          {uploadingSlot === slot ? `${uploadProgress}%` : 'Upload'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) uploadPhoto(f, slot);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    )}
                  </div>
                ))}
              </div>
              {uploadingSlot !== null && (
                <div className="mt-2 flex items-center gap-2">
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream-dark">
                    <div
                      className="h-full rounded-full bg-gold-500 transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-wood-900/60">Uploading photo {uploadingSlot + 1}… {uploadProgress}%</span>
                </div>
              )}
              <p className="mt-1 text-xs text-wood-900/50">
                Uploads go to your Cloudflare R2 bucket; only the filename is saved here. Photo 1 shows first everywhere.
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
                <td className="px-4 py-3 font-medium text-wood-900">
                  <div className="flex items-center gap-2">
                    {p.image_url && (
                      <img
                        src={resolveImageUrl(p.image_url)}
                        alt=""
                        loading="lazy"
                        className="h-9 w-9 rounded-md object-cover"
                      />
                    )}
                    <span>{p.name}</span>
                  </div>
                </td>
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
