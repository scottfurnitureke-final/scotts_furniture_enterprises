import { useEffect, useState } from 'react';
import { Lock, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface SessionUser {
  email?: string;
}

export default function Admin({ children }: { children: (user: SessionUser, signOut: () => void) => React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSigningIn(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
    setSigningIn(false);
  };

  const signOut = () => supabase.auth.signOut();

  if (checking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-gold-500" size={32} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-app flex min-h-[70vh] items-center justify-center py-10">
        <form onSubmit={signIn} className="w-full max-w-sm rounded-xl bg-white p-8 shadow-card">
          <div className="mb-6 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-100 text-gold-600">
              <Lock size={22} />
            </span>
            <h1 className="mt-3 font-display text-2xl font-bold text-wood-900">Admin Login</h1>
            <p className="mt-1 text-xs text-wood-900/50">Scott Furniture Enterprises</p>
          </div>
          <div className="space-y-4">
            <div>
              <label htmlFor="ad-email" className="label">Email</label>
              <input id="ad-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label htmlFor="ad-pass" className="label">Password</label>
              <input id="ad-pass" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
          </div>
          {authError && <p className="mt-4 rounded-lg bg-error/10 p-3 text-sm text-error">{authError}</p>}
          <button type="submit" disabled={signingIn} className="btn-gold mt-6 w-full">
            {signingIn ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      </div>
    );
  }

  return <>{children(user, signOut)}</>;
}
