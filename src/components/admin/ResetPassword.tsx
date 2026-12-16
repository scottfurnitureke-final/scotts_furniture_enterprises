import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Loader2, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

/**
 * Landing page for the Supabase "reset password" email link. The Supabase JS
 * client consumes the recovery token from the URL on load and establishes a
 * temporary session; this page then lets the admin choose a new password.
 */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('The two passwords do not match.');
      return;
    }
    setBusy(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError(
        err.message === 'New password should be different from the old password.'
          ? 'The new password must be different from the current one.'
          : err.message,
      );
      return;
    }
    setDone(true);
  };

  return (
    <div className="container-app flex min-h-[70vh] items-center justify-center py-10">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-card">
        <div className="mb-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-100 text-gold-600">
            <KeyRound size={22} />
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-wood-900">Set a New Password</h1>
          <p className="mt-1 text-xs text-wood-900/50">Scott Furniture Enterprises</p>
        </div>

        {done ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto text-green-600" size={36} />
            <p className="mt-3 text-sm text-wood-900/70">
              Your password has been updated. You can now sign in with it.
            </p>
            <button
              type="button"
              onClick={() => navigate('/admin', { replace: true })}
              className="btn-gold mt-6 w-full"
            >
              Back to Admin Login
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="rp-pass" className="label">New Password</label>
              <input
                id="rp-pass"
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
            <div>
              <label htmlFor="rp-confirm" className="label">Confirm New Password</label>
              <input
                id="rp-confirm"
                type="password"
                className="input"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                minLength={8}
                required
              />
            </div>
            {error && <p className="rounded-lg bg-error/10 p-3 text-sm text-error">{error}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full">
              {busy ? 'Saving…' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
