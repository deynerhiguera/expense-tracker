import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, AlertCircle, Terminal } from 'lucide-react';
import { useAuthStore } from '../../../stores/authStore';
import { Button, Input } from '../../../components/ui';
import { DEMO_LOGIN } from '../../../config/app';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login, loading, error, token } = useAuthStore();
  const [email, setEmail] = useState(
    DEMO_LOGIN?.email || 'deynersantiagohiguera@gmail.com',
  );
  const [password, setPassword] = useState(DEMO_LOGIN?.password ?? '');

  if (token) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      navigate('/', { replace: true });
    } catch {
      // error already in store
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4 transition-colors">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-[color:var(--accent-swatch)] dark:text-[color:var(--accent-strong)] mono text-base font-semibold mb-3">
            ~/et
          </div>
          <h1 className="mono text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
            Sign in
          </h1>
          <p className="mono text-xs text-zinc-500 dark:text-zinc-400 mt-1 flex items-center justify-center gap-1.5">
            <Terminal size={11} />
            <span>expensive-tracker · personal</span>
          </p>
        </div>

        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden">
          <div className="px-5 pt-4 pb-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2 window-chrome">
            <span className="dot bg-rose-400" />
            <span className="dot bg-amber-400" />
            <span className="dot bg-emerald-400" />
            <span className="mono text-xs text-zinc-500 dark:text-zinc-400 ml-2">
              ~/auth/login
            </span>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-medium mb-1.5 block"
              >
                <Mail size={11} className="inline mr-1 -mt-0.5" />
                email
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                autoFocus
                required
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mono text-[11px] uppercase tracking-wider text-zinc-600 dark:text-zinc-400 font-medium mb-1.5 block"
              >
                <Lock size={11} className="inline mr-1 -mt-0.5" />
                password
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div className="mono text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-md p-2.5 flex items-start gap-2">
                <AlertCircle size={12} className="mt-0.5 shrink-0" />
                <span>// {error}</span>
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full justify-center"
              disabled={loading || !email || !password}
            >
              {loading ? (
                <span>authenticating…</span>
              ) : (
                <>
                  <span>sign in</span>
                  <ArrowRight size={13} />
                </>
              )}
            </Button>
          </form>
        </div>

        <p className="mono text-[10px] text-zinc-400 dark:text-zinc-600 text-center mt-4">
          // no public registration · admin-only access
        </p>
      </div>
    </div>
  );
};
