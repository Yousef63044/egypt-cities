'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

type ShortlistState = {
  ready: boolean;
  saved: Set<string>;
  pending: Set<string>;
  error: string | null;
  isSaved: (slug: string) => boolean;
  toggle: (slug: string) => Promise<void>;
  refresh: () => Promise<void>;
};

const ShortlistContext = createContext<ShortlistState | null>(null);

/** One fetch of /api/shortlist for the whole page, shared by every save button. */
export function ShortlistProvider({ children }: { children: React.ReactNode }) {
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/shortlist', { cache: 'no-store' });
      if (!res.ok) throw new Error('failed');
      const json = (await res.json()) as { data: { slug: string }[] };
      setSaved(new Set(json.data.map((row) => row.slug)));
    } catch {
      setError('مش قادر أقرأ قائمتك دلوقتي.');
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (slug: string) => {
      const wasSaved = saved.has(slug);
      setPending((prev) => new Set(prev).add(slug));
      setSaved((prev) => {
        const next = new Set(prev);
        if (wasSaved) next.delete(slug);
        else next.add(slug);
        return next;
      });
      setError(null);
      try {
        const res = wasSaved
          ? await fetch(`/api/shortlist?slug=${encodeURIComponent(slug)}`, { method: 'DELETE' })
          : await fetch('/api/shortlist', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ slug }),
            });
        if (!res.ok) throw new Error('failed');
      } catch {
        setSaved((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.add(slug);
          else next.delete(slug);
          return next;
        });
        setError('الحفظ مشي معطل، جرّب تاني.');
      } finally {
        setPending((prev) => {
          const next = new Set(prev);
          next.delete(slug);
          return next;
        });
      }
    },
    [saved]
  );

  const value = useMemo<ShortlistState>(
    () => ({ ready, saved, pending, error, toggle, refresh, isSaved: (slug) => saved.has(slug) }),
    [ready, saved, pending, error, toggle, refresh]
  );

  return <ShortlistContext.Provider value={value}>{children}</ShortlistContext.Provider>;
}

export function useShortlist(): ShortlistState {
  const context = useContext(ShortlistContext);
  if (!context) throw new Error('useShortlist must be used inside <ShortlistProvider>');
  return context;
}
