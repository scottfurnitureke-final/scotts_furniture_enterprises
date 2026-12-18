import { useEffect, useState } from 'react';
import { Loader2, Upload } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSettings } from '@/lib/settings';
import { compressImage } from '@/lib/compress';

export default function SettingsTab() {
  const { settings, loading } = useSettings();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerStatus, setBannerStatus] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    const { error: err } = await supabase
      .from('site_settings')
      .update({
        site_name: form.site_name.trim(),
        hero_title: form.hero_title.trim(),
        hero_subtitle: form.hero_subtitle.trim(),
        hero_banner_url: form.hero_banner_url.trim(),
        phone: form.phone.trim(),
        location_address: form.location_address.trim(),
        facebook_url: form.facebook_url.trim(),
        instagram_url: form.instagram_url.trim(),
        tiktok_url: form.tiktok_url.trim(),
        whatsapp_number: form.whatsapp_number.replace(/\D/g, ''),
        mpesa_paybill: form.mpesa_paybill.trim(),
        mpesa_account: form.mpesa_account.trim(),
        email_help: form.email_help.trim(),
        email_director: form.email_director.trim(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1);
    setSaving(false);
    if (err) {
      setError(err.message);
      return;
    }
    setSaved(true);
    window.location.reload();
  };

  const uploadBanner = async (file: File) => {
    setBannerStatus('Optimizing & uploading…');
    setError(null);
    try {
      const compressed = await compressImage(file);
      const fd = new FormData();
      fd.append('file', compressed);
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: fd,
      });
      const body = (await res.json().catch(() => null)) as { publicUrl?: string; url?: string; error?: string } | null;
      const url = body?.publicUrl ?? body?.url;
      if (!res.ok || !url) {
        setBannerStatus(null);
        setError(body?.error || `Banner upload failed (${res.status}).`);
        return;
      }
      setForm((f) => ({ ...f, hero_banner_url: url }));
      setBannerStatus('Banner uploaded — remember to Save Settings.');
    } catch {
      setBannerStatus(null);
      setError('Banner upload failed — could not reach the upload service.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-gold-500" size={28} />
      </div>
    );
  }

  return (
    <form onSubmit={save} className="max-w-xl rounded-xl bg-white p-5 shadow-card">
      <h3 className="text-base font-bold text-wood-900">Store Settings</h3>
      <p className="mt-1 text-xs text-wood-900/50">
        These appear across the storefront: WhatsApp buttons, the M-PESA block at checkout, and
        the footer/contact emails.
      </p>
      <div className="mt-4 space-y-4">
        <div>
          <label className="label" htmlFor="s-name">Site Name</label>
          <input id="s-name" className="input" value={form.site_name} onChange={(e) => setForm({ ...form, site_name: e.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="s-hero-title">Hero Title</label>
          <input id="s-hero-title" className="input" value={form.hero_title} onChange={(e) => setForm({ ...form, hero_title: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="s-hero-sub">Hero Subtitle</label>
          <textarea id="s-hero-sub" className="input min-h-16" value={form.hero_subtitle} onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="s-hero-img">Hero Banner URL (image shown behind the hero)</label>
          <input id="s-hero-img" className="input" value={form.hero_banner_url} onChange={(e) => setForm({ ...form, hero_banner_url: e.target.value })} />
          <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-wood-900/15 px-3 py-1.5 text-xs font-semibold text-wood-900/70 hover:bg-cream-dark">
            <Upload size={13} /> Upload banner image
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void uploadBanner(f);
                e.target.value = '';
              }}
            />
          </label>
          {bannerStatus && <p className="mt-1 text-xs text-wood-900/60">{bannerStatus}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="s-phone">Phone</label>
            <input id="s-phone" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="s-wa">WhatsApp Number (digits with country code)</label>
            <input id="s-wa" className="input" value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} required />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="s-addr">Location / Address</label>
          <input id="s-addr" className="input" value={form.location_address} onChange={(e) => setForm({ ...form, location_address: e.target.value })} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="s-fb">Facebook URL</label>
            <input id="s-fb" className="input" value={form.facebook_url} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="s-ig">Instagram URL</label>
            <input id="s-ig" className="input" value={form.instagram_url} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="s-tt">TikTok URL</label>
            <input id="s-tt" className="input" value={form.tiktok_url} onChange={(e) => setForm({ ...form, tiktok_url: e.target.value })} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="s-paybill">M-PESA Paybill</label>
            <input id="s-paybill" className="input" value={form.mpesa_paybill} onChange={(e) => setForm({ ...form, mpesa_paybill: e.target.value })} required />
          </div>
          <div>
            <label className="label" htmlFor="s-account">M-PESA Account</label>
            <input id="s-account" className="input" value={form.mpesa_account} onChange={(e) => setForm({ ...form, mpesa_account: e.target.value })} required />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="s-help">Help Email</label>
          <input id="s-help" type="email" className="input" value={form.email_help} onChange={(e) => setForm({ ...form, email_help: e.target.value })} required />
        </div>
        <div>
          <label className="label" htmlFor="s-dir">Director Email</label>
          <input id="s-dir" type="email" className="input" value={form.email_director} onChange={(e) => setForm({ ...form, email_director: e.target.value })} required />
        </div>
      </div>
      {error && <p className="mt-4 rounded-lg bg-error/10 p-3 text-sm text-error">{error}</p>}
      {saved && !error && <p className="mt-4 rounded-lg bg-success/10 p-3 text-sm text-success">Settings saved.</p>}
      <button type="submit" disabled={saving} className="btn-gold mt-5">
        {saving ? 'Saving…' : 'Save Settings'}
      </button>
    </form>
  );
}
