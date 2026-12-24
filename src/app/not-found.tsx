export default function NotFound() {
  return (
    <section className="section" style={{ paddingTop: 170 }}>
      <div className="wrap">
        <span className="eyebrow">٤٠٤</span>
        <h1 className="section-title">الصفحة مش موجودة.</h1>
        <p className="lead">يمكن الرابط قديم، أو المحافظة اتغيّر اسمها.</p>
        <div className="intro-actions">
          <a className="btn" href="/explore">
            كل المحافظات
          </a>
          <a className="btn btn--ghost" href="/">
            الرئيسية
          </a>
        </div>
      </div>
    </section>
  );
}
