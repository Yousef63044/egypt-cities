'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { arabicIndex, photoUrl } from '@/lib/format';

type Slide = { slug: string; name_ar: string; name_en: string; tagline: string; hero_image: string };
const INTERVAL = 6500;

export function HeroSlideshow({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  const go = useCallback((next: number) => setIndex((next + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (paused || reduced || slides.length < 2) return;
    timer.current = setInterval(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [paused, reduced, slides.length]);

  if (slides.length === 0) return null;
  const current = slides[index];

  return (
    <section
      className="hero"
      aria-roledescription="عرض صور"
      aria-label="محافظات مصر"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') go(index + 1);
        if (event.key === 'ArrowRight') go(index - 1);
      }}
    >
      <div className="slides">
        {slides.map((slide, i) => (
          <div key={slide.slug} className={`slide ${i === index ? 'is-on' : ''}`} aria-hidden={i !== index}>
            <img
              src={photoUrl(slide.hero_image)}
              alt={`${slide.name_ar} — ${slide.tagline}`}
              width={1400}
              height={788}
              fetchPriority={i === 0 ? 'high' : 'low'}
              loading={i === 0 ? 'eager' : 'lazy'}
            />
            <div className="slide-cap">
              <span className="latin">{slide.name_en} · Egypt</span>
              <h1 className="hero-title">{slide.name_ar}</h1>
              <p className="hero-sub">{slide.tagline}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="hero-fade" />
      <div className="wrap hero-ui">
        <div className="hero-dots" role="tablist" aria-label="اختيار المحافظة">
          {slides.map((slide, i) => (
            <button
              key={slide.slug}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={slide.name_ar}
              className={i === index ? 'is-on' : ''}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <span className="hero-count">
          {arabicIndex(index + 1)} / {arabicIndex(slides.length)}
        </span>
        <a className="hero-link" href={`/g/${current.slug}`}>
          افتح صفحة {current.name_ar}
        </a>
      </div>
      <span className="scroll-cue">
        <span />
        اتفرج تحت
      </span>
    </section>
  );
}
