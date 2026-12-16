import { useEffect, useState } from 'react';
import { Lock, Loader2, AlertTriangle, MailCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { SUPABASE_URL, SUPABASE_KEY, ADMIN_EMAILS } from '@/lib/config';

function ConfigError() {
  const badUrl = !SUPABASE_URL || !/^https:\/\/[a-z0-9-]+\.supabase\.co/i.test(SUPABASE_URL);
  const badKey = !SUPABASE_KEY || SUPABASE_KEY.length < 30;
  return (
    <div className="container-app flex min-h-[70vh] items-center justify-center py-10">
      <div className="w-full max-w-md rounded-xl border border-error/30 bg-white p-8 shadow-card">
        <div className="flex items-center gap-2 text-error">
          <AlertTriangle size={20} />
          <h1 className="text-lg font-bold">Admin is not configured</h1>
        </div>
        <p className="mt-3 text-sm text-wood-900/70">
          The admin panel cannot reach the store database because the Supabase
          connection details in your <code className="rounded bg-cream-dark px-1.5 py-0.5 text-xs">.env</code> file
          are missing or invalid. Fix the values below and restart the app.
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {badUrl && (
            <li className="rounded-lg bg-error/10 p-3 text-error">
              <span className="font-mono text-xs">VITE_PUBLIC_SUPABASE_URL</span> is missing or not a
              valid Supabase project URL (expected https://&lt;project&gt;.supabase.co).
            </li>
          )}
          {badKey && (
            <li className="rounded-lg bg-error/10 p-3 text-error">
              <span className="font-mono text-xs">VITE_PUBLIC_SUPABASE_PUBLISHABLE_KEY</span> is
              missing or too short to be a valid key.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

interface SessionUser {
  email?: string;
}

function isAdminEmail(user: SessionUser): boolean {
  const email = user.email?.toLowerCase() ?? '';
  return ADMIN_EMAILS.includes(email);
}

export default function Admin({ children }: { children: (user: SessionUser, signOut: () => void) => React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<'login' | 'forgot' | 'sent'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const configured = !!SUPABASE_URL && !!SUPABASE_KEY;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user ?? null;
      if (u && !isAdminEmail(u)) {
        supabase.auth.signOut();
        setAuthError('This account does not have admin access.');
      } else {
        setUser(u);
      }
      setChecking(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      const u = session?.user ?? null;
      if (u && !isAdminEmail(u)) {
        supabase.auth.signOut();
        setUser(null);
      } else {
        setUser(u);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfo(null);
    setSigningIn(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        if (error.message === 'Invalid login credentials') {
          // Supabase returns the same generic message for a wrong password and
          // for an unknown email; check whether the email exists at all so the
          // admin gets an exact answer.
          const { data: exists } = await supabase.rpc('admin_email_exists', {
            lookup_email: email.trim().toLowerCase(),
          });
          setAuthError(
            exists
              ? 'Wrong password for this email. Please try again.'
              : `No admin account exists with the email "${email.trim()}". Check the spelling or reset your password below.`,
          );
        } else {
          setAuthError(error.message);
        }
      } else if (data.user && !isAdminEmail(data.user)) {
        await supabase.auth.signOut();
        setAuthError('This account does not have admin access.');
      }
    } catch {
      setAuthError('Could not reach the login service. Check your connection and the Supabase URL in .env.');
    }
    setSigningIn(false);
  };

  const sendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setInfo(null);
    setSendingReset(true);
    try {
      const { data: exists } = await supabase.rpc('admin_email_exists', {
        lookup_email: email.trim().toLowerCase(),
      });
      if (!exists) {
        setAuthError(
          `No admin account exists with the email "${email.trim()}". Check the spelling and try again.`,
        );
        setSendingReset(false);
        return;
      }
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) {
        setAuthError(error.message);
      } else {
        setMode('sent');
      }
    } catch {
      setAuthError('Could not reach the login service. Check your connection and try again.');
    }
    setSendingReset(false);
  };

  const signOut = () => supabase.auth.signOut();

  if (!configured) {
    return <ConfigError />;
  }

  if (checking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="animate-spin text-gold-500" size={32} />
      </div>
    );
  }

  if (!user) {
    if (mode === 'sent') {
      return (
        <div className="container-app flex min-h-[70vh] items-center justify-center py-10">
          <div className="w-full max-w-sm rounded-xl bg-white p-8 text-center shadow-card">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-100 text-gold-600">
              <MailCheck size={22} />
            </span>
            <h1 className="mt-3 font-display text-xl font-bold text-wood-900">Check Your Email</h1>
            <p className="mt-2 text-sm text-wood-900/70">
              We sent a password reset link to <span className="font-semibold">{email}</span>. Open
              it and follow the steps to set a new password. The link expires after 1 hour.
            </p>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setInfo(null);
              }}
              className="btn-gold mt-6 w-full"
            >
              Back to Login
            </button>
          </div>
        </div>
      );
    }

    if (mode === 'forgot') {
      return (
        <div className="container-app flex min-h-[70vh] items-center justify-center py-10">
          <form onSubmit={sendReset} className="w-full max-w-sm rounded-xl bg-white p-8 shadow-card">
            <div className="mb-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-100 text-gold-600">
                <Lock size={22} />
              </span>
              <h1 className="mt-3 font-display text-2xl font-bold text-wood-900">Reset Password</h1>
              <p className="mt-1 text-xs text-wood-900/50">
                Enter your admin email and we will send you a reset link.
              </p>
            </div>
            <div>
              <label htmlFor="ad-email-r" className="label">Email</label>
              <input
                id="ad-email-r"
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            {authError && <p className="mt-4 rounded-lg bg-error/10 p-3 text-sm text-error">{authError}</p>}
            <button type="submit" disabled={sendingReset} className="btn-gold mt-6 w-full">
              {sendingReset ? 'Sending…' : 'Send Reset Link'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setAuthError(null);
              }}
              className="mt-3 w-full text-center text-sm text-wood-900/60 hover:text-wood-900"
            >
              Back to Login
            </button>
          </form>
        </div>
      );
    }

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
          {info && <p className="mt-4 rounded-lg bg-gold-100 p-3 text-sm text-wood-900">{info}</p>}
          <button type="submit" disabled={signingIn} className="btn-gold mt-6 w-full">
            {signingIn ? 'Signing in…' : 'Sign In'}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('forgot');
              setAuthError(null);
              setInfo(null);
            }}
            className="mt-4 w-full text-center text-sm text-wood-900/60 hover:text-wood-900"
          >
            Forgot Password?
          </button>
        </form>
      </div>
    );
  }

  return <>{children(user, signOut)}</>;
}
