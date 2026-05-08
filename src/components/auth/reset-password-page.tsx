import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { supabase, supabaseConfigError } from '@/lib/supabase';

type FormState = 'idle' | 'loading' | 'success' | 'error';

const MIN_PASSWORD_LEN = 8;

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const [password, setPassword] = useState('');
  const [reveal, setReveal] = useState(false);
  const [state, setState] = useState<FormState>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const goToSignIn = () => {
    navigate('/', { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!supabase) {
      setErrorMsg(supabaseConfigError ?? 'Authentication is not configured.');
      setState('error');
      return;
    }

    if (!session) {
      setErrorMsg('Password reset session is missing. Request a fresh reset link and open it in this browser.');
      setState('error');
      return;
    }

    if (password.length < MIN_PASSWORD_LEN) {
      setErrorMsg(`Password must be at least ${MIN_PASSWORD_LEN} characters.`);
      setState('error');
      return;
    }

    setState('loading');
    setErrorMsg('');

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setErrorMsg(error.message);
      setState('error');
      return;
    }

    setPassword('');
    setState('success');
    await supabase.auth.signOut();
  };

  if (state === 'success') {
    return (
      <Shell>
        <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-positive-dim">
          <span className="h-2.5 w-2.5 rounded-full bg-positive" />
        </div>
        <p className="text-[14px] font-medium text-text-primary">Password updated</p>
        <p className="mt-1 text-[13px] text-text-muted">
          Your password was changed. Sign in again to continue.
        </p>
        <Button type="button" variant="primary" size="lg" className="mt-5 w-full font-semibold" onClick={goToSignIn}>
          Back to sign in
        </Button>
      </Shell>
    );
  }

  return (
    <Shell>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-text-primary">
        Reset password
      </h1>
      <p className="mt-1 text-[13px] text-text-muted">Choose a new password for Argus.</p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 text-left">
        <label
          htmlFor="new-password"
          className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted"
        >
          New password
        </label>
        <div className="relative">
          <input
            id="new-password"
            type={reveal ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={`${MIN_PASSWORD_LEN}+ characters`}
            aria-invalid={state === 'error'}
            className={cn(
              'h-9 w-full rounded-lg border bg-surface-tertiary pl-3 pr-9 text-[13px] text-text-primary placeholder:text-text-muted',
              'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 focus-visible:border-accent/60',
              'transition-colors duration-[120ms]',
              state === 'error' ? 'border-negative/60' : 'border-border-default',
            )}
          />
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            aria-label={reveal ? 'Hide password' : 'Show password'}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary"
            tabIndex={-1}
          >
            {reveal ? <EyeOff className="h-4 w-4" strokeWidth={1.8} /> : <Eye className="h-4 w-4" strokeWidth={1.8} />}
          </button>
        </div>

        {state === 'error' && errorMsg && (
          <div role="alert" className="mt-3 rounded-md border border-negative/40 bg-negative-dim px-3 py-2 text-[12px] text-negative">
            {errorMsg}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={state === 'loading'}
          className="mt-5 w-full font-semibold"
        >
          {state === 'loading' ? 'Updating password...' : 'Update password'}
        </Button>

        <button
          type="button"
          onClick={goToSignIn}
          className="mt-4 block w-full text-center text-[12px] text-text-muted underline-offset-2 hover:text-text-secondary hover:underline"
        >
          Back to sign in
        </button>
      </form>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-surface-primary">
      <div className="w-full max-w-sm rounded-xl border border-border-default bg-surface-secondary p-8 text-center">
        {children}
      </div>
    </div>
  );
}
