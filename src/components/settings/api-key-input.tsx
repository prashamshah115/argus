import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAgentSettings, useClearApiKey, useSetApiKey } from '@/hooks/use-agent-settings';
import { cn } from '@/lib/utils';

export function ApiKeyInput() {
  const { data: settings } = useAgentSettings();
  const setKey = useSetApiKey();
  const clearKey = useClearApiKey();

  const hasKey = settings?.hasApiKey ?? false;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [reveal, setReveal] = useState(false);

  const onSave = () => {
    if (!draft.trim()) return;
    setKey.mutate(draft.trim(), {
      onSuccess: () => {
        setDraft('');
        setEditing(false);
        setReveal(false);
      },
    });
  };

  if (hasKey && !editing) {
    return (
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-mono text-text-secondary">•••• •••• •••• ••••</span>
          <span className="text-[10px] uppercase tracking-[0.06em] text-positive font-semibold">
            SAVED
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="default" size="sm" onClick={() => setEditing(true)}>
            Replace
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => clearKey.mutate()}
            disabled={clearKey.isPending}
          >
            Clear
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            type={reveal ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            placeholder="tgp_v1_..."
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onSave()}
            className={cn(
              'w-full rounded-lg border border-border-default bg-surface-tertiary',
              'px-3 py-2 pr-9 text-[12px] font-mono text-text-primary',
              'placeholder:text-text-muted',
              'focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent',
            )}
          />
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            aria-label={reveal ? 'Hide key' : 'Show key'}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-muted hover:text-text-secondary hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer"
          >
            {reveal ? <EyeOff size={14} strokeWidth={1.8} /> : <Eye size={14} strokeWidth={1.8} />}
          </button>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={onSave}
          disabled={!draft.trim() || setKey.isPending}
        >
          {setKey.isPending ? 'Saving…' : 'Save'}
        </Button>
        {hasKey && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDraft('');
              setEditing(false);
              setReveal(false);
            }}
          >
            Cancel
          </Button>
        )}
      </div>
      <p className="text-[11px] text-text-muted leading-[1.5]">
        Stored encrypted in your OS keychain. Never sent anywhere except api.together.xyz.{' '}
        <a
          href="https://api.together.xyz/settings/api-keys"
          target="_blank"
          rel="noreferrer"
          className="text-accent hover:underline"
        >
          Get a key →
        </a>
      </p>
    </div>
  );
}
