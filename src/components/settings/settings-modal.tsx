import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { ApiKeyInput } from './api-key-input';
import { ModelPicker } from './model-picker';
import { useAgentSettings, useSetSystemPrompt } from '@/hooks/use-agent-settings';
import { cn } from '@/lib/utils';

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted mb-2">
      {children}
    </div>
  );
}

export function SettingsModal({ open, onOpenChange }: SettingsModalProps) {
  const { data: settings } = useAgentSettings();
  const setPrompt = useSetSystemPrompt();
  const [draftPrompt, setDraftPrompt] = useState('');

  // Sync draft from server when the modal opens or settings change.
  useEffect(() => {
    if (open) {
      setDraftPrompt(settings?.systemPromptOverride ?? '');
    }
  }, [open, settings?.systemPromptOverride]);

  const promptDirty = draftPrompt !== (settings?.systemPromptOverride ?? '');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden flex max-h-[85vh] flex-col">
        <div className="px-6 pt-6 pb-3 border-b border-border-subtle shrink-0">
          <DialogTitle className="font-display text-[16px]">Settings</DialogTitle>
          <DialogDescription className="mt-1">
            Configure your AI assistant. Keys live on this machine only.
          </DialogDescription>
        </div>

        <div className="px-6 py-5 space-y-6 overflow-y-auto">
          {/* ── Together AI ── */}
          <section>
            <SectionLabel>Together AI · API Key</SectionLabel>
            <ApiKeyInput />
          </section>

          <section>
            <SectionLabel>Model</SectionLabel>
            <ModelPicker />
          </section>

          <section>
            <SectionLabel>System Prompt Override (optional)</SectionLabel>
            <textarea
              rows={4}
              value={draftPrompt}
              onChange={(e) => setDraftPrompt(e.target.value)}
              placeholder="Append additional instructions to the assistant's base system prompt…"
              className={cn(
                'w-full rounded-lg border border-border-default bg-surface-tertiary',
                'px-3 py-2 text-[12px] text-text-primary placeholder:text-text-muted',
                'focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent',
                'resize-none font-sans',
              )}
            />
            <div className="mt-2 flex items-center justify-end gap-2">
              {promptDirty && (
                <button
                  type="button"
                  onClick={() => setDraftPrompt(settings?.systemPromptOverride ?? '')}
                  className="text-[11px] text-text-muted hover:text-text-secondary cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                disabled={!promptDirty || setPrompt.isPending}
                onClick={() =>
                  setPrompt.mutate(draftPrompt.trim() ? draftPrompt : null)
                }
                className={cn(
                  'rounded-md px-2.5 py-1 text-[11px] cursor-pointer',
                  promptDirty
                    ? 'bg-accent text-white hover:bg-accent-dim'
                    : 'bg-surface-tertiary text-text-muted',
                  'disabled:opacity-50 disabled:pointer-events-none transition-colors duration-[120ms]',
                )}
              >
                {setPrompt.isPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
