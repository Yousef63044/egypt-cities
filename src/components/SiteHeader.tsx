import { num } from '@/lib/format';

export function SiteHeader({ shortlistCount }: { shortlistCount: number }) {
  return (
    <header className="site-head">
      <a className="brand" href="/" aria-label="مدن مصر — الصفحة الرئيسية">
        <svg className="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
          <path d="M20 4 36 34H4L20 4Z" fill="none" stroke="#c9a24b" strokeWidth="1.6" />
          <path d="M20 15 27.5 34h-15L20 15Z" fill="#c9a24b" opacity=".85" />
        </svg>
        <span className="brand-text">
          <span className="brand-ar">مدن مصر</span>
          <span className="brand-en">Egypt Cities</span>
        </span>
      </a>
      <nav className="nav" aria-label="التنقل الرئيسي">
        <a href="/explore">استكشف</a>
        <a href="/shortlist">
          قائمتك
          {shortlistCount > 0 && <span className="nav-badge">{num(shortlistCount)}</span>}
        </a>
        <a href="/about">عن المشروع</a>
        <a href="/credits">المصادر</a>
      </nav>
    </header>
  );
}
