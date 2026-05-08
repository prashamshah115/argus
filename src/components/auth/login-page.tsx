import { useState } from 'react';
import { Mail, Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';

type Mode = 'sign-in' | 'sign-up' | 'forgot';
type FormState = 'idle' | 'loading' | 'sent' | 'confirm-email' | 'error';

const MIN_PASSWORD_LEN = 8;

export function LoginPage() {
  const { authConfigError, signInWithPassword, signUpWithPassword, resetPassword } = useAuth();

  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [reveal, setReveal] = useState(false);
  const [state, setState] = useState<FormState>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const reset = () => {
    setEmail('');
    setPassword('');
    setReveal(false);
    setState('idle');
    setErrorMsg('');
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setState('idle');
    setErrorMsg('');
    setReveal(false);
  };

  const validate = (): string | null => {
    if (!email.trim()) return 'Email is required.';
    if (mode !== 'forgot') {
      if (!password) return 'Password is required.';
      if (mode === 'sign-up' && password.length < MIN_PASSWORD_LEN) {
        return `Password must be at least ${MIN_PASSWORD_LEN} characters.`;
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) {
      setErrorMsg(err);
      setState('error');
      return;
    }

    setState('loading');
    setErrorMsg('');

    const trimmedEmail = email.trim();

    if (mode === 'sign-in') {
      const { error } = await signInWithPassword(trimmedEmail, password);
      if (error) {
        setErrorMsg(error);
        setState('error');
      }
      // On success, AuthProvider's onAuthStateChange flips the app to its signed-in shell.
      return;
    }

    if (mode === 'sign-up') {
      const { error, needsEmailConfirmation } = await signUpWithPassword(trimmedEmail, password);
      if (error) {
        setErrorMsg(error);
        setState('error');
        return;
      }
      if (needsEmailConfirmation) {
        setState('confirm-email');
      }
      // Otherwise auth state change will sign them in.
      return;
    }

    if (mode === 'forgot') {
      const { error } = await resetPassword(trimmedEmail);
      if (error) {
        setErrorMsg(error);
        setState('error');
      } else {
        setState('sent');
      }
      return;
    }
  };

  // Final-state screens (success, confirmation prompt) ───────────────────────
  if (state === 'sent') {
    return (
      <Shell>
        <SuccessIcon />
        <p className="text-[14px] font-medium text-text-primary">Check your email</p>
        <p className="mt-1 text-[13px] text-text-muted">
          We sent a password reset link to <span className="text-text-secondary">{email}</span>.
        </p>
        <button
          type="button"
          className="mt-4 text-[12px] text-text-muted underline-offset-2 hover:text-text-secondary hover:underline"
          onClick={() => { reset(); switchMode('sign-in'); }}
        >
          Back to sign in
        </button>
      </Shell>
    );
  }

  if (state === 'confirm-email') {
    return (
      <Shell>
        <SuccessIcon />
        <p className="text-[14px] font-medium text-text-primary">Confirm your email</p>
        <p className="mt-1 text-[13px] text-text-muted">
          We sent a confirmation link to <span className="text-text-secondary">{email}</span>.
          Click it to finish creating your account.
        </p>
        <button
          type="button"
          className="mt-4 text-[12px] text-text-muted underline-offset-2 hover:text-text-secondary hover:underline"
          onClick={() => { reset(); switchMode('sign-in'); }}
        >
          Back to sign in
        </button>
      </Shell>
    );
  }

  // Form screens ──────────────────────────────────────────────────────────────
  const heading = mode === 'sign-in' ? 'Sign in' : mode === 'sign-up' ? 'Create account' : 'Reset password';
  const submitLabel =
    state === 'loading'
      ? mode === 'sign-in' ? 'Signing in...' : mode === 'sign-up' ? 'Creating account...' : 'Sending link...'
      : mode === 'sign-in' ? 'Sign in' : mode === 'sign-up' ? 'Create account' : 'Send reset link';

  return (
    <Shell>
      <h1 className="font-display text-2xl font-semibold tracking-tight text-text-primary">
        Argus
      </h1>
      <p className="mt-1 text-[13px] text-text-muted">Financial intelligence terminal</p>

      {mode !== 'forgot' && (
        <div className="mt-6 flex rounded-lg border border-border-subtle bg-surface-tertiary p-1" role="tablist">
          <TabButton active={mode === 'sign-in'} onClick={() => switchMode('sign-in')}>
            Sign in
          </TabButton>
          <TabButton active={mode === 'sign-up'} onClick={() => switchMode('sign-up')}>
            Sign up
          </TabButton>
        </div>
      )}

      {mode === 'forgot' && (
        <div className="mt-6 mb-2 text-[13px] text-text-muted text-left">
          Enter the email associated with your account and we&rsquo;ll send a reset link.
        </div>
      )}

      {authConfigError && (
        <div role="alert" className="mt-5 rounded-md border border-negative/40 bg-negative-dim px-3 py-2 text-left text-[12px] text-negative">
          {authConfigError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-5 text-left">
        <div className="mb-4">
          <label
            htmlFor="email"
            className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            aria-invalid={state === 'error' && !email.trim()}
            className={cn(
              'h-9 w-full rounded-lg border bg-surface-tertiary px-3 text-[13px] text-text-primary placeholder:text-text-muted',
              'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 focus-visible:border-accent/60',
              'transition-colors duration-[120ms]',
              state === 'error' && !email.trim() ? 'border-negative/60' : 'border-border-default',
            )}
          />
        </div>

        {mode !== 'forgot' && (
          <div className="mb-4">
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="password"
                className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted"
              >
                Password
              </label>
              {mode === 'sign-in' && (
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="text-[11px] text-text-muted hover:text-text-secondary underline-offset-2 hover:underline"
                >
                  Forgot?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="password"
                type={reveal ? 'text' : 'password'}
                autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'sign-up' ? `${MIN_PASSWORD_LEN}+ characters` : '••••••••'}
                aria-invalid={state === 'error' && !password}
                className={cn(
                  'h-9 w-full rounded-lg border bg-surface-tertiary pl-3 pr-9 text-[13px] text-text-primary placeholder:text-text-muted',
                  'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 focus-visible:border-accent/60',
                  'transition-colors duration-[120ms]',
                  state === 'error' && !password ? 'border-negative/60' : 'border-border-default',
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
            {mode === 'sign-up' && (
              <p className="mt-1 text-[11px] text-text-muted">
                At least {MIN_PASSWORD_LEN} characters.
              </p>
            )}
          </div>
        )}

        {state === 'error' && errorMsg && (
          <div role="alert" className="mb-3 rounded-md border border-negative/40 bg-negative-dim px-3 py-2 text-[12px] text-negative">
            {errorMsg}
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={state === 'loading' || Boolean(authConfigError)}
          className="w-full font-semibold"
        >
          {submitLabel}
        </Button>

        {mode === 'forgot' && (
          <button
            type="button"
            onClick={() => switchMode('sign-in')}
            className="mt-4 block w-full text-center text-[12px] text-text-muted underline-offset-2 hover:text-text-secondary hover:underline"
          >
            Back to sign in
          </button>
        )}

        <p className="mt-5 text-center text-[12px] text-text-muted">
          {heading} with email and password. Your data is encrypted at rest.
        </p>
      </form>
    </Shell>
  );
}

// ---------------------------------------------------------------------------
// Subcomponents
// ---------------------------------------------------------------------------

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-surface-primary">
      <div className="w-full max-w-sm rounded-xl border border-border-default bg-surface-secondary p-8 text-center">
        {children}
      </div>
    </div>
  );
}

function TabButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'flex-1 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors duration-[120ms]',
        active
          ? 'bg-surface-secondary text-text-primary shadow-sm'
          : 'text-text-muted hover:text-text-secondary',
      )}
    >
      {children}
    </button>
  );
}

function SuccessIcon() {
  return (
    <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-positive-dim">
      <Mail className="h-5 w-5 text-positive" strokeWidth={1.8} />
    </div>
  );
}
