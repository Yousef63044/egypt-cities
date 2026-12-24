'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GovernorateCard } from './GovernorateCard';
import type { GovernorateCard as Card, Region } from '@/lib/types';

export type SortKey = 'order' | 'population' | 'area' | 'density' | 'name';

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'order', label: 'الترتيب الأصلي' },
  { value: 'population', label: 'الأكثر سكانًا' },
  { value: 'area', label: 'الأكبر مساحة' },
  { value: 'density', label: 'الأعلى كثافة' },
  { value: 'name', label: 'أبجديًا' },
];

export function ExploreClient({
  regions,
  initialResults,
  initialQuery,
}: {
  regions: Region[];
  initialResults: Card[];
  initialQuery: { q: string; region: string; sort: SortKey; unescoOnly: boolean };
}) {
  const [q, setQ] = useState(initialQuery.q);
  const [region, setRegion] = useState(initialQuery.region);
  const [sort, setSort] = useState<SortKey>(initialQuery.sort);
  const [unescoOnly, setUnescoOnly] = useState(initialQuery.unescoOnly);
  const [results, setResults] = useState<Card[]>(initialResults);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstRender = useRef(true);

  const params = useMemo(() => {
    const search = new URLSearchParams();
    if (q.trim()) search.set('q', q.trim());
    if (region) search.set('region', region);
    if (sort !== 'order') search.set('sort', sort);
    if (unescoOnly) search.set('unesco', '1');
    return search;
  }, [q, region, sort, unescoOnly]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/governorates?${params.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok) throw new Error('failed');
        const json = (await res.json()) as { data: Card[] };
        setResults(json.data);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') setError('السيرش مش شغال دلوقتي. جرّب تاني.');
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [params]);

  // keep the URL shareable without a full navigation
  useEffect(() => {
    const next = params.toString();
    window.history.replaceState(null, '', next ? `/explore?${next}` : '/explore');
  }, [params]);

  const clearAll = useCallback(() => {
    setQ('');
    setRegion('');
    setSort('order');
    setUnescoOnly(false);
  }, []);

  const active = q.trim() !== '' || region !== '' || unescoOnly || sort !== 'order';

  return (
    <div className="explore">
      <div className="searchbar">
        <label className="searchbar-field">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
            <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="دوّر باسم المحافظة أو العاصمة أو معلم…"
            aria-label="بحث في المحافظات"
            autoComplete="off"
          />
          {q && (
            <button type="button" className="searchbar-clear" onClick={() => setQ('')} aria-label="امسح البحث">
              ×
            </button>
          )}
        </label>
        <label className="searchbar-sort">
          <span>ترتيب</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="filters">
        <button type="button" className={`chip ${region === '' ? 'is-on' : ''}`} onClick={() => setRegion('')}>
          كل مصر
        </button>
        {regions.map((r) => (
          <button
            key={r.slug}
            type="button"
            className={`chip ${region === r.slug ? 'is-on' : ''}`}
            onClick={() => setRegion(r.slug)}
          >
            {r.name_ar}
            <span className="chip-count">{r.governorate_count}</span>
          </button>
        ))}
        <button
          type="button"
          className={`chip chip--gold ${unescoOnly ? 'is-on' : ''}`}
          onClick={() => setUnescoOnly((value) => !value)}
          aria-pressed={unescoOnly}
        >
          يونسكو فقط
        </button>
      </div>

      <div className="results-head">
        <p aria-live="polite" className="results-count">
          {loading ? 'بندوّر…' : `${results.length} محافظة`}
          {q.trim() && !loading ? ` فيها «${q.trim()}»` : ''}
        </p>
        {active && (
          <button type="button" className="link-btn" onClick={clearAll}>
            صفّي الفلاتر
          </button>
        )}
      </div>

      {error && <p className="notice notice--error">{error}</p>}

      {!loading && results.length === 0 && !error ? (
        <div className="empty">
          <p>مفيش محافظة بالوصف ده.</p>
          <button type="button" className="btn" onClick={clearAll}>
            ارجع لكل المحافظات
          </button>
        </div>
      ) : (
        <div className={`cards ${loading ? 'is-loading' : ''}`}>
          {results.map((item, i) => (
            <GovernorateCard key={item.slug} item={item} index={i + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
