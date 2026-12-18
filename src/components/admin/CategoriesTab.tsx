import { useState } from 'react';
import { Plus, Pencil, Trash2, Loader2, Upload, ImageOff } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { slugify } from '@/lib/format';
import { resolveImageUrl } from '@/lib/images';
import { uploadToR2 } from '@/lib/upload';
import type { Category, Subcategory } from '@/lib/types';

interface Props {
  categories: Category[];
  subcategories: Subcategory[];
}

type CoverKind = { type: 'category'; id: string } | { type: 'subcategory'; id: string };

export default function CategoriesTab({ categories, subcategories }: Props) {
  const [catName, setCatName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingSub, setEditingSub] = useState<Subcategory | null>(null);
  const [subName, setSubName] = useState('');
  const [subCat, setSubCat] = useState('');

  // Cover photo uploads: keyed by which row is uploading, with progress.
  const [uploading, setUploading] = useState<CoverKind | null>(null);
  const [progress, setProgress] = useState(0);

  const mainCategories = categories.filter((c) => !c.parent_id);

  const uploadCover = async (
    file: File,
    kind: CoverKind,
    save: (url: string) => PromiseLike<{ error: { message: string } | null }>,
  ) => {
    setError(null);
    setUploading(kind);
    setProgress(0);
    try {
      const url = await uploadToR2(file, setProgress);
      const { error: err } = await save(url);
      if (err) throw new Error(err.message);
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
      setUploading(null);
    }
  };

  const uploadCategoryCover = (file: File, c: Category) =>
    uploadCover(file, { type: 'category', id: c.id }, (url) =>
      supabase.from('categories').update({ image_url: url }).eq('id', c.id),
    );

  const uploadSubCover = (file: File, s: Subcategory) =>
    uploadCover(file, { type: 'subcategory', id: s.id }, (url) =>
      supabase.from('subcategories').update({ image: url }).eq('id', s.id),
    );

  const removeCategoryCover = async (c: Category) => {
    setError(null);
    const { error: err } = await supabase.from('categories').update({ image_url: null }).eq('id', c.id);
    if (err) setError(err.message);
    else window.location.reload();
  };

  const removeSubCover = async (s: Subcategory) => {
    setError(null);
    const { error: err } = await supabase.from('subcategories').update({ image: null }).eq('id', s.id);
    if (err) setError(err.message);
    else window.location.reload();
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from('categories').insert({
      name: catName.trim(),
      slug: slugify(catName),
      sort_order: categories.length + 1,
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setCatName('');
    window.location.reload();
  };

  const deleteCategory = async (c: Category) => {
    if (!window.confirm(`Delete "${c.name}"? Products in it will be kept but unlinked.`)) return;
    const { error: err } = await supabase.from('categories').delete().eq('id', c.id);
    if (err) setError(err.message);
    else window.location.reload();
  };

  const saveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subCat) return;
    setBusy(true);
    setError(null);
    const payload = { name: subName.trim(), slug: slugify(subName), category_id: subCat };
    const { error: err } = editingSub
      ? await supabase.from('subcategories').update(payload).eq('id', editingSub.id)
      : await supabase.from('subcategories').insert(payload);
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setEditingSub(null);
    setSubName('');
    setSubCat('');
    window.location.reload();
  };

  const deleteSub = async (s: Subcategory) => {
    if (!window.confirm(`Delete "${s.name}"?`)) return;
    const { error: err } = await supabase.from('subcategories').delete().eq('id', s.id);
    if (err) setError(err.message);
    else window.location.reload();
  };

  const coverRowClass = (isUploading: boolean) =>
    `flex items-center gap-3 py-3${isUploading ? ' opacity-70' : ''}`;

  const coverThumb = (ref: string | null, alt: string, isUploading: boolean) =>
    ref && !isUploading ? (
      <img
        src={resolveImageUrl(ref)}
        alt={alt}
        loading="lazy"
        className="h-12 w-16 shrink-0 rounded-md border border-wood-900/10 object-cover"
      />
    ) : (
      <span
        className={`flex h-12 w-16 shrink-0 items-center justify-center rounded-md border border-dashed text-wood-900/30 ${
          isUploading ? 'border-gold-500 text-gold-600' : 'border-wood-900/20'
        }`}
      >
        {isUploading ? <Loader2 size={16} className="animate-spin" /> : <ImageOff size={16} />}
      </span>
    );

  const coverButtons = (
    kind: CoverKind,
    hasCover: boolean,
    onFile: (f: File) => void,
    onRemove: () => void,
  ) => (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <label
        className={`flex cursor-pointer items-center gap-1.5 rounded-lg border border-wood-900/15 px-3 py-1.5 text-xs font-semibold text-wood-900/70 transition-colors hover:bg-cream-dark hover:text-wood-900 ${
          uploading && uploading.type === kind.type && uploading.id === kind.id ? 'pointer-events-none' : ''
        }`}
      >
        <Upload size={12} />
        {hasCover ? 'Change Cover Photo' : 'Upload Cover Photo'}
        <input
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
            e.target.value = '';
          }}
        />
      </label>
      {hasCover && (
        <button
          type="button"
          onClick={onRemove}
          className="text-[11px] font-medium text-error/70 transition-colors hover:text-error"
        >
          Remove cover
        </button>
      )}
    </div>
  );

  const coverProgress = (active: boolean) =>
    active ? (
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-cream-dark">
        <div className="h-full rounded-full bg-gold-500 transition-all duration-200" style={{ width: `${progress}%` }} />
      </div>
    ) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-xl bg-white p-5 shadow-card">
        <h3 className="text-base font-bold text-wood-900">Categories</h3>
        <form onSubmit={addCategory} className="mt-3 flex flex-wrap gap-2">
          <input className="input flex-1" placeholder="New category name" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <button type="submit" disabled={busy} className="btn-gold">
            <Plus size={15} /> Add
          </button>
        </form>
        <ul className="mt-4 divide-y divide-wood-900/5">
          {mainCategories.map((c) => {
            const active = uploading?.type === 'category' && uploading.id === c.id;
            return (
              <li key={c.id} className={coverRowClass(!!active)}>
                {coverThumb(c.image_url ?? c.image, c.name, !!active)}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-wood-900">{c.name}</p>
                  {coverProgress(!!active)}
                </div>
                {coverButtons(
                  { type: 'category', id: c.id },
                  !!(c.image_url ?? c.image),
                  (f) => uploadCategoryCover(f, c),
                  () => removeCategoryCover(c),
                )}
                <button
                  onClick={() => deleteCategory(c)}
                  aria-label={`Delete ${c.name}`}
                  className="rounded-lg p-2 text-wood-900/60 hover:bg-error/10 hover:text-error"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-card">
        <h3 className="text-base font-bold text-wood-900">Subcategories</h3>
        <form onSubmit={saveSub} className="mt-3 flex flex-wrap gap-2">
          <input
            className="input flex-1"
            placeholder="Name"
            value={subName}
            onChange={(e) => setSubName(e.target.value)}
            required
          />
          <select className="input flex-1" value={subCat} onChange={(e) => setSubCat(e.target.value)} required>
            <option value="">Category…</option>
            {mainCategories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button type="submit" disabled={busy} className="btn-gold">
            {editingSub ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            {editingSub ? 'Save' : 'Add'}
          </button>
          {editingSub && (
            <button type="button" className="btn-outline" onClick={() => { setEditingSub(null); setSubName(''); setSubCat(''); }}>
              Cancel
            </button>
          )}
        </form>
        <ul className="mt-4 divide-y divide-wood-900/5">
          {subcategories.map((s) => {
            const active = uploading?.type === 'subcategory' && uploading.id === s.id;
            return (
              <li key={s.id} className={coverRowClass(!!active)}>
                {coverThumb(s.image, s.name, !!active)}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-wood-900">
                    {s.name}
                    <span className="ml-1.5 text-xs text-wood-900/40">
                      {categories.find((c) => c.id === s.category_id)?.name}
                    </span>
                  </p>
                  {coverProgress(!!active)}
                </div>
                {coverButtons(
                  { type: 'subcategory', id: s.id },
                  !!s.image,
                  (f) => uploadSubCover(f, s),
                  () => removeSubCover(s),
                )}
                <div className="flex shrink-0">
                  <button
                    onClick={() => { setEditingSub(s); setSubName(s.name); setSubCat(s.category_id); }}
                    aria-label={`Edit ${s.name}`}
                    className="rounded-lg p-2 text-wood-900/60 hover:bg-gold-100 hover:text-gold-600"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => deleteSub(s)}
                    aria-label={`Delete ${s.name}`}
                    className="rounded-lg p-2 text-wood-900/60 hover:bg-error/10 hover:text-error"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      {error && <p className="rounded-lg bg-error/10 p-3 text-sm text-error lg:col-span-2">{error}</p>}
    </div>
  );
}
