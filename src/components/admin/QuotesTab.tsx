import { useEffect, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatKES } from '@/lib/format';

interface Quote {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  organization: string | null;
  message: string;
  status: string;
  created_at: string;
}

export default function QuotesTab() {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    supabase
      .from('bulk_quotes')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        else setQuotes((data ?? []) as unknown as Quote[]);
        setLoading(false);
      });
  };

  useEffect(load, []);

  const setStatus = async (q: Quote, status: string) => {
    const { error: err } = await supabase.from('bulk_quotes').update({ status }).eq('id', q.id);
    if (err) window.alert(`Could not update: ${err.message}`);
    else load();
  };

  const remove = async (q: Quote) => {
    if (!window.confirm(`Delete quote request from "${q.name}"?`)) return;
    const { error: err } = await supabase.from('bulk_quotes').delete().eq('id', q.id);
    if (err) window.alert(err.message);
    else load();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin text-gold-500" size={28} />
      </div>
    );
  }
  if (error) {
    return <p className="rounded-lg bg-error/10 p-4 text-sm text-error">{error}</p>;
  }
  if (quotes.length === 0) {
    return (
      <div className="rounded-xl bg-white p-10 text-center shadow-card">
        <p className="text-sm text-wood-900/60">No bulk quote requests yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {quotes.map((q) => (
        <div key={q.id} className="rounded-xl bg-white p-5 shadow-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-bold text-wood-900">
                {q.name}
                {q.organization && <span className="ml-2 text-sm font-normal text-wood-900/50">{q.organization}</span>}
              </p>
              <p className="mt-0.5 text-xs text-wood-900/60">
                {q.phone}{q.email ? ` · ${q.email}` : ''}
              </p>
              <p className="mt-1 text-xs text-wood-900/40">
                {new Date(q.created_at).toLocaleString('en-KE')}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {['new', 'contacted', 'closed'].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatus(q, s)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                    q.status === s ? 'bg-wood-900 text-cream' : 'bg-cream-dark text-wood-900/60 hover:bg-gold-100'
                  }`}
                >
                  {s}
                </button>
              ))}
              <button
                onClick={() => remove(q)}
                aria-label="Delete quote"
                className="rounded-lg p-2 text-wood-900/60 hover:bg-error/10 hover:text-error"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          <p className="mt-3 border-t border-wood-900/5 pt-3 text-sm text-wood-900/75">{q.message}</p>
        </div>
      ))}
    </div>
  );
}
