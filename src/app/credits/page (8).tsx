import type { Metadata } from 'next';
import { num, photoUrl } from '@/lib/format';
import { listCredits } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'المصادر والحقوق',
  description: 'مصادر البيانات، وصور الموقع وتراخيصها.',
};

export default async function CreditsPage() {
  let photos: Awaited<ReturnType<typeof listCredits>> = [];
  try {
    photos = await listCredits();
  } catch {
    return (
      <section className="section" style={{ paddingTop: 160 }}>
        <div className="wrap">
          <h1 className="section-title">قاعدة البيانات مش متاحة.</h1>
        </div>
      </section>
    );
  }

  return (
    <section className="section" style={{ paddingTop: 140 }}>
      <div className="wrap">
        <span className="eyebrow">المصادر</span>
        <h1 className="section-title">الصور والحقوق.</h1>
        <p className="lead">
          {num(photos.length)} صورة، كلها من ويكيميديا كومنز بتراخيص تسمح بالاستخدام. كل صورة ليها صف في
          جدول <code>photos</code> فيه اسمها وصاحبها وترخيصها ورابط صفحتها الأصلية.
        </p>

        <div className="source-block">
          <h2>مصادر الأرقام</h2>
          <ul>
            <li>السكان والمساحة: تقديرات الجهاز المركزي للتعبئة العامة والإحصاء (١ يوليو ٢٠٢٣) عبر citypopulation.de.</li>
            <li>مواقع التراث العالمي: قائمة اليونسكو الرسمية (٧ مواقع داخل المحافظات المذكورة).</li>
            <li>الحكايات والوصف: صفحات المشروع الأصلية ومصادرها المنشورة.</li>
          </ul>
        </div>

        <div className="credit-list">
          {photos.map((photo) => (
            <div className="credit" key={photo.id}>
              <img src={photoUrl(photo.filename)} alt="" width={88} height={66} loading="lazy" />
              <div>
                <b>{photo.source_title ?? photo.filename}</b>
                <small>
                  {photo.credit_name} — {photo.credit_license}
                  <br />
                  {photo.governorate_name_ar}
                  {photo.source_url && (
                    <>
                      {' · '}
                      <a href={photo.source_url} target="_blank" rel="noopener noreferrer">
                        صفحة الصورة على كومنز
                      </a>
                    </>
                  )}
                </small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
