/* لوحة الإدارة ← المراسلة ← «الرسالة الأسبوعية» (وبيانات النشرة الشهرية: واجهتها في js/admin-monthly.js): تولّد رسالة بريد واحدة منسّقة فيها
 * (1) أخبار المدربين المنشورة في فترة تختارها (الطويل منها يُختصر برابط «قراءة الخبر كاملاً» إلى صفحته) مع تحفيز لكتابة الأخبار،
 * (2) إعلانات تبويب «إعلانات عبر الإنترنت» المنشورة في الفترة نفسها، بين مقدمة وخاتمة ثابتتين (قابلتين للتعديل والحفظ).
 * تُحمَّل الرسالة المولَّدة في تبويب «كتابة الرسالة» كمسودة لتراجعها وتعدّلها ثم تختار المستلمين وترسلها بآلية المراسلة المعتادة. */

const WEEKLY_DEFAULT = {
  subject: 'الرسالة الأسبوعية - مدرّبون سعوديّون',
  intro: 'السلام عليكم ورحمة الله وبركاته\n\nأ. {first}،\n\nيسعدنا أن نضع بين يديك **ملخص هذا الأسبوع** في منصة «مدرّبون سعوديّون»: أبرز ما شاركه زملاؤك المدربون من أخبار وإنجازات، وما نُشر في تبويب «إعلانات عبر الإنترنت» من إعلانات عامة لجهات تبحث عن مدربين.',
  outro: 'نشكر لك ثقتك بمنصتك، ونتطلع إلى أن نقرأ أخبارك وإنجازاتك في الأسبوع القادم.\n\nمع خالص التحية،\n**فريق منصة مدرّبون سعوديّون**'
};
const MONTHLY_DEFAULT = {
  subject: 'حصاد منصة مدرّبون سعوديّون لشهر {month}',
  intro: 'السلام عليكم ورحمة الله وبركاته\n\nزميلنا المدرب / زميلتنا المدربة،\n\nنضع بين يديك **حصاد منصة «مدرّبون سعوديّون» لشهر {month}**: أرقام الزيارات وفرص التدريب والوظائف، وأبرز أخبار المدربين، وتعريف بما تقدمه المنصة للمدرب السعودي.',
  outro: 'يسعدنا انضمامك إلى مجتمع المدربين السعوديين، وإن كان لديك أي استفسار فنحن بخدمتك.\n\nمع خالص التحية،\n**فريق منصة مدرّبون سعوديّون**'
};
// نسخة النشرة الشهرية للمدربين المسجلين فعلاً: بلا دعاية للموقع ولا تسجيل ولا مزايا ولا أسعار
const MONTHLY_TR_DEFAULT = {
  subject: 'نشرة {month} لمدربي منصة مدرّبون سعوديّون',
  intro: 'السلام عليكم ورحمة الله وبركاته\n\nزميلنا المدرب / زميلتنا المدربة،\n\nنضع بين يديك **نشرة شهر {month}** في منصة «مدرّبون سعوديّون»: أرقام الشهر، والموضوعات التي طلبتها الجهات، وأخبار وإنجازات زملائك المدربين.',
  outro: 'نشكر لك ثقتك بمنصتك، ونتطلع إلى أن نقرأ أخبارك وإنجازاتك في الشهر القادم.\n\nمع خالص التحية،\n**فريق منصة مدرّبون سعوديّون**'
};
const MonthlyUI = { ym: '', subject: null, intro: null, outro: null, doc: null };
const MonthlyTrUI = { subject: null, intro: null, outro: null, doc: null };
const WeeklyUI = { from: '', to: '', news: true, ads: true, subject: null, intro: null, outro: null };

(() => {
  const ymd = d => { const z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
  const dayStart = v => new Date(`${v}T00:00:00`).getTime(), dayEnd = v => new Date(`${v}T23:59:59.999`).getTime();
  const fmt = ts => new Date(ts).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  // تنظيف نص المستخدم من رموز التنسيق والمتغيرات حتى لا تُفسّر داخل الرسالة
  const clean = s => String(s == null ? '' : s).replace(/\*\*/g, '').replace(/[{}]/g, '').replace(/\[([^\]]*)\]\(/g, '$1 (').replace(/\r/g, '').trim();
  const cut = (s, n) => { s = clean(s).replace(/\n{2,}/g, '\n'); return s.length > n ? [s.slice(0, n).replace(/\s+\S*$/, '') + '…', true] : [s, false]; };
  const get = () => ({ ...WEEKLY_DEFAULT, ...(Store.get('settings/weekly') || {}) });
  const inRange = (o, f, t) => (o.ts || 0) >= dayStart(f) && (o.ts || 0) <= dayEnd(t);
  const newsOf = (f, t) => News.visible().filter(n => inRange(n, f, t));
  const adsOf = (f, t) => Opps.approved().filter(o => inRange(o, f, t));

  // أقسام الأخبار (مشتركة بين الرسالة الأسبوعية ورسالة غير المسجلين)
  function newsBlocks(blocks, from, to, base, login, unreg, heading) {
    const list = newsOf(from, to);
    blocks.push({ t: 'h', text: heading || '📰 أخبار المدربين هذا الأسبوع', align: 'start' });
    if (!list.length) blocks.push({ t: 'p', text: unreg ? 'لم يُنشر أي خبر خلال هذه الفترة، وسنوافيك بالجديد في الرسالة القادمة بإذن الله.' : 'لم يُنشر أي خبر خلال هذه الفترة. كن أنت أول من يشارك جديده!', align: 'start' });
    list.forEach(n => {
      const t = Store.get(`trainers/${n.trainerId}`) || {}, kind = (News.kinds.find(k => k[0] === n.kind) || News.kinds[0])[1];
      const [ex, long] = n.summary ? [clean(n.summary), true] : cut(n.body, 240), url = `${base}#/news/${encodeURIComponent(n.id)}`;
      const text = `**${clean(n.title)}**\n${clean(t.name)}${t.title ? ' - ' + cut(t.title, 70)[0] : ''}\n${kind} · ${fmt(n.ts)}${ex ? '\n\n' + ex : ''}${long ? `\n[قراءة الخبر كاملاً ←](${url})` : `\n[عرض الخبر ←](${url})`}`;
      const photo = !t.noPhoto && Data.photo(t);
      blocks.push(photo ? { t: 'imgtext', url: photo, text, side: 'start', alt: clean(t.name) } : { t: 'box', text });
    });
    if (unreg) {
      blocks.push({ t: 'box', text: '✍️ **تريد أن يظهر خبرك هنا؟**\nبعد اكتمال تسجيلك النهائي تستطيع نشر أخبارك وإنجازاتك ودوراتك القادمة باسمك وصورتك في الصفحة الرئيسية وصفحتك الخاصة.' });
      blocks.push({ t: 'p', text: '**مسجل مسبقاً؟**', align: 'center' });
      blocks.push({ t: 'btn', text: 'تابع حالة طلبك', url: `${base}#/status`, align: 'center' });
    } else {
      blocks.push({ t: 'box', text: '✍️ **هل لديك خبر أو إنجاز أو مشاركة أو دورة قادمة؟**\nادخل حسابك في المنصة ← تبويب «أخباري» واكتب خبرك في دقيقة، وسيظهر باسمك وصورتك في الصفحة الرئيسية وصفحتك، وقد يُضمَّن في الرسالة الأسبوعية القادمة.' });
      blocks.push({ t: 'btn', text: 'اكتب خبرك الآن', url: login, align: 'center' });
    }
  }

  function build({ from, to, news, ads, intro, outro, subject }) {
    const base = siteBase(), blocks = [], login = `${base}#/login`;
    blocks.push({ t: 'p', text: intro, align: 'start' });
    blocks.push({ t: 'box', text: `📅 ملخص الفترة من **${fmt(dayStart(from))}** إلى **${fmt(dayStart(to))}**` });
    if (news) newsBlocks(blocks, from, to, base, login, false);
    if (news && ads) blocks.push({ t: 'hr' });
    if (ads) {
      const list = adsOf(from, to);
      blocks.push({ t: 'h', text: '📢 إعلانات عبر الإنترنت هذا الأسبوع', align: 'start' });
      blocks.push({ t: 'p', text: `ملخص أسبوعي لما نُشر في تبويب «إعلانات عبر الإنترنت» داخل حسابك طوال أيام الفترة: إعلانات عامة لجهات تبحث عن مدربين، نتلقاها من مواقع الإنترنت ومنصات التواصل أو تصلنا مباشرة. نحاول قدر الإمكان التحقق من صحتها وسلامة مصدرها، ونهيب بك التحقق دائماً عند إجراء أي تعاملات عبر الإنترنت.`, align: 'start' });
      if (!list.length) blocks.push({ t: 'p', text: 'لم تُنشر إعلانات جديدة خلال هذه الفترة.', align: 'start' });
      list.forEach((o, i) => {
        const [ex, long] = cut(o.desc, 360), meta = [o.org && clean(o.org), o.site && clean(o.site), `نُشر ${fmt(o.ts)}`, o.deadline && `آخر موعد ${fmt(o.deadline)}`].filter(Boolean).join(' · ');
        const u = /^https:\/\/[^\s"'<>)]+$/.test(o.url || '') ? o.url : '';
        blocks.push({ t: 'box', text: `**${i + 1}. ${clean(o.title)}**\n${meta}${ex ? '\n\n' + ex : ''}${long ? `\n[التفاصيل الكاملة في حسابك ←](${login})` : ''}${u ? `\n[فتح الإعلان الأصلي ←](${u})` : ''}` });
      });
      blocks.push({ t: 'btn', text: 'تصفّح الإعلانات في حسابك', url: login, align: 'center' });
    }
    blocks.push({ t: 'hr' });
    blocks.push({ t: 'p', text: outro, align: 'start' });
    return { subject: subject || WEEKLY_DEFAULT.subject, blocks, atts: [], campaign: `weekly-${from}` };
  }

  window.mailWeekly = function (body, main) {
    if (!WeeklyUI.from) { WeeklyUI.to = ymd(new Date()); WeeklyUI.from = ymd(new Date(Date.now() - 6 * 86400000)); }
    const S = { ...get(), ...Object.fromEntries(['subject', 'intro', 'outro'].filter(k => WeeklyUI[k] != null).map(k => [k, WeeklyUI[k]])) }, nN = newsOf(WeeklyUI.from, WeeklyUI.to).length, nA = adsOf(WeeklyUI.from, WeeklyUI.to).length;
    body.innerHTML = `<div class="pbox">
      <h3><i class="fa-solid fa-calendar-week"></i> الرسالة الأسبوعية</h3>
      <p class="small muted">تجمع أخبار المدربين وإعلانات «إعلانات عبر الإنترنت» المنشورة في الفترة المختارة في رسالة بريد واحدة منسّقة بهوية المنصة. بعد التوليد تُفتح في «كتابة الرسالة» لتراجعها وتعدّلها وتختار المستلمين وترسل.</p>
      <div class="bl-bar"><label>من تاريخ<input type="date" id="wk-from" value="${esc(WeeklyUI.from)}"></label><label>إلى تاريخ<input type="date" id="wk-to" value="${esc(WeeklyUI.to)}"></label>
        <button type="button" class="btn sm ghost" data-wr="7">آخر 7 أيام</button><button type="button" class="btn sm ghost" data-wr="14">آخر 14 يوماً</button></div>
      <div class="bl-bar"><label class="chk" style="margin:0"><input type="checkbox" id="wk-news" ${WeeklyUI.news ? 'checked' : ''}><span>أخبار المدربين <b class="num">(${nN})</b></span></label>
        <label class="chk" style="margin:0"><input type="checkbox" id="wk-ads" ${WeeklyUI.ads ? 'checked' : ''}><span>إعلانات عبر الإنترنت <b class="num">(${nA})</b></span></label></div>
      ${field('عنوان الرسالة (Subject)', `<input id="wk-sub" value="${esc(S.subject)}">`)}
      ${field('المقدمة الثابتة', `<textarea id="wk-intro" rows="6">${esc(S.intro)}</textarea>`, 'يمكنك استعمال {first} للاسم الأول و**نص** للخط العريض')}
      ${field('الخاتمة الثابتة', `<textarea id="wk-outro" rows="4">${esc(S.outro)}</textarea>`)}
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="wk-save"><i class="fa-solid fa-floppy-disk"></i> حفظ العنوان والمقدمة والخاتمة</button>
        <button class="btn" id="wk-prev"><i class="fa-solid fa-eye"></i> معاينة</button>
        <button class="btn primary" id="wk-gen"><i class="fa-solid fa-wand-magic-sparkles"></i> توليد الرسالة وفتحها للإرسال</button></div></div>`;
    const read = () => ({ from: $('#wk-from', body).value, to: $('#wk-to', body).value, news: $('#wk-news', body).checked, ads: $('#wk-ads', body).checked, subject: $('#wk-sub', body).value.trim(), intro: $('#wk-intro', body).value.trim(), outro: $('#wk-outro', body).value.trim() });
    const sync = () => { const r = read(); Object.assign(WeeklyUI, { from: r.from, to: r.to, news: r.news, ads: r.ads, subject: r.subject, intro: r.intro, outro: r.outro }); };
    ['#wk-from', '#wk-to', '#wk-news', '#wk-ads'].forEach(sel => { $(sel, body).onchange = () => { sync(); mailWeekly(body, main); }; });
    $$('[data-wr]', body).forEach(b => b.onclick = () => { sync(); WeeklyUI.to = ymd(new Date()); WeeklyUI.from = ymd(new Date(Date.now() - (Number(b.dataset.wr) - 1) * 86400000)); mailWeekly(body, main); });
    $('#wk-save', body).onclick = () => { const r = read(); Store.set('settings/weekly', { subject: r.subject, intro: r.intro, outro: r.outro }); toast('تم الحفظ'); };
    const valid = r => { if (!r.from || !r.to || r.from > r.to) { toast('اختر فترة صحيحة', 'error'); return false; } if (!r.news && !r.ads) { toast('اختر قسماً واحداً على الأقل', 'error'); return false; } return true; };
    $('#wk-prev', body).onclick = () => { const r = read(); if (!valid(r)) return; const doc = build(r); const m = modal(`<h3><i class="fa-solid fa-eye"></i> معاينة الرسالة الأسبوعية</h3><iframe id="wk-frame" style="width:100%;height:70vh;border:1px solid var(--line);border-radius:12px;background:#fff"></iframe>`, { wide: true }); $('#wk-frame', m.el).srcdoc = `<meta charset="utf-8"><body style="margin:0">${mailHtml(doc, mailVarsFor({ name: 'أ. سارة محمد', slug: 'sarah' }), mailOpts())}</body>`; };
    $('#wk-gen', body).onclick = async () => {
      const r = read(); if (!valid(r)) return;
      const cur = mailDoc(); if ((cur.blocks.length > 1 || cur.subject) && !await confirmBox('سيستبدل التوليد المسودة الحالية في «كتابة الرسالة». متابعة؟', { ok: 'متابعة' })) return;
      Store.set('settings/weekly', { subject: r.subject, intro: r.intro, outro: r.outro });
      MailUI.doc = build(r); mailSaveDraft(); MailUI.tab = 'compose'; aMail(main); toast('جُهّزت الرسالة الأسبوعية: راجعها ثم اختر المستلمين وأرسل');
    };
  };

  /* ===== الرسالة الشهرية لغير المسجلين =====
   * تُولَّد في بداية كل شهر ميلادي عن الشهر المنتهي (أو أي شهر تختاره): زيارات الشهر والإجمالي، فرص التعاون والوظائف (بتوضيح الواجهة الرئيسية)،
   * مجالات التدريب المطلوبة، وأخبار المدربين، ثم مزايا المنصة وحساب المدرب وفوائده ونموذج بطاقة، مع زر «سجّل كمدرب سعودي» يتكرر في الرسالة.
   * تُنسخ بتصميمها الكامل للصقها في Gmail، أو تُفتح للإرسال من المنصة. */
  const parseLines = txt => String(txt || '').split('\n').map(l => l.split('|').map(x => clean(x))).filter(a => a.length >= 2 && (a[1] || a[2])).map(a => a.length === 2 ? { ic: '✨', ti: a[0], de: a[1] } : { ic: a[0] || '✨', ti: a[1], de: a.slice(2).join(' - ') });
  const lineBox = (heading, items) => items.length ? [{ t: 'h', text: heading, align: 'start' }, ...items.map(x => ({ t: 'box', text: `${x.ic}  **${x.ti}**${x.de ? '\n' + x.de : ''}` }))] : [];
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const ymLabel = ym => `${MONTHS_AR[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
  const num = n => (Number(n) || 0).toLocaleString('en-US');
  // النص المحفوظ سابقاً يتحدّث تلقائياً إلى الصياغة الجديدة («وتعريف» بدل «وتذكير»)
  const getM = () => { const m = { ...MONTHLY_DEFAULT, ...(Store.get('settings/monthly') || {}) }; m.intro = String(m.intro || '').replace('وتذكير بما تقدمه', 'وتعريف بما تقدمه');
    return m; };
  const monthOptions = () => Array.from({ length: 14 }, (_, k) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - k); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
  const prevMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const homeStatTexts = () => { const sec = arr(Store.get('content/home/list')).find(x => x && x.type === 'monthstats'); return { ...SECTION_TYPES.monthstats.def(), ...((sec && sec.d) || {}) }; };
  const platformVisitsTotal = () => {   // نفس معادلة عدّاد الصفحة الرئيسية
    const P = Store.get('stats/platform') || {}, v = Number(Store.get('stats/visits')) || 0, sec = arr(Store.get('content/home/list')).find(x => x && x.type === 'visits');
    return (Number(P.sessionsAll) || 0) + Math.max(0, v - (Number(P.visitsAtSync) || 0)) + (Number((sec && sec.d && sec.d.base) || 0) || 0);
  };
  const monthVisits = ym => {
    const g = Store.get(`analytics_ext/monthly/${ym.replace('-', '')}`), ga = g && g.ga && g.ga.mon && g.ga.mon.sessions;
    if (ga != null) return Number(ga) || 0;
    const days = Store.get('analytics/day') || {}, pre = ym.replace('-', '');
    return Object.keys(days).filter(k => k.startsWith(pre)).reduce((t, k) => t + (Number((days[k] || {}).visits) || 0), 0);
  };
  const ymOfTs = ts => { const d = new Date((ts || 0) + 3 * 36e5); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };
  function buildMonthly({ ym, subject, intro, outro }) {
    const base = siteBase(), blocks = [], mname = ymLabel(ym), last = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), fee = (Data.content().join || {}).fee || 720;
    const T = homeStatTexts(), st = Store.get(`stats/month/${ym}`) || {}, comp = MonthStats.compute()[ym] || {};
    const opp = Math.max(Number(st.requests) || 0, comp.requests || 0) + Math.max(Number(st.ads) || 0, comp.ads || 0), jobs = Math.max(Number(st.jobs) || 0, comp.jobs || 0);
    const reg = { t: 'btn', text: 'سجّل كمدرب سعودي', url: `${base}#/join`, align: 'center' }, free = { t: 'p', text: '🎁 **جرّب المنصة مجاناً لمدة شهر**', align: 'center' };
    const cta = () => { blocks.push({ ...free }); blocks.push({ ...reg }); };   // كما في صفحة النشرة: عبارة التجربة المجانية فوق زر التسجيل، وتتكرر خلال الرسالة
    const sub = x => String(x || '').replace(/\{month\}/g, mname).replace(/\{fee\}/g, String(fee));
    blocks.push({ t: 'h', text: `النشرة الشهرية لمنصة مدرّبون سعوديّون · ${mname}`, align: 'start' });
    blocks.push({ t: 'p', text: sub(intro), align: 'start' });
    blocks.push({ t: 'btn', text: 'اقرأ النشرة كاملة وحمّلها PDF', url: `${base}monthly/`, align: 'center' });
    cta();
    blocks.push({ t: 'h', text: `📊 أرقام المنصة في شهر ${mname}`, align: 'start' });
    blocks.push({ t: 'stat', num: num(monthVisits(ym)), text: `زيارات المنصة خلال شهر ${mname}` });
    blocks.push({ t: 'stat', num: num(platformVisitsTotal()), text: `إجمالي زيارات المنصة حتى ${fmt(Date.now())}` });
    blocks.push({ t: 'stat', num: num(opp), text: clean(T.lReq), note: clean(T.tReq) });
    blocks.push({ t: 'stat', num: num(jobs), text: clean(T.lJobs), note: clean(T.tJobs) });
    cta();
    // عناوين البرامج المطلوبة: تُسحب تلقائياً من بطاقات قسم «من طلبات هذا الشهر» للشهر المختار (المرفوعة من ملف العناوين)، بلا تكرار
    const seen = new Map(), titles = [];
    Store.list('showcase').filter(x => ymOfTs(x.ts) === ym).sort((a, b) => (b.ts || 0) - (a.ts || 0)).forEach(x => { const c = clean(x.title).replace(/\s+/g, ' '), k = c.toLowerCase(); if (!c) return; if (seen.has(k)) { seen.get(k).n += Number(x.n) || 0; return; } const o = { c, n: Number(x.n) || 0, spec: x.spec, org: clean(x.org), city: clean(x.city), ts: x.ts }; seen.set(k, o); titles.push(o); });
    titles.sort((a, b) => b.n - a.n);   // الأكثر طلباً أولاً
    if (titles.length) {
      blocks.push({ t: 'h', text: '🎯 مجالات وموضوعات التدريب المطلوبة هذا الشهر', align: 'start' });
      blocks.push({ t: 'box', text: titles.map(x => `• **${x.c}**${x.city ? ` — ${x.city}` : ''}${x.n > 0 ? ` (${num(x.n)} ${x.n === 1 ? 'فرصة' : 'فرص'})` : ''}`).join('\n') });
    }
    cta();
    newsBlocks(blocks, `${ym}-01`, `${ym}-${String(last).padStart(2, '0')}`, base, `${base}#/login`, true, `📰 أخبار المدربين خلال شهر ${mname}`);
    cta();
    blocks.push({ t: 'hr' });
    blocks.push({ t: 'h', text: '🪧 هكذا تظهر بطاقتك التعريفية', align: 'start' });
    blocks.push({ t: 'img', url: `${base}assets/card-sample.jpg`, alt: 'نموذج افتراضي لبطاقة مدرب على المنصة', w: 'full', align: 'center', link: `${base}#/join` });
    blocks.push({ t: 'p', text: 'نموذج افتراضي للبطاقة التعريفية', align: 'center' });
    // المزايا من المحتوى التسويقي المركزي (لوحة الإدارة ← المحتوى العام ← المزايا والعوائد): الحصرية للمشتركين تُوسم بلون مختلف
    const P = Pitch.get(), HEAD = { platform: '🌟 ', account: '🪪 ', value: '💎 ' };
    Object.entries(PITCH_GROUPS).forEach(([g, label]) => {
      const list = P.items.filter(i => i.g === g); if (!list.length) return;
      blocks.push({ t: 'h', text: HEAD[g] + label, align: 'start' });
      list.forEach(i => blocks.push({ t: 'box', text: `${i.em || '✨'}  **${clean(i.t)}**${i.tr ? ' [[t:متاحة للتجربة المجانية]]' : i.x ? ' [[حصرية للمشتركين]]' : ''}${Pitch.brief(i) ? '\n' + clean(Pitch.brief(i)) : ''}` }));
      if (g === 'value') blocks.push({ t: 'p', text: sub(`[[${Pitch.offer}]] **{fee} ريال** ${((Data.content().join || {}).period) || 'اشتراك مرة واحدة'}، ${Pitch.renew}. ${Pitch.perDay(fee)}.`), align: 'start' });
    });
    cta();
    blocks.push({ t: 'hr' });
    // الختام: لوحة الرسوم والمزايا بهوية قسم «انضم كمدرب» (مصدرها المحتوى التسويقي المركزي)
    blocks.push({ t: 'price', img: `${base}assets/card-sample.jpg`, alt: 'نموذج بطاقة مدرب على المنصة', ribbon: 'شهر تجربة مجانية', offer: Pitch.offer, num: String(fee), unit: 'ريال ' + (((Data.content().join || {}).period) || 'اشتراك مرة واحدة'), note: Pitch.renew, per: Pitch.perDay(fee),
      items: P.items.filter(i => i.id !== 'trial').map(i => ({ t: clean(i.s || i.t), tag: Pitch.tagText(i), tone: i.tr ? 'g' : 'a' })), text: 'سجّل كمدرب الآن', url: `${base}#/join` });
    blocks.push({ t: 'p', text: sub(outro), align: 'start' });
    return { subject: sub(subject), blocks, atts: [], campaign: `monthly-pub-${ym}` };
  }
  /* النشرة الشهرية للمدربين المسجلين: أرقام الشهر ← ما طلبته الجهات ← أخبار الزملاء ← ما تفعله الآن في حسابك.
   * لا تحوي دعاية للموقع ولا زر تسجيل ولا مزايا ولا أسعار ولا نموذج بطاقة (هذه للجمهور في النسخة العامة). */
  const getMT = () => ({ ...MONTHLY_TR_DEFAULT, ...(Store.get('settings/monthlyTr') || {}) });
  function buildMonthlyTrainers({ ym, subject, intro, outro }) {
    const base = siteBase(), blocks = [], mname = ymLabel(ym), last = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate(), login = `${base}#/login`;
    const sub = x => String(x || '').replace(/\{month\}/g, mname);
    const d = reportData(ym), TOP = 15;
    blocks.push({ t: 'h', text: `نشرة ${mname} · منصة مدرّبون سعوديّون`, align: 'start' });
    blocks.push({ t: 'p', text: sub(intro), align: 'start' });
    blocks.push({ t: 'h', text: `📊 أرقام المنصة في شهر ${mname}`, align: 'start' });
    d.stats.forEach(s => blocks.push({ t: 'stat', num: s.num, text: s.label, ...(s.note ? { note: s.note } : {}) }));
    blocks.push({ t: 'box', text: '🔑 **أين تجد الفرص والوظائف؟**\nادخل حسابك: الفرص في تبويب **«طلبات عامة»**، ووظائف التدريب في تبويب **«وظائف التدريب»** (يُفتح لأصحاب الاشتراك الكامل).' });
    blocks.push({ t: 'btn', text: 'ادخل حسابك وتصفّح الفرص', url: login, align: 'center' });
    if (d.titles.length) {
      const more = d.titles.length - TOP;
      blocks.push({ t: 'h', text: '🎯 أكثر الموضوعات التي طلبتها الجهات هذا الشهر', align: 'start' });
      blocks.push({ t: 'box', text: d.titles.slice(0, TOP).map(x => `• **${x.c}**${x.city ? ` — ${x.city}` : ''}${x.n > 0 ? ` (${num(x.n)} ${x.n === 1 ? 'فرصة' : 'فرص'})` : ''}`).join('\n') + (more > 0 ? `\n\nو${num(more)} موضوعاً آخر في النشرة الكاملة.` : '') });
      blocks.push({ t: 'p', text: 'راجع تخصصاتك وموضوعاتك في صفحتك الشخصية لتتوافق مع ما يُطلب.', align: 'start' });
      blocks.push({ t: 'btn', text: 'اقرأ النشرة كاملة وحمّلها PDF', url: `${base}monthly/?m=${ym}`, align: 'center' });
    }
    newsBlocks(blocks, `${ym}-01`, `${ym}-${String(last).padStart(2, '0')}`, base, login, false, `📰 أخبار الزملاء المدربين خلال شهر ${mname}`);
    blocks.push({ t: 'hr' });
    blocks.push({ t: 'p', text: sub(outro), align: 'start' });
    return { subject: sub(subject), blocks, atts: [], campaign: `monthly-tr-${ym}` };
  }
  // نسخ الرسالة بتصميمها (HTML منسّق) للصقها في Gmail مباشرة
  async function copyRich(html, plain) {
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }) })]); return true; } catch { /* نحاول الطريقة البديلة */ }
    const box = document.createElement('div'); box.contentEditable = 'true'; box.style.cssText = 'position:fixed;left:-9999px;top:0;width:700px'; box.innerHTML = html; document.body.appendChild(box);
    const r = document.createRange(); r.selectNodeContents(box); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* ignore */ } sel.removeAllRanges(); box.remove(); return ok;
  }
  // أدوات بيانات النشرة الشهرية: تُستعمل من صفحة «النشرة الشهرية» المستقلة (js/admin-monthly.js)
  window.MonthlyKit = { reportData, promoText, buildMonthly, buildMonthlyTrainers, getM, getMT, ymLabel, monthOptions, prevMonth, copyRich, monthVisits, ymOfTs };

  // بيانات التقرير الشهري (PDF): هي نفسها أرقام الرسالة الشهرية لغير المسجلين حتى لا يختلف الرقم بين الموضعين
  function reportData(ym) {
    const mname = ymLabel(ym), last = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
    const T = homeStatTexts(), st = Store.get(`stats/month/${ym}`) || {}, comp = MonthStats.compute()[ym] || {};
    const opp = Math.max(Number(st.requests) || 0, comp.requests || 0) + Math.max(Number(st.ads) || 0, comp.ads || 0), jobs = Math.max(Number(st.jobs) || 0, comp.jobs || 0);
    const seen = new Map(), titles = [];
    Store.list('showcase').filter(x => ymOfTs(x.ts) === ym).sort((a, b) => (b.ts || 0) - (a.ts || 0)).forEach(x => { const c = clean(x.title).replace(/\s+/g, ' '), k = c.toLowerCase(); if (!c) return; if (seen.has(k)) { seen.get(k).n += Number(x.n) || 0; return; } const o = { c, n: Number(x.n) || 0, spec: x.spec, org: clean(x.org), city: clean(x.city), ts: x.ts }; seen.set(k, o); titles.push(o); });
    titles.sort((a, b) => b.n - a.n);
    return { ym, mname, titles, news: newsOf(`${ym}-01`, `${ym}-${String(last).padStart(2, '0')}`), stats: [
      { num: num(monthVisits(ym)), label: `زيارات المنصة خلال شهر ${mname}` },
      { num: num(platformVisitsTotal()), label: `إجمالي زيارات المنصة حتى ${fmt(Date.now())}` },
      { num: num(opp), label: clean(T.lReq), note: clean(T.tReq) },
      { num: num(jobs), label: clean(T.lJobs), note: clean(T.tJobs) }] };
  }
  // نص ترويج واتساب لرابط النشرة الشهرية (يُلصق مع الرابط): أرقام الشهر من نفس بيانات التقرير
  function promoText(ym) {
    const d = reportData(ym), v = d.stats[0].num, opp = d.stats[2].num, jobs = d.stats[3].num;
    return `نشرة منصة «مدرّبون سعوديّون» عن ${d.mname} صدرت 📰

📊 ${v} زيارة للمنصة في الشهر
🤝 ${opp} فرصة تعاون من الجهات التدريبية
💼 ${jobs} وظيفة تدريب من عشرات المصادر
🗂️ ${d.titles.length} موضوعاً طلبته الجهات${d.news.length ? `\n🏆 وأخبار وإنجازات ${d.news.length} من المدربين` : ''}

اطّلع على النشرة كاملة، وحمّلها PDF من الرابط:
${siteBase()}monthly/

🎁 جرّب المنصة مجاناً لمدة شهر، وسجّل كمدرب سعودي:
${siteBase()}#/join

المنصة حصرية للمدربين السعوديين، والاشتراك مرة واحدة، والاستفادة مدى الحياة دون تجديد.`;
  }

  /* ===== «الرسالة اليومية»: قالب جاهز للجيميل بأعداد الفرص والوظائف المنشورة (اليوم · منذ الأحد · منذ أول الشهر) ===== */
  // الفرص = إعلانات الإدارة العامة + طلبات التواصل المخصصة من الجهات (اطلب مدرباً + التواصل المباشر)، والوظائف = المجلوبة (الحالية والأرشيف)؛ كما تحسبها إحصاءات الشهر في المنصة. الحدود بتوقيت الرياض، والأسبوع يبدأ يوم الأحد.
  const DAILY_DEFAULT = {
    subject: 'الرسالة اليومية: فرص ووظائف التدريب - {date}',
    intro: 'السلام عليكم ورحمة الله وبركاته\n\nزميلنا المدرب،\n\nإليك **ملخص ما نُشر في المنصة** من فرص ووظائف تدريب خلال اليوم والأسبوع والشهر، لتتابعها من حسابك وتتقدّم لما يناسبك.',
    outro: 'نتمنى لك التوفيق في فرصك القادمة.\n\nمع خالص التحية،\n**فريق منصة مدرّبون سعوديّون**',
    exclude: 'أحمد فته'   // مدربون لا تصلهم الرسالة اليومية: سطر لكل اسم مدرب (أو رقم عضويته أو إيميله)
  };
  const dailyGet = () => ({ ...DAILY_DEFAULT, ...(Store.get('settings/daily') || {}) });
  const dailyCounts = () => {
    const RY = 3 * 36e5, now = Date.now(), r = new Date(now + RY), y = r.getUTCFullYear(), m = r.getUTCMonth(), d = r.getUTCDate(), dow = r.getUTCDay();
    const t0 = Date.UTC(y, m, d) - RY, w0 = Date.UTC(y, m, d - dow) - RY, m0 = Date.UTC(y, m, 1) - RY;
    const cnt = (nodes, from) => nodes.reduce((a, n) => a + Store.list(n).filter(x => x && x.ts >= from && x.ts <= now + 6e4).length, 0);
    const ads = ['opportunities'], ask = ['requests', 'leads'], job = ['jobs', 'jobsOld'];
    // ads = إعلانات فرص تدريب عامة (نشرتها الإدارة) · ask = طلبات تواصل مخصصة (من الجهات إلى الإدارة «اطلب مدرباً» أو إلى مدرب محدد)؛ الفرص = مجموعهما
    const part = from => { const a1 = cnt(ads, from), q1 = cnt(ask, from); return { n: a1 + q1, ads: a1, ask: q1 }; };
    return { now, t0, w0, m0, day: part(t0), week: part(w0), month: part(m0), jobWeek: cnt(job, w0), jobMonth: cnt(job, m0) };
  };
  const dayLong = ts => new Date(ts).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Riyadh' });
  const dayShort = ts => new Date(ts).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', timeZone: 'Asia/Riyadh' });
  const dailyNorm = x => String(x || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
  const dailyExcluded = (t, email, list) => list.some(l => { l = dailyNorm(l); return l && (l.includes('@') ? l === email : (dailyNorm(t.name).includes(l) || dailyNorm(t.code) === l || dailyNorm(t.id) === l)); });
  const dailyEmails = (audience = 'open') => { const oo = MailOpt.set(), ex = String((window.__dailyUI && window.__dailyUI.exclude != null ? window.__dailyUI.exclude : dailyGet().exclude) || '').split('\n').filter(x => x.trim()); return [...new Set(Store.list('trainers').filter(t => t && t.status === 'active' && (audience === 'expired' ? Trial.plan(t) === 'expired' : Trial.plan(t) !== 'expired')).map(t => { const e = String((Store.get(`private/${t.id}`) || {}).email || '').trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && !dailyExcluded(t, e, ex) && !MailOpt.has(e, oo) ? e : ''; }).filter(Boolean))]; };
  const DAILY_ADS_MAX = 8;   // أقصى عدد فرص عامة تُعرض تفصيلاً في الرسالة، والباقي يُحال إلى الحساب
  function buildDaily({ subject, intro, outro }, kind = 'opps') {   // kind: opps (الفرص + الإحصاءات) | stats (الإحصاءات فقط)
    const base = siteBase(), c = dailyCounts(), blocks = [], date = dayLong(c.now), wa = (Data.content().contact || {}).whatsapp || window.ST_CONFIG.platformWhatsapp || '';
    const sub = x => String(x || '').replace(/\{date\}/g, date);
    const unit = (n, one, many) => (n === 1 ? one : many);
    blocks.push({ t: 'h', text: `الرسالة اليومية · ${date}`, align: 'start' });
    blocks.push({ t: 'p', text: sub(intro), align: 'start' });
    blocks.push({ t: 'h', text: '📌 فرص التدريب المنشورة', align: 'start' });
    const split = (x, when) => ({ t: 'stat', num: num(x.n), text: `${unit(x.n, 'فرصة منشورة', 'فرص منشورة')} ${when[0]}`, note: `${when[1]}\nإعلانات فرص تدريب عامة: **${num(x.ads)}**\nطلبات تواصل مخصصة: **${num(x.ask)}**` });
    blocks.push(split(c.day, ['اليوم', dayShort(c.now)]));
    blocks.push(split(c.week, ['منذ بداية الأسبوع', `تراكمي من يوم الأحد ${dayShort(c.w0 + 36e5 * 6)} حتى اليوم`]));
    blocks.push(split(c.month, ['منذ بداية الشهر', `تراكمي من الأول من الشهر (${dayShort(c.m0 + 36e5 * 6)}) حتى اليوم`]));
    // فرص التدريب العامة التي نشرتها الإدارة اليوم: بتفاصيلها في الرسالة نفسها ليطّلع عليها المدرب دون دخول حسابه
    if (kind !== 'stats') {
    const adsToday = Opps.approved().filter(o => (o.ts || 0) >= c.t0 && (o.ts || 0) <= c.now + 6e4), plainTxt = x => String(x || '').replace(/\*\*|\[\[|\]\]/g, '').replace(/\s*\n\s*/g, '\n').trim();
    if (adsToday.length) {
      blocks.push({ t: 'h', text: `📢 فرص تدريب عامة نشرتها الإدارة اليوم (${num(adsToday.length)})`, align: 'start' });
      adsToday.slice(0, DAILY_ADS_MAX).forEach(o => {
        const u = safeUrl(o.url), d = plainTxt(o.desc), wa = /^\d{10,15}$/.test(o.wa || '') ? `https://wa.me/${o.wa}` : '';
        blocks.push({ t: 'box', text: [`**${plainTxt(o.title)}**${o.kind === 'tender' ? ' [[منافسة حكومية]]' : ''}`,
          [o.org, o.deadline ? `آخر موعد: **${dayShort(o.deadline)}**` : ''].filter(Boolean).join(' · '),
          d ? d.slice(0, 450) + (d.length > 450 ? '…' : '') : '',
          [u ? `[فتح الإعلان الأصلي](${u})` : '', wa ? `[واتساب](${wa})` : '', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(o.email || '') ? `[${o.email}](mailto:${o.email})` : ''].filter(Boolean).join('  ·  ')].filter(Boolean).join('\n') });
      });
      if (adsToday.length > DAILY_ADS_MAX) blocks.push({ t: 'p', text: `و**${num(adsToday.length - DAILY_ADS_MAX)}** إعلانات أخرى منشورة اليوم تجدها في حسابك ضمن «طلبات وفرص التدريب».`, align: 'start' });
    }
    // طلبات الجهات («اطلب مدرباً») التي أعادت الإدارة توجيهها لكل المدربين اليوم؛ بيانات تواصل الجهة لا تظهر إلا إن اختارت الإدارة إظهارها عند التوجيه
    const reqToday = Store.list('broadcasts').filter(b => b && b.topic && (b.ts || 0) >= c.t0 && (b.ts || 0) <= c.now + 6e4).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    if (reqToday.length) {
      blocks.push({ t: 'h', text: `📥 طلبات تدريب من الجهات اليوم (${num(reqToday.length)})`, align: 'start' });
      reqToday.slice(0, DAILY_ADS_MAX).forEach(b => {
        const hasC = b.contact && (b.phone || b.email || b.person), wa = hasC && b.phone ? waLink(b.phone, `السلام عليكم ${b.person || ''}، معك مدرب من منصة مدرّبون سعوديّون بخصوص طلبكم: ${b.topic}`) : '';
        blocks.push({ t: 'box', text: [`**${plainTxt(b.org) || 'جهة تدريبية'}**`, `**الموضوع:** ${plainTxt(b.topic)}`,
          [b.spec ? `**التخصص:** ${specName(b.spec)}` : '', b.region ? `**المنطقة:** ${regionName(b.region)}` : '', b.size ? `**${plainTxt(b.size)}** متدرب` : '', b.lang ? `**اللغة:** ${trainLang(b.lang)}` : '', b.when ? `**الموعد:** ${plainTxt(b.when)}` : ''].filter(Boolean).join(' · '),
          b.msg ? plainTxt(b.msg).slice(0, 400) : '', b.note ? `ملاحظة الإدارة: ${plainTxt(b.note).slice(0, 200)}` : '',
          hasC ? `للتواصل: ${[plainTxt(b.person), b.phone ? plainTxt(b.phone) : '', b.email ? plainTxt(b.email) : ''].filter(Boolean).join(' · ')}${wa ? `  ·  [واتساب](${wa})` : ''}` : 'للترشح لهذا الطلب افتح حسابك أو تواصل مع إدارة المنصة.'].filter(Boolean).join('\n') });
      });
      if (reqToday.length > DAILY_ADS_MAX) blocks.push({ t: 'p', text: `و**${num(reqToday.length - DAILY_ADS_MAX)}** طلبات أخرى وصلت اليوم تجدها في حسابك ضمن «طلبات وفرص التدريب».`, align: 'start' });
    }
    }
    blocks.push({ t: 'h', text: '💼 وظائف التدريب المنشورة', align: 'start' });
    blocks.push({ t: 'stat', num: num(c.jobWeek), text: `${unit(c.jobWeek, 'وظيفة تدريب منشورة', 'وظائف تدريب منشورة')} هذا الأسبوع`, note: 'تراكمي من يوم الأحد حتى اليوم' });
    blocks.push({ t: 'stat', num: num(c.jobMonth), text: `${unit(c.jobMonth, 'وظيفة تدريب منشورة', 'وظائف تدريب منشورة')} منذ بداية الشهر`, note: 'تراكمي من الأول من الشهر حتى اليوم' });
    blocks.push({ t: 'h', text: '🔑 كيف تتابع الفرص والوظائف؟', align: 'start' });
    blocks.push({ t: 'box', text: `**1.** افتح رابط الدخول بالزر أدناه.\n**2.** أدخل **رمز الدخول** الخاص بك (بصيغة ST0000-XXXXXX).\n**3.** ستجد الفرص في تبويب **«طلبات وفرص التدريب»**، ووظائف التدريب في تبويب **«وظائف التدريب»** (يُفتح لأصحاب الاشتراك الكامل).` });
    blocks.push({ t: 'btn', text: 'تسجيل الدخول إلى حسابي', url: `${base}#/login`, align: 'center' });
    blocks.push({ t: 'p', text: '📲 **أُرسل إليك رمز الدخول مسبقاً عبر الواتساب.** وإن فقدته فتواصل معنا بالرد على هذه الرسالة أو عبر واتساب المنصة.', align: 'start' });
    if (wa && waLink(wa)) blocks.push({ t: 'btn', text: 'تواصل معنا عبر واتساب', url: waLink(wa, 'السلام عليكم، فقدت رمز الدخول إلى حسابي في منصة مدرّبون سعوديّون وأرغب بإعادة إرساله.'), align: 'center' });
    blocks.push({ t: 'hr' });
    blocks.push({ t: 'p', text: sub(outro), align: 'start' });
    return { subject: sub(subject), blocks, atts: [], counts: c, campaign: `daily-${kind === 'stats' ? 'stats-' : ''}${new Date(c.now + 3 * 36e5).toISOString().slice(0, 10)}` };
  }
  window.mailDaily = function (body) {
    const D = window.__dailyUI = window.__dailyUI || { doc: null }, S = { ...dailyGet(), ...Object.fromEntries(['subject', 'intro', 'outro', 'exclude'].filter(k => D[k] != null).map(k => [k, D[k]])) };
    body.innerHTML = `<div class="pbox">
      <h3><i class="fa-solid fa-sun"></i> الرسالة اليومية - قالب جاهز للجيميل</h3>
      <p class="small muted">اضغط «توليد» لتحصل على رسالة بأعداد محدّثة لحظة التوليد: <b>الفرص التدريبية</b> المنشورة اليوم، ومنذ بداية الأسبوع (تراكمي من يوم الأحد)، ومنذ بداية الشهر (من الأول)، ولكل رقم تفصيله: «إعلانات فرص تدريب عامة» (نشرتها الإدارة) و«طلبات تواصل مخصصة» (طلبات الجهات إلى الإدارة أو إلى مدربين محددين)، و<b>وظائف التدريب</b> المنشورة هذا الأسبوع ومنذ بداية الشهر، مع إرشادات الدخول وزر واتساب المنصة. ثم انسخها بتصميمها والصقها في Gmail، وانسخ إيميلات المدربين المنشورة صفحاتهم للصقها في خانة المستلمين (يفضّل «نسخة مخفية BCC»).</p>
      <div class="banner info"><i class="fa-solid fa-clock"></i><span>يمكن أن تُنشأ هذه الرسالة تلقائياً كل يوم الساعة <b>7 مساءً</b> بتوقيت الرياض كمسودة في Gmail حساب المنصة (بإيميلات المدربين في BCC) عبر ملف <code>Daily.gs</code> في Apps Script (انظر <code>integrations/google-apps-script/README.md</code>). الرسالة هنا هي نفسها بأعداد اللحظة.</span></div>
      <div class="bl-bar"><button class="btn primary" id="dl-gen"><i class="fa-solid fa-wand-magic-sparkles"></i> توليد الرسالة</button>
        <button class="btn" id="dl-em"><i class="fa-solid fa-at"></i> إيميلات الرسالة ١: المشتركون ومن في التجربة (<span class="num" id="dl-n">${dailyEmails().length}</span>)</button>
        <button class="btn" id="dl-emx"><i class="fa-solid fa-at"></i> إيميلات الرسالة ٢: من انتهت تجربتهم (<span class="num" id="dl-nx">${dailyEmails('expired').length}</span>)</button></div>
      <div class="banner info" style="margin-top:10px"><i class="fa-solid fa-envelopes-bulk"></i><span>تُجهَّز كل يوم <b>رسالتان</b> كمسودتين في Gmail: <b>١</b> الفرص نفسها (إعلانات الإدارة وطلبات الجهات الموجّهة) مع الإحصاءات، للمدربين المشتركين ومن لم تنتهِ تجربتهم · <b>٢</b> الإحصاءات فقط، لمن انتهت تجربتهم ولم يؤكدوا اشتراكهم. الإيميلات في BCC.</span></div>
      <div id="dl-opt" class="small muted" style="margin-top:10px"></div>
      <div id="dl-out" style="margin-top:12px"></div>
      <details style="margin-top:12px"><summary style="cursor:pointer"><b><i class="fa-solid fa-pen"></i> النصوص الثابتة (الموضوع والمقدمة والخاتمة)</b></summary>
        ${field('الموضوع (Subject)', `<input id="dl-sub" value="${esc(S.subject)}">`, 'استعمل {date} لتاريخ اليوم')}
        ${field('المقدمة', `<textarea id="dl-intro" rows="5">${esc(S.intro)}</textarea>`, 'استعمل **نص** للخط العريض')}
        ${field('الخاتمة', `<textarea id="dl-outro" rows="4">${esc(S.outro)}</textarea>`)}
        ${field('مدربون مستثنون من الرسالة اليومية (إيميلاتهم لا تُنسخ ولا تُضاف إلى BCC)', `<textarea id="dl-ex" rows="3" placeholder="اسم المدرب أو رقم عضويته أو إيميله، في كل سطر واحد">${esc(S.exclude)}</textarea>`, 'مثال: أحمد فته')}
        <button class="btn" id="dl-save"><i class="fa-solid fa-floppy-disk"></i> حفظ النصوص</button></details></div>`;
    const read = () => ({ subject: $('#dl-sub', body).value.trim(), intro: $('#dl-intro', body).value.trim(), outro: $('#dl-outro', body).value.trim(), exclude: $('#dl-ex', body).value.trim() });
    const drawOpt = () => {
      const oo = MailOpt.set(), exEl = $('#dl-ex', body), ex = String(exEl ? exEl.value : S.exclude || '').split('\n').filter(x => x.trim());
      const rows = [];
      Store.list('trainers').filter(t => t && t.status === 'active').forEach(t => {
        const e = String((Store.get(`private/${t.id}`) || {}).email || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return;
        if (dailyExcluded(t, e, ex)) rows.push({ n: t.name, e, why: 'مستثنى يدوياً' });
        else if (MailOpt.has(e, oo)) rows.push({ n: t.name, e, why: 'ألغى الاشتراك', h: MailOpt.hash(e) });
      });
      const seenH = new Set(rows.filter(r => r.h).map(r => r.h));
      Store.list('invitees').forEach(i => { const e = String(i.email || '').trim().toLowerCase(); if (e && MailOpt.has(e, oo) && !seenH.has(MailOpt.hash(e))) { seenH.add(MailOpt.hash(e)); rows.push({ n: i.name || '', e, why: 'ألغى الاشتراك', h: MailOpt.hash(e) }); } });
      const other = Object.keys(Store.get('mailOptOut') || {}).filter(h => !seenH.has(h)).length;
      if (!rows.length && !other) { $('#dl-opt', body).innerHTML = '<span class="muted">لا يوجد مستبعدون حالياً.</span>'; return; }
      $('#dl-opt', body).innerHTML = `<b><i class="fa-solid fa-ban"></i> المستبعدون من الرسالة اليومية (${rows.length}${other ? ` + ${other} بريد ألغى الاشتراك وغير مرتبط بمدرب` : ''}):</b>
        <div class="sp-wrap" style="margin-top:6px"><table class="sp-tbl"><thead><tr><th>الاسم</th><th>الإيميل</th><th>السبب</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.n || '—')}</td><td dir="ltr">${esc(r.e)}</td><td>${esc(r.why)}</td><td>${r.h ? `<a href="javascript:void 0" data-optx="${r.h}" title="إعادة التفعيل">إعادة التفعيل</a>` : ''}</td></tr>`).join('')}</tbody></table></div>
        ${rows.length ? '<button type="button" class="btn sm ghost" id="dl-excopy" style="margin-top:6px"><i class="fa-regular fa-copy"></i> نسخ إيميلات المستبعدين</button>' : ''}
        <p class="muted" style="margin:6px 0 0">المستثنون يدوياً يُعدَّلون من خانة «مدربون مستثنون» أعلاه. من ألغى الاشتراك يُحفظ بصيغة مشفّرة، فيُعرض إيميله هنا إن كان لمدرب أو مدعو معروف فقط.</p>`;
      $('#dl-excopy', body) && ($('#dl-excopy', body).onclick = () => copyText(rows.map(r => r.e).join(', '), `نُسخ ${rows.length} إيميلاً`));
      $$('[data-optx]', body).forEach(x => x.onclick = async () => { if (await confirmBox('إعادة تفعيل الرسائل لهذا البريد؟', { ok: 'إعادة التفعيل' })) { await Store.remove(`mailOptOut/${x.dataset.optx}`); drawOpt(); $('#dl-n', body).textContent = dailyEmails().length; } });
    };
    drawOpt();
    $('#dl-save', body).onclick = () => { const r = read(); Object.assign(D, r); Store.set('settings/daily', r); $('#dl-n', body).textContent = dailyEmails().length; drawOpt(); toast('تم الحفظ'); };
    const copyEmails = kind => { const l = dailyEmails(kind === 'stats' ? 'expired' : 'open'); if (!l.length) return toast('لا توجد إيميلات في هذه المجموعة', 'error'); copyText(l.join(', '), `نُسخ ${l.length} إيميلاً، الصقها في خانة المستلمين (BCC) في Gmail`); };
    $('#dl-em', body).onclick = () => copyEmails('opps'); $('#dl-emx', body).onclick = () => copyEmails('stats');
    const show = (doc, kind = 'opps') => {
      D.kind = kind;
      const vars = { name: '', first: 'الزميل', loginUrl: `${siteBase()}#/login`, siteUrl: siteBase(), profileUrl: siteBase() }, html = mailHtml(doc, vars, mailOpts()), htmlF = mailHtml(doc, vars, mailOptsFinal()), c = doc.counts;
      $('#dl-out', body).innerHTML = `<div class="chips" style="margin-bottom:10px"><button type="button" class="chip ${kind === 'opps' ? 'on' : ''}" data-dk="opps">الرسالة ١: الفرص + الإحصاءات (${dailyEmails().length} مستلم)</button><button type="button" class="chip ${kind === 'stats' ? 'on' : ''}" data-dk="stats">الرسالة ٢: الإحصاءات فقط (${dailyEmails('expired').length} مستلم)</button></div>
        <div class="small" style="margin-bottom:8px"><b>الموضوع:</b> ${esc(doc.subject)}<br><span class="muted">الأعداد وقت التوليد (${esc(dayLong(c.now))}): فرص اليوم <b class="num">${c.day.n}</b> (إعلانات ${c.day.ads} + طلبات ${c.day.ask}) · الأسبوع <b class="num">${c.week.n}</b> (${c.week.ads} + ${c.week.ask}) · الشهر <b class="num">${c.month.n}</b> (${c.month.ads} + ${c.month.ask}) · وظائف الأسبوع <b class="num">${c.jobWeek}</b> · الشهر <b class="num">${c.jobMonth}</b></span></div>
        <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="btn primary" id="dl-copy"><i class="fa-regular fa-copy"></i> نسخ الرسالة بتصميمها (للصقها في Gmail)</button>
          <button class="btn" id="dl-subj"><i class="fa-solid fa-heading"></i> نسخ الموضوع</button><button class="btn" id="dl-html"><i class="fa-solid fa-code"></i> نسخ كود HTML</button>
          <button class="btn" id="dl-em2"><i class="fa-solid fa-at"></i> نسخ إيميلات المدربين</button></div>
        <iframe id="dl-frame" style="width:100%;height:70vh;border:1px solid var(--line);border-radius:12px;background:#fff"></iframe>`;
      $('#dl-frame', body).srcdoc = html;
      $('#dl-copy', body).onclick = async () => toast((await copyRich(htmlF, mailPlain(doc, vars))) ? 'نُسخت الرسالة بتصميمها: افتح Gmail والصقها (Ctrl+V) في نص الرسالة' : 'تعذّر النسخ تلقائياً: حدّد المعاينة وانسخها يدوياً', 'ok');
      $('#dl-subj', body).onclick = () => copyText(doc.subject, 'نُسخ الموضوع');
      $('#dl-html', body).onclick = () => copyText(htmlF, 'نُسخ كود HTML');
      $('#dl-em2', body).onclick = () => copyEmails(kind);
      $$('[data-dk]', body).forEach(b => b.onclick = () => show(D.docs[b.dataset.dk], b.dataset.dk));
    };
    $('#dl-gen', body).onclick = () => { const r = read(); Object.assign(D, r); D.docs = { opps: buildDaily(r, 'opps'), stats: buildDaily(r, 'stats') }; show(D.docs[D.kind || 'opps'], D.kind || 'opps'); };
    if (D.docs) show(D.docs[D.kind || 'opps'], D.kind || 'opps');
  };
})();
