import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useSettings } from '@/lib/settings';

export default function SettingsTab() {
  const { settings, loading } = useSettings();
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          <label className="label" htmlFor="s-wa">WhatsApp Number (digits with country code)</label>
          <input id="s-wa" className="input" value={form.whatsapp_number} onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })} required />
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
