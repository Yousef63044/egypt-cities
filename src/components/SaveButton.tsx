'use client';

import { useShortlist } from './shortlist-context';

export function SaveButton({
  slug,
  variant = 'icon',
  labels = { save: 'احفظ في القائمة', saved: 'محفوظة في القائمة', remove: 'شيل من القائمة' },
}: {
  slug: string;
  variant?: 'icon' | 'wide';
  labels?: { save: string; saved: string; remove: string };
}) {
  const { isSaved, toggle, pending, ready } = useShortlist();
  const saved = isSaved(slug);
  const busy = pending.has(slug) || !ready;

  return (
    <button
      type="button"
      className={`save-btn save-btn--${variant} ${saved ? 'is-saved' : ''}`}
      aria-pressed={saved}
      aria-busy={busy}
      title={saved ? labels.remove : labels.save}
      disabled={busy}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void toggle(slug);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
        <path
          d="M6 3.75h12a.75.75 0 0 1 .75.75v16.1l-6.75-4.2-6.75 4.2V4.5A.75.75 0 0 1 6 3.75Z"
          fill={saved ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      {variant === 'wide' && <span>{saved ? labels.saved : labels.save}</span>}
    </button>
  );
}
