/* لوحة الإدارة ← المؤشرات ← قسم «الرسائل»: أداء رسائل البريد (اليومية والأسبوعية والنشرة الشهرية وغيرها) لكل رسالة:
 *  - الفتح (تقريبي): عدد مرات تحميل بكسل الفتح، يُسجَّله تطبيق Apps Script في mailOpens/<حملة> (سجل لكل فتح).
 *  - الزيارات من الرسالة: كل زيارة للموقع جاءت من رابط في الرسالة (utm_source=email)، وعدد النقرات حسب نوع الرابط، يسجّلها الموقع في analytics/mail/<حملة>.
 * معرّف الحملة يأتي من القالب نفسه: daily-YYYY-MM-DD · weekly-YYYY-MM-DD · monthly-tr-YYYY-MM · monthly-pub-YYYY-MM · msg-YYYY-MM-DD · tpl-<قالب>. */

const DashMail = (() => {
  const LINKS = { login: 'الدخول للحساب', join: 'التسجيل', status: 'حالة الطلب', news: 'الأخبار', request: 'طلب مدرب', monthly: 'النشرة', profile: 'صفحة مدرب', site: 'الموقع', other: 'أخرى' };
  const dateAr = d => new Date(d + 'T00:00:00').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  const TTL = 60e3; let cache = null;
  // وصف الحملة من معرّفها، مع تاريخها للترتيب
  function info(id) {
    let m;
    if ((m = id.match(/^daily-(\d{4}-\d{2}-\d{2})$/))) return { type: 'الرسالة اليومية', title: dateAr(m[1]), d: m[1] };
    if ((m = id.match(/^weekly-(\d{4}-\d{2}-\d{2})$/))) return { type: 'الرسالة الأسبوعية', title: 'أسبوع يبدأ ' + dateAr(m[1]), d: m[1] };
    if ((m = id.match(/^monthly-(tr|pub)-(\d{4}-\d{2})$/))) return { type: m[1] === 'tr' ? 'النشرة الشهرية · للمدربين' : 'النشرة الشهرية · للجمهور', title: MonthlyKit.ymLabel(m[2]), d: m[2] + '-28' };
    if ((m = id.match(/^msg-(\d{4}-\d{2}-\d{2})$/))) return { type: 'رسالة من «كتابة الرسالة»', title: dateAr(m[1]), d: m[1] };
    if ((m = id.match(/^tpl-([a-z0-9-]+)$/))) return { type: 'قالب تلقائي', title: m[1], d: '' };
    return { type: 'رسالة', title: id, d: '' };
  }
  async function load(force) {
    if (!force && cache && Date.now() - cache.at < TTL) return cache;
    const hits = Store.get('analytics/mail') || {}, raw = (await Store.readOnce('mailOpens')) || {};
    const opens = {}; Object.keys(raw).forEach(c => { opens[c] = Object.keys(raw[c] || {}).length; });
    return (cache = { at: Date.now(), hits, opens });
  }
  function rows(d) {
    const ids = [...new Set([...Object.keys(d.hits), ...Object.keys(d.opens)])];
    return ids.map(id => {
      const h = d.hits[id] || {}, l = h.l || {}, o = d.opens[id] || 0, v = Number(h.v) || 0;
      return { id, ...info(id), o, v, l: Object.entries(l).map(([k, n]) => [k, Number(n) || 0]).sort((a, b) => b[1] - a[1]) };
    }).sort((a, b) => (b.d || '').localeCompare(a.d || '') || a.id.localeCompare(b.id)).slice(0, 24);
  }
  function html(rs) {
    if (!rs.length) return '<p class="muted small">لا بيانات بعد. تظهر هنا أرقام كل رسالة تُرسل بعد نسخها من «النشرة الشهرية» أو «المراسلة»، حين يفتحها المستلمون أو ينقرون روابطها.</p>';
    const sum = k => rs.reduce((a, r) => a + r[k], 0), top = {}; rs.forEach(r => r.l.forEach(([k, n]) => { top[k] = (top[k] || 0) + n; }));
    const best = Object.entries(top).sort((a, b) => b[1] - a[1])[0];
    return `<div class="kpis">
        <div class="kpi dark"><i class="fa-solid fa-envelope-open"></i><b class="num">${sum('o')}</b><span>فتح (تقريبي) لآخر ${rs.length} رسالة</span></div>
        <div class="kpi"><i class="fa-solid fa-arrow-pointer"></i><b class="num">${sum('v')}</b><span>زيارة للموقع من الرسائل</span></div>
        <div class="kpi"><i class="fa-solid fa-link"></i><b>${best ? esc(LINKS[best[0]] || best[0]) : '—'}</b><span>أكثر رابط نُقر${best ? ` (${best[1]})` : ''}</span></div>
      </div>
      <div class="tbl-wrap" style="overflow:auto;margin-top:10px"><table class="tbl"><thead><tr><th>الرسالة</th><th>فتح (تقريبي)</th><th>زيارات من الرسالة</th><th>النقرات حسب الرابط</th></tr></thead><tbody>
        ${rs.map(r => `<tr><td><b>${esc(r.type)}</b><br><small class="muted">${esc(r.title)}</small></td><td class="num">${r.o}</td><td class="num">${r.v}</td>
          <td>${r.l.length ? r.l.map(([k, n]) => `<span class="pill gray" style="margin:2px">${esc(LINKS[k] || k)} <b class="num">${n}</b></span>`).join('') : '<small class="muted">—</small>'}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="muted small" style="margin:10px 0 0">«الفتح» رقم تقريبي: يقلّ حين يمنع المستلم تحميل الصور، ويزيد في بريد Apple، ويشمل فتحك أنت للمسودة قبل الإرسال. أما «الزيارات والنقرات» فهي زيارات فعلية للموقع من روابط الرسالة (تُعدّ مرة لكل جلسة، ولا تشمل المشرف).</p>`;
  }
  async function mount(host, force) {
    if (!host) return;
    host.innerHTML = `<div class="an-ext-h"><h2><i class="fa-solid fa-envelope-open-text"></i> الرسائل</h2><button class="btn sm" data-refresh title="تحديث الأرقام"><i class="fa-solid fa-rotate"></i></button></div><div class="pbox" data-body><p class="muted small"><i class="fa-solid fa-spinner fa-spin"></i> جارٍ التحميل…</p></div>`;
    $('[data-refresh]', host).onclick = () => mount(host, true);
    try {
      const d = await load(force); if (!host.isConnected) return;
      $('[data-body]', host).innerHTML = html(rows(d));
    } catch (e) { if (host.isConnected) $('[data-body]', host).innerHTML = '<p class="muted small">تعذّر تحميل أرقام الرسائل.</p>'; }
  }
  return { mount, info };
})();
