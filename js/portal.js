/* لوحة المدرب: بطاقتي، تعديل البيانات بمعاينة حيّة، الطلبات الواردة */

Pages.me = {
  tab: 'req',
  rq: 'leads',   // الزر المضغوط داخل «طلبات وفرص التدريب»: leads (موجهة لك، الافتراضي) | bc (إعلانات عامة)
  guard() { const s = Auth.current(); return s?.kind === 'trainer' ? null : '#/login'; },
  render() {
    const s = Auth.current();
    const t = Store.get(`trainers/${s.id}`);
    if (!t) return `<div class="wrap empty"><i class="fa-solid fa-circle-exclamation"></i><h3>تعذّر تحميل بياناتك</h3><button class="btn" onclick="Auth.logout()">خروج</button></div>`;
    const leads = Store.list('leads').filter(l => l.trainerId === t.id);
    const fresh = leads.filter(l => l.status === 'new').length;
    const bcNew = Broadcast.unread(t.id).length;
    if (this.tab === 'leads' || this.tab === 'bc') { this.rq = this.tab; this.tab = 'req'; }   // التبويبان القديمان صارا زرّين داخل «طلبات وفرص التدريب»
    const annNew = News.unread(t.id).length;
    try { Push.setBadge(fresh + bcNew + Broadcast.noticesNew(t.id) + annNew + Opps.unread(t.id).length + Reviews.unread(t.id)); } catch { /* ignore */ }
    const lk = Trial.locked(t);   // فترة التجربة: التبويبات الثلاثة تظهر باهتة مع قفل
    // الترتيب: طلبات وفرص التدريب ← وظائف التدريب ← بطاقتي ← تعديل البيانات ← أخباري ← نماذج الفيديو ← مراجعات وتوصيات ← إعلانات الإدارة ← صفحتي العامة ← دليل المدرب
    const tabs = [['req', 'fa-inbox', 'طلبات وفرص التدريب', fresh + bcNew + Opps.unreadAds(t.id).length],
      ['opps', 'fa-briefcase', 'وظائف التدريب', lk ? 0 : Opps.unreadJobs(t.id).length, lk], ['home', 'fa-id-card', 'بطاقتي'], ['edit', 'fa-pen-to-square', 'تعديل البيانات']];
    if (featureOn('news')) tabs.push(['news', 'fa-newspaper', 'أخباري', 0, lk]);
    tabs.push(['vid', 'fa-circle-play', 'نماذج الفيديو'], ['rv', 'fa-star', 'مراجعات وتوصيات', Reviews.unread(t.id)]);
    if (featureOn('announcements')) tabs.push(['ann', 'fa-bell-concierge', 'إعلانات الإدارة', annNew]);
    tabs.push(['pub', 'fa-arrow-up-right-from-square', 'صفحتي العامة'], ['guide', 'fa-compass', 'دليل المدرب']);
    if (this.tab === 'pub' || !tabs.some(x => x[0] === this.tab)) this.tab = 'req';
    return `<div class="wrap dash">
      <aside class="side">
        <div class="who">${Card.avatar(t, 'av')}<div class="grow"><b>${esc(t.name)}</b><small class="num">${esc(t.code)}</small></div><button type="button" class="bell" id="bell" title="الإشعارات" aria-label="الإشعارات"><i class="fa-solid fa-bell"></i>${fresh + bcNew + Broadcast.noticesNew(t.id) ? `<span class="bdg num">${fresh + bcNew + Broadcast.noticesNew(t.id)}</span>` : ''}</button></div>
        ${tabs.map(([k, i, l, b, lock]) => (k === 'pub' ? `<button data-go="#/t/${esc(encodeURIComponent(t.slug || t.id))}"><i class="fa-solid ${i}"></i>${l}</button>`
          : `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}${lock ? ' locked' : ''}"><i class="fa-solid ${i}"></i>${l}${lock ? '<i class="fa-solid fa-lock tl-l"></i>' : b ? `<span class="badge num">${b}</span>` : ''}</button>`)).join('')}
        <hr style="border:0;border-top:1px solid rgba(255,255,255,.08)">
        ${Push.available() ? `<button data-push><i class="fa-solid ${Push.state() === 'on' ? 'fa-bell' : 'fa-bell-slash'}"></i>${Push.state() === 'on' ? 'إشعارات الجوال: مفعّلة' : 'تفعيل إشعارات الجوال'}</button>` : ''}
        <button data-out><i class="fa-solid fa-right-from-bracket"></i>خروج</button>
      </aside>
      <main id="pt"></main>
    </div>`;
  },
  mount(root) {
    const s = Auth.current();
    $$('[data-tab]', root).forEach(b => b.onclick = () => { this.tab = b.dataset.tab; App.render(); });
    $$('[data-go]', root).forEach(b => b.onclick = () => { location.hash = b.dataset.go; });
    $('[data-out]', root) && ($('[data-out]', root).onclick = () => Auth.logout());
    $('[data-push]', root) && ($('[data-push]', root).onclick = async () => {
      if (Push.state() === 'on') { if (await confirmBox('إيقاف إشعارات الجوال على هذا الجهاز؟', { ok: 'إيقاف' })) { await Push.disable(); toast('أُوقفت الإشعارات على هذا الجهاز'); App.render(); } return; }
      if (await Push.enable()) App.render();
    });
    Push.sync(); setTimeout(() => Push.invite(() => App.render()), 1500);
    const t = Store.get(`trainers/${s.id}`);
    if (!t) return;
    const main = $('#pt', root);
    // تنبيه بالطلبات الجديدة مرة واحدة في الجلسة
    const fresh = Store.list('leads').filter(l => l.trainerId === t.id && l.status === 'new').length;
    try { if (fresh && sessionStorage.getItem('st-leads-seen') !== String(fresh)) { sessionStorage.setItem('st-leads-seen', String(fresh)); toast(`لديك ${fresh} ${fresh === 1 ? 'طلب تواصل جديد' : 'طلبات تواصل جديدة'} من جهات تدريبية`); } } catch { /* ignore */ }
    const go = k => { if (k === 'leads' || k === 'bc') { this.rq = k; this.tab = 'req'; } else this.tab = k; App.render(); };
    $('#bell', root) && ($('#bell', root).onclick = () => Broadcast.notifications(t, go));
    if (Trial.locked(t) && Trial.isTab(this.tab)) Trial.page(main, t, this.tab);
    else ({ guide: Guide.portal, home: portalHome, edit: portalEdit, req: portalReq, news: News.tab, rv: Reviews.tab, vid: Videos.tab, ann: News.annTab, opps: Opps.tab })[this.tab](main, t);
    if (this.tab === 'home') completeness(main, t, go);
    if (this.tab !== 'ann') News.annPopup(t, go);
    if (!(this.tab === 'req' && this.rq === 'bc')) Broadcast.popup(t, go);
  },
  // لا نعيد رسم نموذج التعديل أثناء الكتابة
  get static() { return this.tab === 'edit'; }
};

/* إحصاءات المدرب: أرقام المنصة العامة (يكتبها سكربت الأتمتة من Google Analytics) + مشاهدات صفحته */
function trainerStatsHTML(t) {
  const P = Store.get('stats/platform') || {};
  const vd = Store.get(`stats/vday/${t.id}`) || {};
  const days = Array.from({ length: 30 }, (_, i) => { const k = dayKeyRiyadh(29 - i); return +vd[k] || 0; });
  const v30 = days.reduce((a, b) => a + b, 0), max = Math.max(1, ...days);
  const n = x => Number(x || 0).toLocaleString('en-US');
  const since = P.since ? ` منذ ${fmtDate(new Date(`${P.since.slice(0, 4)}-${P.since.slice(4, 6)}-${P.since.slice(6, 8)}`).getTime())}` : '';
  const has = P.sessionsAll != null;
  return `<div class="pbox ts-box"><h3><i class="fa-solid fa-chart-column"></i>إحصاءات</h3>
    <div class="kpis">
      ${has ? `<div class="kpi dark"><i class="fa-solid fa-globe"></i><b class="num" data-count="${+P.sessionsAll || 0}">0</b><span>زيارة للمنصة${since}${P.since ? ' (أقدم بيانات متاحة)' : ''}</span></div>
      ${P.sessions30 != null ? `<div class="kpi"><i class="fa-solid fa-chart-line"></i><b class="num" data-count="${+P.sessions30 || 0}">0</b><span>زيارة للمنصة خلال آخر 30 يوماً</span></div>` : ''}` : ''}
      ${P.impressionsAll != null ? `<div class="kpi"><i class="fa-solid fa-magnifying-glass"></i><b class="num" data-count="${+P.impressionsAll || 0}">0</b><span>مرة ظهرت المنصة في نتائج بحث Google${P.impressionsSince ? ' منذ ' + fmtDate(new Date(P.impressionsSince).getTime()) : ''} (أقصى مدة يتيحها Google)</span></div>` : ''}
      <div class="kpi ${has ? '' : 'dark'}"><i class="fa-solid fa-id-card"></i><b class="num" data-count="${Data.views(t.id)}">0</b><span>زائر لصفحتك الشخصية (الإجمالي)</span></div>
      <div class="kpi"><i class="fa-solid fa-eye"></i><b class="num" data-count="${v30}">0</b><span>زائر لصفحتك خلال آخر 30 يوماً</span></div>
    </div>
    <div class="ts-spark" title="زوار صفحتك يومياً خلال آخر 30 يوماً">${days.map((v, i) => `<span style="height:${Math.max(4, v / max * 100)}%" title="${dayKeyRiyadh(29 - i).slice(6)}/${dayKeyRiyadh(29 - i).slice(4, 6)} - ${v}"></span>`).join('')}</div>
    <p class="muted small" style="margin:8px 0 0">${has ? 'أرقام المنصة من Google Analytics وتتحدث كل ساعتين. ' : ''}زوار صفحتك يُحسبون مرة لكل زائر في الجلسة، ولا تُحتسب زياراتك أنت.${v30 === 0 && Data.views(t.id) ? ' (التفصيل اليومي يبدأ من تاريخ هذا التحديث.)' : ''}</p></div>`;
}

/* شريط اكتمال الصفحة التعريفية: يذكّر المدرب بالأقسام الفارغة (الصورة الشخصية اختيارية فلا تُحسب) */
function completeness(main, t, go) {
  const has = v => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : typeof v === 'number' ? v > 0 : !!String(v || '').trim());
  const nv = Object.values(Store.get('news') || {}).some(n => n && n.trainerId === t.id), rv = has(Store.get(`reviewsPub/${t.id}`)), vd = has(t.videos);
  const items = [
    ['bio', 'نبذة تعريفية', 'edit', has(t.bio)], ['city', 'المدينة', 'edit', has(t.city)], ['topics', 'عناوين الدورات السابقة', 'edit', has(t.topics)],
    ['years', 'سنوات الخبرة', 'edit', has(Number(t.years))], ['hours', 'الساعات التدريبية', 'edit', has(Number(t.hours))], ['programs', 'عدد البرامج والدورات', 'edit', has(Number(t.programs))],
    ['certs', 'الشهادات والاعتمادات', 'edit', has(t.certs)], ['partners', 'جهات تم التعاون معها', 'edit', has(t.partners)],
    ['vid', 'روابط الفيديو', 'vid', vd], ['rv', 'التوصيات', 'rv', rv], ...(featureOn('news') && !Trial.locked(t) ? [['news', 'خبر منشور', 'news', nv]] : [])
  ];
  const miss = items.filter(x => !x[3]), pct = Math.round(100 * (items.length - miss.length) / items.length);
  if (!miss.length) return;
  const el = document.createElement('div'); el.className = 'pcomp';
  el.innerHTML = `<div class="row" style="align-items:center;gap:12px;flex-wrap:wrap"><b><i class="fa-solid fa-chart-line"></i> اكتمال صفحتك التعريفية <span class="num">${pct}%</span></b><span class="pc-bar"><i style="width:${pct}%"></i></span></div>
    <p class="small muted" style="margin:6px 0 8px">كلما اكتملت صفحتك زادت ثقة الجهات التدريبية بك وظهورك في البحث. أكمل:</p>
    <div class="pc-chips">${miss.map(x => `<button type="button" class="chip" data-pc="${x[2]}"><i class="fa-solid fa-plus"></i> ${x[1]}</button>`).join('')}</div>`;
  main.prepend(el);
  $$('[data-pc]', el).forEach(b => b.onclick = () => go(b.dataset.pc));
}

function portalHome(main, t) {
  const leads = Store.list('leads').filter(l => l.trainerId === t.id);
  const priv = Store.get(`private/${t.id}`) || {};
  const note = Store.get(`notes/${t.id}`);
  main.innerHTML = `
    <div class="dash-h"><h2>أهلاً ${esc(firstName(t.name))} 👋</h2><div class="row"><button class="btn gold ${Trial.locked(t) ? 'dim' : ''}" id="sh"><i class="fa-solid fa-${Trial.locked(t) ? 'lock' : 'share-nodes'}"></i> مشاركة بطاقتي</button></div></div>
    ${Trial.banner(t)}
    ${t.status !== 'active' ? `<div class="banner warn"><i class="fa-solid fa-eye-slash"></i>بطاقتك غير ظاهرة للزوار حالياً. تواصل مع إدارة المنصة للاستفسار.</div>` : ''}
    ${note?.text ? `<div class="banner ok"><i class="fa-solid fa-bullhorn"></i><div><b>رسالة من الإدارة</b><br>${nl2br(note.text)}</div></div>` : ''}
    <div class="kpis">
      <div class="kpi dark"><i class="fa-solid fa-inbox"></i><b class="num" data-count="${leads.length}">0</b><span>طلب من جهات تدريبية</span></div>
      ${Trial.plan(t) === 'full' ? `<div class="kpi"><i class="fa-solid fa-infinity"></i><b>مدى الحياة</b><span>اشتراكك${t.publishedAt ? ' منذ ' + fmtDate(t.publishedAt) : ''}</span></div>` : `<div class="kpi"><i class="fa-solid fa-gift"></i><b>${Trial.plan(t) === 'trial' ? `<span class="num">${Trial.daysLeft(t)}</span> ${Trial.unit(Trial.daysLeft(t))}` : 'انتهت'}</b><span>فترة التجربة المجانية</span></div>`}
    </div>
    ${trainerStatsHTML(t)}
    <div class="editor">
      <div>
        ${Trial.box(t)}
        ${`<div class="pbox"><h3><i class="fa-solid fa-images"></i>صور جاهزة للمشاركة</h3>
          <p class="muted small">صور عالية الدقة بتصميم بطاقتك، فيها رمز QR يفتح صفحتك مباشرة.</p>
          <div class="share-grid">
            <button class="sh im" data-img="post"><i class="fa-solid fa-image"></i>منشور 4:5</button>
            <button class="sh st" data-img="story"><i class="fa-solid fa-mobile-screen"></i>قصة 9:16</button>
            <button class="sh wd" data-img="wide"><i class="fa-solid fa-panorama"></i>عرضي 16:9</button>
            <button class="sh cp" id="cl"><i class="fa-solid fa-link"></i>نسخ رابط صفحتي</button>
          </div>
        </div>`}
        <div class="pbox"><h3><i class="fa-solid fa-palette"></i>لون بطاقتي</h3>
          ${cardTemplate().colors.on ? '<p class="muted small">تعتمد المنصة لوناً موحداً لكل البطاقات حالياً.</p>' : `<p class="muted small">اختر لون بطاقتك التعريفية من الألوان المتاحة، ويُحفظ اختيارك فوراً.</p>
          <div class="themes" id="thm">${CARD_THEMES.map(x => `<label title="${x.name}"><input type="radio" name="theme" value="${x.k}" ${(t.theme || 'brand') === x.k ? 'checked' : ''}><span style="background:linear-gradient(135deg,${x.a},${x.c})${x.light ? ';box-shadow:inset 0 0 0 1px #c9d8c0' : ''}"></span><em>${x.name}</em></label>`).join('')}</div>`}
        </div>
        <div class="pbox"><h3><i class="fa-solid fa-lightbulb"></i>نصائح لبطاقة أقوى</h3>
          <ul style="margin:0;padding-inline-start:18px;color:var(--ink2)">
            ${!Data.photo(t) && !t.noPhoto ? '<li>أضف صورة شخصية واضحة - البطاقات ذات الصور تحصل على مشاهدات أكثر.</li>' : ''}
            ${Data.topics(t).length < 3 ? '<li>أضف عناوين دوراتك السابقة في «عناوين دورات تم تقديمها سابقاً» لتظهر في نتائج البحث.</li>' : ''}
            ${!Number(t.hours) ? '<li>أضف عدد ساعاتك التدريبية لتظهر كمؤشر بارز في بطاقتك.</li>' : ''}
            <li>شارك بطاقتك في لينكدإن وإكس - كل مشاهدة تُحتسب في لوحتك.</li>
          </ul>
        </div>
        <div class="pbox"><h3><i class="fa-solid fa-lock"></i>بيانات التواصل (لا تظهر للعامة)</h3>
          <form id="pc" novalidate style="display:grid;gap:10px">
            ${field('الجوال', `<input type="tel" name="phone" dir="ltr" maxlength="15" placeholder="05xxxxxxxx" value="${esc(priv.phone || '')}">`)}
            ${field('البريد الإلكتروني', `<input type="email" name="email" dir="ltr" maxlength="120" value="${esc(priv.email || '')}">`)}
            <div class="row between"><small class="muted">تصلك عليهما طلبات الجهات التدريبية. تاريخ الانضمام: ${fmtDate(t.publishedAt)} ${Trial.plan(t) === 'full' ? '· الاشتراك مدى الحياة.' : ''}</small><button class="btn primary sm">حفظ بيانات التواصل</button></div>
          </form></div>
      </div>
      <div class="preview">${Card.full(t)}</div>
    </div>
    <p class="ack-note"><i class="fa-solid fa-circle-info"></i>${esc(Data.content().join.disclaimer || '')}</p>`;
  countUp(main); tilt(main);
  $('#pc', main).onsubmit = e => {
    e.preventDefault();
    const f = e.target, phone = f.phone.value.trim(), email = f.email.value.trim();
    if (phone && !validPhone(phone)) { toast('رقم الجوال غير صحيح (مثال: 0501234567)', 'error'); return; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { toast('البريد الإلكتروني غير صحيح', 'error'); return; }
    Store.update(`private/${t.id}`, { phone: phone ? phoneDigits(phone) : '', email });
    Security.track('edit', 'بيانات التواصل');
    toast('تم حفظ بيانات التواصل');
  };
  $$('#thm input', main).forEach(i => i.onchange = () => {
    Store.update(`trainers/${t.id}`, { theme: i.value, updatedAt: Date.now() });
    $('.preview', main).innerHTML = Card.full({ ...t, theme: i.value }); tilt(main); Security.track('edit', 'لون البطاقة'); toast('تم تغيير لون بطاقتك');
  });
  $('#sh', main).onclick = () => (Trial.locked(t) ? Trial.open(t, 'share') : Card.share(t));
  $('#cl', main) && ($('#cl', main).onclick = () => copyText(profileUrl(t), 'تم نسخ رابط صفحتك'));
  Trial.wire(main, t);
  $$('[data-img]', main).forEach(b => b.onclick = () => Card.save(t, b.dataset.img));
}

function portalEdit(main, t) {
  const steps = FormKit.steps('self');
  main.innerHTML = `
    <div class="dash-h"><h2>تعديل بطاقتي</h2><span class="muted small">التعديلات تظهر للزوار فور الحفظ</span></div>
    <div class="banner info"><i class="fa-solid fa-lock"></i>بيانات تواصلك (الجوال والبريد) لا تظهر في المنصة؛ تصلك طلبات الجهات عبر المنصة والبريد.</div>
    <div class="editor">
      <form id="ef" class="panel" style="display:grid;gap:18px" autocomplete="off" novalidate>
        ${steps.map(s => `<h3><i class="fa-solid ${esc(s.icon || 'fa-circle')}" style="color:var(--g600)"></i> ${esc(s.title)}</h3>${FormKit.stepHTML(s, t)}`).join('')}
        <div class="row end" style="position:sticky;bottom:12px"><button class="btn primary lg" style="box-shadow:var(--sh3)"><i class="fa-solid fa-floppy-disk"></i> حفظ التعديلات</button></div>
      </form>
      <div class="preview"><div class="lbl center small muted" style="margin-bottom:8px"><i class="fa-solid fa-eye"></i> معاينة حيّة</div><div id="pvw"></div></div>
    </div>`;
  const form = $('#ef', main);
  const preview = () => previewCard($('#pvw', main), { ...FormKit.read(form), code: t.code });
  form.dataset.tid = t.id;
  FormKit.wire(form, preview);
  preview();
  form.onsubmit = async e => {
    e.preventDefault();
    const d = FormKit.read(form);
    const err = FormKit.validate(steps.flatMap(s => s.fields), d, form);
    if (err) { toast(err, 'error'); return; }
    const upd = Data.pick(d, Data.PUBLIC_FIELDS);
    upd.updatedAt = Date.now();
    const pub = Data.splitExtra(d.extra).pub;
    upd.extra = Object.keys(pub).length ? { ...(t.extra || {}), ...pub } : (t.extra || null);
    // تغيير الاسم الإنجليزي يحدّث رابط صفحتك (والرابط القديم يبقى يعمل ويحوّل للجديد)
    const ns = await Data.refreshSlug(t, upd.nameEn); if (ns) upd.slug = ns;
    Store.update(`trainers/${t.id}`, upd);
    if (ns) toast(`تحدّث رابط صفحتك إلى: ${profileUrl({ ...t, slug: ns })}`);
    Security.track('edit', 'بيانات البطاقة');
    toast('تم حفظ بطاقتك');
  };
}

// «طلبات وفرص التدريب»: زرّان داخل صفحة واحدة، «موجهة لك» (الافتراضي) و«إعلانات عامة»
function portalReq(main, t) {
  const P = Pages.me, leads = Store.list('leads').filter(l => l.trainerId === t.id && l.status === 'new').length, ads = Broadcast.unread(t.id).length + Opps.unreadAds(t.id).length;
  if (P.rq !== 'bc') P.rq = 'leads';
  main.innerHTML = `<div class="dash-h"><h2>طلبات وفرص التدريب</h2><span class="muted small">طلبات الجهات الموجهة إليك، وإعلانات الفرص العامة</span></div>
    <div class="chips rq-chips" style="margin-bottom:14px"><button type="button" class="chip ${P.rq === 'leads' ? 'on' : ''}" data-rq="leads"><i class="fa-solid fa-inbox"></i> موجهة لك${leads ? `<span class="rq-bdg num" aria-label="${leads} جديد">${leads}</span>` : ''}</button><button type="button" class="chip ${P.rq === 'bc' ? 'on' : ''}" data-rq="bc"><i class="fa-solid fa-bullhorn"></i> إعلانات عامة${ads ? `<span class="rq-bdg num" aria-label="${ads} جديد">${ads}</span>` : ''}</button></div>
    <div class="rq-body" id="rq-body"></div>`;
  $$('[data-rq]', main).forEach(b => b.onclick = () => { P.rq = b.dataset.rq; App.render(); });
  (P.rq === 'bc' ? Broadcast.tab : portalLeads)($('#rq-body', main), t);
}

function portalLeads(main, t) {
  const leads = Store.list('leads').filter(l => l.trainerId === t.id).sort((a, b) => b.ts - a.ts);
  main.innerHTML = `<div class="dash-h"><h2>طلبات موجهة لك</h2><span class="muted small">طلبات الجهات التدريبية من صفحتك</span></div>
    ${leads.length ? leads.map(l => `<div class="lead">
      <span class="ic"><i class="fa-solid fa-building"></i></span>
      <div><b>${esc(l.org)}</b> <span class="pill ${l.status === 'new' ? 'gold' : 'gray'}">${l.status === 'new' ? 'جديد' : 'تم التواصل'}</span><br>
        <small class="muted">${esc(l.person)} · ${ago(l.ts)}</small>
        <p><b>الموضوع:</b> ${esc(l.topic)}${l.lang ? ` · <b>اللغة:</b> ${esc(trainLang(l.lang))}` : ''}${l.when ? ` · <b>الموعد:</b> ${esc(l.when)}` : ''}${l.mode ? ` · ${esc(leadModeName(l.mode))}` : ''}</p>
        ${l.msg ? `<p>${linkify(l.msg)}</p>` : ''}
      </div>
      <div class="acts" style="flex-direction:column">
        <a class="btn sm primary" target="_blank" rel="noopener" href="${esc(waLink(l.phone, `السلام عليكم ${l.person}، معك ${t.name} بخصوص طلبكم عبر منصة مدرّبون سعوديّون: ${l.topic}`))}"><i class="fa-brands fa-whatsapp"></i> تواصل</a>
        ${l.email ? `<a class="btn sm" href="mailto:${esc(l.email)}"><i class="fa-solid fa-envelope"></i> بريد</a>` : ''}
        ${l.status === 'new' ? `<button class="btn sm ghost" data-done="${esc(l.id)}"><i class="fa-solid fa-check"></i> تم</button>` : ''}
      </div>
    </div>`).join('') : `<div class="empty"><i class="fa-solid fa-inbox"></i><h3>لا توجد طلبات بعد</h3><p>شارك بطاقتك لتصل إلى جهات تدريبية أكثر.</p><button class="btn gold" id="sh2"><i class="fa-solid fa-share-nodes"></i> مشاركة بطاقتي</button></div>`}`;
  $$('[data-done]', main).forEach(b => b.onclick = () => Store.update(`leads/${b.dataset.done}`, { status: 'done' }));
  $('#sh2', main) && ($('#sh2', main).onclick = () => (Trial.locked(t) ? Trial.open(t, 'share') : Card.share(t)));
}
