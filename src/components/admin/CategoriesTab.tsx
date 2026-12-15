import { useState } from 'react';
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { slugify } from '@/lib/format';
import type { Category, Subcategory } from '@/lib/types';

interface Props {
  categories: Category[];
  subcategories: Subcategory[];
}

export default function CategoriesTab({ categories, subcategories }: Props) {
  const [catName, setCatName] = useState('');
  const [catImage, setCatImage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingSub, setEditingSub] = useState<Subcategory | null>(null);
  const [subName, setSubName] = useState('');
  const [subCat, setSubCat] = useState('');

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from('categories').insert({
      name: catName.trim(),
      slug: slugify(catName),
      image: catImage.trim() || null,
      sort_order: categories.length + 1,
    });
    setBusy(false);
    if (err) {
      setError(err.message);
      return;
    }
    setCatName('');
    setCatImage('');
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

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-xl bg-white p-5 shadow-card">
        <h3 className="text-base font-bold text-wood-900">Categories</h3>
        <form onSubmit={addCategory} className="mt-3 flex flex-wrap gap-2">
          <input className="input flex-1" placeholder="New category name" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <input className="input flex-1" placeholder="Image URL (optional)" value={catImage} onChange={(e) => setCatImage(e.target.value)} />
          <button type="submit" disabled={busy} className="btn-gold">
            <Plus size={15} /> Add
          </button>
        </form>
        <ul className="mt-4 divide-y divide-wood-900/5">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
              <span className="font-medium text-wood-900">{c.name}</span>
              <div className="flex gap-1.5">
                <button
                  onClick={() => deleteCategory(c)}
                  aria-label={`Delete ${c.name}`}
                  className="rounded-lg p-2 text-wood-900/60 hover:bg-error/10 hover:text-error"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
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
            {categories.map((c) => (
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
          {subcategories.map((s) => (
            <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
              <span className="text-wood-900">
                {s.name}
                <span className="ml-1.5 text-xs text-wood-900/40">
                  {categories.find((c) => c.id === s.category_id)?.name}
                </span>
              </span>
              <div className="flex gap-1.5">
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
          ))}
        </ul>
      </div>
      {error && <p className="rounded-lg bg-error/10 p-3 text-sm text-error lg:col-span-2">{error}</p>}
    </div>
  );
}
