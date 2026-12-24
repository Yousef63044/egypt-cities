export function SiteFooter({ population, area }: { population: string; area: string }) {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <span>مدن مصر — Egypt Cities · ٢٧ محافظة على قاعدة بيانات واحدة</span>
        <span className="footer-facts">
          {population} نسمة · {area} كم²
        </span>
        <span>
          <a href="/about">كيف بُني الموقع</a> · <a href="/credits">مصادر الصور والحقوق</a>
        </span>
      </div>
    </footer>
  );
}
