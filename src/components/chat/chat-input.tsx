import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ChatInputProps {
  variant?: 'dock' | 'page';
  streaming: boolean;
  disabled?: boolean;
  onSend: (text: string) => void;
  onCancel: () => void;
  placeholder?: string;
}

const LINE_HEIGHT = 20;
const MAX_LINES = 8;

export function ChatInput({
  variant = 'dock',
  streaming,
  disabled = false,
  onSend,
  onCancel,
  placeholder = 'Ask the agent…',
}: ChatInputProps) {
  const [text, setText] = useState('');
  const ref = useRef<HTMLTextAreaElement | null>(null);

  // Auto-grow up to MAX_LINES.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    const max = LINE_HEIGHT * MAX_LINES + 16; // padding
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
  }, [text]);

  const submit = () => {
    const trimmed = text.trim();
    if (!trimmed || streaming || disabled) return;
    onSend(trimmed);
    setText('');
  };

  return (
    <div className="border-t border-border-subtle bg-surface-secondary">
      <div
        className={cn(
          'mx-auto',
          variant === 'page' ? 'max-w-3xl px-6 py-3' : 'px-3 py-3',
        )}
      >
        <div
          className={cn(
            'flex items-end gap-2 rounded-xl border border-border-default bg-surface-tertiary',
            'px-3 py-2 transition-colors duration-[120ms]',
            'focus-within:border-accent focus-within:ring-1 focus-within:ring-accent/30',
          )}
        >
          <textarea
            ref={ref}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={placeholder}
            rows={1}
            disabled={disabled}
            className={cn(
              'flex-1 resize-none bg-transparent font-sans text-[13px] text-text-primary placeholder:text-text-muted',
              'focus:outline-none disabled:opacity-50',
              'leading-[20px] py-0.5',
            )}
          />
          {streaming ? (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Stop streaming"
              className={cn(
                'shrink-0 flex h-7 w-7 items-center justify-center rounded-md',
                'bg-negative-dim text-negative hover:bg-negative/20',
                'transition-colors duration-[120ms] cursor-pointer',
              )}
            >
              <Square size={12} strokeWidth={2.4} />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!text.trim() || disabled}
              aria-label="Send message"
              className={cn(
                'shrink-0 flex h-7 w-7 items-center justify-center rounded-md',
                'bg-accent text-white hover:bg-accent-dim',
                'disabled:opacity-40 disabled:pointer-events-none',
                'transition-colors duration-[120ms] cursor-pointer',
              )}
            >
              <ArrowUp size={14} strokeWidth={2.2} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
