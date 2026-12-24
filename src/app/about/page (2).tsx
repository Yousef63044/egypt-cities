import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'عن المشروع',
  description: 'كيف بُني مدن مصر: Next.js وPostgreSQL، والمخطط، وواجهة الـAPI.',
};

const TABLES: [string, string][] = [
  ['regions', '٦ أقاليم: القاهرة الكبرى، الدلتا، مدن القناة، سيناء، الصعيد، المحافظات الحدودية'],
  ['governorates', 'المحافظة: الاسم العربي والإنجليزي، العاصمة، السكان، المساحة، الكثافة (عمود محسوب)، الحكاية كنص متعدد الفقرات'],
  ['sites', 'المواقع المهمة في كل محافظة، علاقة واحد-لمتعدد، ومعها علم اليونسكو'],
  ['timeline_events', 'محطات تاريخية لكل محافظة بترتيب'],
  ['governorate_facts', 'أرقام ومعلومات عملية قصيرة: أفضل وقت للزيارة، الطيران، مدة مقترحة'],
  ['photos', 'كل صورة مع حقول الحقوق: صاحبها، الترخيص، ورابط صفحتها الأصلية'],
  ['shortlists', 'قائمة كل زائر: المحافظة، الملاحظة، ووقت الحفظ — مربوطة بكوكي مجهول'],
];

const ENDPOINTS: [string, string, string][] = [
  ['GET', '/api/governorates?q=&region=&sort=&unesco=1', 'بحث وفلترة وترتيب'],
  ['GET', '/api/governorates/[slug]', 'محافظة واحدة بمواقعها وخط زمنها وصورها'],
  ['GET', '/api/regions', 'الأقاليم مع عدد المحافظات والسكان'],
  ['GET', '/api/stats', 'إجماليات الصفحة الرئيسية'],
  ['GET', '/api/shortlist', 'قائمة الزائر'],
  ['POST', '/api/shortlist', 'حفظ محافظة { slug, note }'],
  ['PATCH', '/api/shortlist', 'تعديل الملاحظة { slug, note }'],
  ['DELETE', '/api/shortlist?slug=', 'شيل محافظة من القائمة'],
  ['GET', '/api/health', 'فحص الاتصال بقاعدة البيانات'],
];

export default function AboutPage() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <span className="eyebrow">عن المشروع</span>
          <h1 className="section-title">مدن مصر، النسخة الكاملة.</h1>
          <p className="lead">
            مش صفحات ثابتة، لكن تطبيق فيه واجهة وخادم وقاعدة بيانات. كل صفحة بتتبني من استعلام، وكل فلتر
            وكل حفظ بيمر على الـAPI.
          </p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap about-columns">
          <div>
            <h2>الطبقات</h2>
            <ul className="plain-list">
              <li>
                <b>الواجهة:</b> Next.js (App Router) وReact، كل الصفحات بتتقرأ على الخادم (Server Components)،
                والتفاعل في مكونات عميل صغيرة.
              </li>
              <li>
                <b>الخادم:</b> Route Handlers في <code>app/api</code> بترجّع JSON، مع تحقق من المدخلات
                واستعلامات مُعاملة (parameterized).
              </li>
              <li>
                <b>البيانات:</b> PostgreSQL، المخطط في <code>db/schema.sql</code>، وبيانات البذرة في
                <code>db/seed-data.json</code> عبر <code>npm run db:seed</code>.
              </li>
            </ul>
          </div>
          <div>
            <h2>العلاقات</h2>
            <ul className="plain-list">
              <li>إقليم واحد ← محافظات كثيرة.</li>
              <li>محافظة واحدة ← مواقع، محطات تاريخية، معلومات، صور، وقوائم حفظ.</li>
              <li>حذف محافظة بيحذف كل اللي مربوط بيها (ON DELETE CASCADE).</li>
              <li>قائمة الزائر بمفتاح فريد (session_id, governorate_id) لمنع التكرار.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          <h2>الجداول</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الجدول</th>
                  <th>بيخزّن إيه</th>
                </tr>
              </thead>
              <tbody>
                {TABLES.map(([name, description]) => (
                  <tr key={name}>
                    <td>
                      <code>{name}</code>
                    </td>
                    <td>{description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap">
          <h2>واجهة الـAPI</h2>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>الطريقة</th>
                  <th>المسار</th>
                  <th>الوظيفة</th>
                </tr>
              </thead>
              <tbody>
                {ENDPOINTS.map(([method, path, purpose]) => (
                  <tr key={method + path}>
                    <td>
                      <span className="method">{method}</span>
                    </td>
                    <td>
                      <code>{path}</code>
                    </td>
                    <td>{purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="fineprint">
            البحث بيستخدم دالة <code>ar_normalize</code> في Postgres عشان «اسكندرية» و«الإسكندرية» يدّوا نفس
            النتيجة، وفهرس trigram على العمود المحسوب.
          </p>
        </div>
      </section>
    </>
  );
}
