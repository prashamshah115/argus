import { useState } from 'react';
import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';

type FormState = 'idle' | 'loading' | 'sent' | 'error';

export function LoginPage() {
  const { signInWithEmail } = useAuth();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<FormState>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;

    setState('loading');
    setErrorMsg('');

    const { error } = await signInWithEmail(trimmed);
    if (error) {
      setErrorMsg(error);
      setState('error');
    } else {
      setState('sent');
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-surface-primary">
      <div
        className={cn(
          'w-full max-w-sm rounded-xl border border-border-default bg-surface-secondary p-8',
        )}
      >
        {/* Brand wordmark */}
        <div className="mb-8 text-center">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-text-primary">
            Argus
          </h1>
          <p className="mt-1 text-[13px] text-text-muted">
            Financial intelligence terminal
          </p>
        </div>

        {state === 'sent' ? (
          /* Success state */
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-positive-dim">
              <Mail className="h-5 w-5 text-positive" strokeWidth={1.8} />
            </div>
            <p className="text-[14px] font-medium text-text-primary">Check your email</p>
            <p className="mt-1 text-[13px] text-text-muted">
              We sent a magic link to <span className="text-text-secondary">{email}</span>.
              Click it to sign in.
            </p>
            <button
              type="button"
              className="mt-4 text-[12px] text-text-muted underline-offset-2 hover:text-text-secondary hover:underline"
              onClick={() => {
                setState('idle');
                setEmail('');
              }}
            >
              Use a different email
            </button>
          </div>
        ) : (
          /* Sign-in form */
          <form onSubmit={handleSubmit} noValidate>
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
                aria-invalid={state === 'error'}
                className={cn(
                  'h-9 w-full rounded-lg border bg-surface-tertiary px-3 text-[13px] text-text-primary placeholder:text-text-muted',
                  'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/60 focus-visible:border-accent/60',
                  'transition-colors duration-[120ms]',
                  state === 'error'
                    ? 'border-negative/60'
                    : 'border-border-default',
                )}
              />
              {state === 'error' && errorMsg && (
                <p role="alert" className="mt-1.5 text-[12px] text-negative">
                  {errorMsg}
                </p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={state === 'loading' || !email.trim()}
              className="w-full font-semibold"
            >
              {state === 'loading' ? 'Sending...' : 'Send magic link'}
            </Button>

            <p className="mt-4 text-center text-[12px] text-text-muted">
              No password required. We&rsquo;ll email you a secure sign-in link.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
