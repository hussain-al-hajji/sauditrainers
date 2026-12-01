/* لوحة الإدارة ← «النشرة الشهرية»: صفحة مستقلة تجمع كل ما يخص توليد النشرة ونشرها:
 * الموقع (صفحة #/monthly) · ملف PDF · رسالة الإيميل (للجيميل) · نص الواتساب · منشورات السوشيال.
 * بيانات الشهر (الأرقام والعناوين والأخبار) تُبنى مرة واحدة من MonthlyKit (js/admin-weekly.js) فتتطابق في كل القنوات. */

const MonthlyPage = { tab: 'site' };

function aMonthly(main) {
  const K = MonthlyKit, U = MonthlyUI, P = MonthlyPage;
  if (!U.ym) U.ym = K.prevMonth();
  const months = [...new Set([U.ym, ...K.monthOptions()])].sort().reverse();
  const d = K.reportData(U.ym), pub = Monthly.snaps().find(s => s.ym === U.ym);
  const visits = K.monthVisits(U.ym), warns = [];
  if (!visits) warns.push('لا توجد زيارات مسجّلة لهذا الشهر: شغّل <code>monthlySnapshot</code> في Apps Script (تعمل تلقائياً في اليوم 2 من الشهر التالي).');
  if (!d.titles.length) warns.push('لا عناوين لهذا الشهر: ارفع ملف العناوين من «الفرص ← رفع ملف عناوين» وإلا حُذف قسم الموضوعات من النشرة.');
  if (!d.news.length) warns.push('لا أخبار منشورة لمدربين ظاهرين في هذا الشهر.');
  const TABS = [['site', 'fa-globe', 'الموقع'], ['pdf', 'fa-file-pdf', 'ملف PDF'], ['email', 'fa-envelope', 'الإيميل'], ['wa', 'fa-brands fa-whatsapp', 'واتساب'], ['social', 'fa-share-nodes', 'السوشيال ميديا']];
  main.innerHTML = `
    <div class="dash-h"><h2>النشرة الشهرية</h2><span class="muted small">توليد ونشر النشرة: الموقع · PDF · الإيميل · واتساب · السوشيال</span></div>
    <div class="pbox">
      <div class="bl-bar"><label>الشهر<select id="mo-ym">${months.map(m => `<option value="${m}" ${m === U.ym ? 'selected' : ''}>${esc(K.ymLabel(m))}</option>`).join('')}</select></label>
        ${pub ? `<span class="pill ok"><i class="fa-solid fa-circle-check"></i> منشورة في الموقع</span>` : '<span class="pill gray">لم تُنشر في الموقع</span>'}</div>
      <div class="mo-stats" style="margin-top:12px">${d.stats.map(x => `<div class="mo-stat"><b class="num">${esc(x.num)}</b><span>${esc(x.label)}</span>${x.note ? `<small>${esc(x.note)}</small>` : ''}</div>`).join('')}</div>
      <p class="small muted" style="margin:10px 0 0"><b class="num">${d.titles.length}</b> موضوعاً مطلوباً · <b class="num">${d.news.length}</b> خبراً للمدربين. هذه الأرقام نفسها تُستعمل في كل القنوات أدناه.</p>
      ${warns.map(w => `<div class="banner warn" style="margin-top:8px"><i class="fa-solid fa-triangle-exclamation"></i><span>${w}</span></div>`).join('')}
    </div>
    <div class="mail-tabs" style="margin-top:12px">${TABS.map(([k, i, l]) => `<button data-mo="${k}" class="${P.tab === k ? 'on' : ''}"><i class="${i.includes(' ') ? i : 'fa-solid ' + i}"></i>${l}</button>`).join('')}</div>
    <div id="mo-body"></div>`;
  $('#mo-ym', main).onchange = e => { U.ym = e.target.value; U.doc = null; MonthlyTrUI.doc = null; aMonthly(main); };
  $$('[data-mo]', main).forEach(b => b.onclick = () => { P.tab = b.dataset.mo; aMonthly(main); });
  const body = $('#mo-body', main), again = () => aMonthly(main);
  ({ site: moSite, pdf: moPdf, email: moEmail, wa: moWa, social: moSocial })[P.tab](body, { d, pub, again });
}

/* ===== الموقع: نشر الشهر في صفحة #/monthly أو سحبه ===== */
function moSite(body, { d, pub, again }) {
  const U = MonthlyUI;
  body.innerHTML = `<div class="pbox"><h3><i class="fa-solid fa-globe"></i> صفحة «النشرة الشهرية» في الموقع</h3>
    <p class="small muted">تُعرض نفس محتويات التقرير في صفحة عامة (القائمة الرئيسية ← النشرة الشهرية) مع زر تحميل PDF. انشر الشهر المختار بعد مراجعته؛ ويمكنك تحديثه بنشره من جديد أو سحبه.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn gold" id="mo-pub"><i class="fa-solid fa-cloud-arrow-up"></i> ${pub ? 'تحديث' : 'نشر'} ${esc(d.mname)} في الموقع</button>
      <a class="btn" href="#/monthly?m=${esc(U.ym)}" target="_blank"><i class="fa-solid fa-arrow-up-right-from-square"></i> فتح الصفحة</a></div>
    <div style="margin-top:10px">${Monthly.snaps().map(s => `<span class="pill gold" style="margin:2px">${esc(s.mname)} <button type="button" class="btn sm icon" data-unpub="${esc(s.ym)}" title="سحب من الموقع"><i class="fa-solid fa-xmark"></i></button></span>`).join('') || '<small class="muted">لم تُنشر نشرة بعد.</small>'}</div></div>`;
  $('#mo-pub', body).onclick = async () => {
    if (!await confirmBox(`نشر نشرة <b>${esc(d.mname)}</b> في الموقع؟ (${d.titles.length} موضوعاً و${d.news.length} خبراً)`, { ok: 'نشر' })) return;
    Store.set(`content/monthly/${U.ym}`, Monthly.snapshot(d)); Security.log('نشر النشرة الشهرية', d.mname); toast('نُشرت النشرة في الموقع'); again();
  };
  $$('[data-unpub]', body).forEach(b => b.onclick = async () => {
    if (await confirmBox('سحب هذه النشرة من الموقع؟', { ok: 'سحب', danger: true })) { Store.remove(`content/monthly/${b.dataset.unpub}`); Security.log('سحب النشرة الشهرية', b.dataset.unpub); again(); }
  });
}

/* ===== PDF ===== */
function moPdf(body, { d }) {
  body.innerHTML = `<div class="pbox"><h3><i class="fa-solid fa-file-pdf"></i> التقرير الشهري (PDF)</h3>
    <p class="small muted">ملف PDF بتصميم نشرة المدربين عن الشهر المختار، ومحتواه نفس الصفحة والرسالة: زيارات الشهر والإجمالي، فرص التعاون والوظائف، الموضوعات المطلوبة بعدد فرصها، أخبار المدربين، ثم ثلاث بطاقات لأهم المزايا وصفحة ختامية بدعوة للتسجيل. يستطيع الزائر تحميل الملف نفسه من صفحة النشرة بعد نشرها.</p>
    <button class="btn primary" id="mo-gen"><i class="fa-solid fa-wand-magic-sparkles"></i> توليد ملف PDF لشهر ${esc(d.mname)}</button></div>`;
  $('#mo-gen', body).onclick = () => Bulletin.report(d);
}

/* ===== الإيميل (قالب جاهز للجيميل، أو فتحه للإرسال من المنصة) ===== */
function moEmail(body, ctx) {
  const K = MonthlyKit, Y = MonthlyUI, P = MonthlyPage, tr = P.aud !== 'pub';
  // نسختان: «للمدربين المسجلين» (بلا دعاية) و«للجمهور غير المسجلين» (بدعاية ومزايا وتسجيل)؛ لكل منهما نصوصها المحفوظة ومسودتها
  const U = tr ? MonthlyTrUI : Y, get = tr ? K.getMT : K.getM, key = tr ? 'settings/monthlyTr' : 'settings/monthly', build = tr ? K.buildMonthlyTrainers : K.buildMonthly;
  const S = { ...get(), ...Object.fromEntries(['subject', 'intro', 'outro'].filter(k => U[k] != null).map(k => [k, U[k]])) };
  const nTr = mailTrainers().filter(r => r.email && !r.optOut).length, nUn = mailApplicants().length + mailInvitees().filter(r => !r.optOut).length;
  body.innerHTML = `<div class="mail-tabs" style="margin-bottom:10px">
      <button data-aud="tr" class="${tr ? 'on' : ''}"><i class="fa-solid fa-id-card"></i>للمدربين المسجلين <span class="badge num">${nTr}</span></button>
      <button data-aud="pub" class="${tr ? '' : 'on'}"><i class="fa-solid fa-user-clock"></i>للجمهور (غير المسجلين) <span class="badge num">${nUn}</span></button></div>
    <div class="pbox">
    <h3><i class="fa-solid fa-calendar-check"></i> ${tr ? 'نشرة المدربين المسجلين' : 'نشرة الجمهور (غير المسجلين)'} - قالب جاهز للجيميل</h3>
    <p class="small muted">${tr
      ? 'موجّهة لمن سجّل فعلاً، بلا دعاية ولا تسجيل ولا مزايا ولا أسعار: أرقام الشهر، وأين يجد الفرص والوظائف في حسابه، وأكثر الموضوعات طلباً، وأخبار زملائه، مع دعوة لكتابة خبره. زر «إنشاء مسودة في Gmail» يحفظها مسودة في بريد المنصة وفي BCC إيميلات كل المدربين المسجلين (الشهر المجاني ومن انتهت تجربتهم)، لتفتحها من Gmail وترسلها.'
      : 'موجّهة لمن لم يسجّل: زيارات الشهر والإجمالي، فرص التعاون والوظائف، مجالات التدريب المطلوبة، أخبار المدربين، ثم مزايا المنصة وحساب المدرب ونموذج البطاقة، وزر «سجّل كمدرب سعودي» يتكرر خلالها.'}</p>
    <button class="btn primary" id="mm-gen"><i class="fa-solid fa-wand-magic-sparkles"></i> توليد الرسالة</button>
    <div id="mm-out" style="margin-top:12px"></div>
    <details style="margin-top:12px"><summary style="cursor:pointer"><b><i class="fa-solid fa-pen"></i> النصوص الثابتة (العنوان والمقدمة والخاتمة)</b></summary>
      ${field('عنوان الرسالة (Subject)', `<input id="mm-sub" value="${esc(S.subject)}">`, 'استعمل {month} لاسم الشهر')}
      ${field('المقدمة', `<textarea id="mm-intro" rows="5">${esc(S.intro)}</textarea>`, 'استعمل {month} لاسم الشهر و**نص** للخط العريض')}
      ${tr ? '' : '<div class="banner info"><i class="fa-solid fa-gem"></i><span>مزايا المنصة وحساب المدرب والعوائد (ومنها الموسومة «حصرية للمشتركين») تُسحب تلقائياً من «المحتوى العام ← المزايا والعوائد»، فلا تُكتب هنا.</span></div>'}
      ${field('الخاتمة', `<textarea id="mm-outro" rows="4">${esc(S.outro)}</textarea>`)}
      <button class="btn" id="mm-save"><i class="fa-solid fa-floppy-disk"></i> حفظ النصوص</button></details></div>`;
  $$('[data-aud]', body).forEach(b => b.onclick = () => { P.aud = b.dataset.aud; moEmail(body, ctx); });
  const read = () => ({ ym: Y.ym, subject: $('#mm-sub', body).value.trim(), intro: $('#mm-intro', body).value.trim(), outro: $('#mm-outro', body).value.trim() });
  const save = r => Store.set(key, { subject: r.subject, intro: r.intro, outro: r.outro });
  $('#mm-save', body).onclick = () => { save(read()); toast('تم الحفظ'); };
  const show = doc => {
    const vars = { name: '', first: 'الزميل', loginUrl: `${siteBase()}#/login`, siteUrl: siteBase(), profileUrl: siteBase() }, html = mailHtml(doc, vars, mailOpts()), htmlF = mailHtml(doc, vars, mailOptsFinal());
    $('#mm-out', body).innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><b>الموضوع:</b> <span>${esc(doc.subject)}</span></div>
      ${tr ? `<div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="btn gold" id="mm-draft"><i class="fa-brands fa-google"></i> إنشاء مسودة في Gmail (BCC لكل المدربين المسجلين)</button></div><div id="mm-draft-st" class="small" style="margin-bottom:8px"></div>` : ''}
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px"><button class="btn primary" id="mm-copy"><i class="fa-regular fa-copy"></i> نسخ الرسالة بتصميمها (للصقها في Gmail)</button>
        <button class="btn" id="mm-html"><i class="fa-solid fa-code"></i> نسخ كود HTML</button><button class="btn" id="mm-subj"><i class="fa-solid fa-heading"></i> نسخ الموضوع</button>
        <button class="btn" id="mm-send"><i class="fa-solid fa-paper-plane"></i> فتحها للإرسال من المنصة</button></div>
      <iframe id="mm-frame" style="width:100%;height:70vh;border:1px solid var(--line);border-radius:12px;background:#fff"></iframe>`;
    $('#mm-frame', body).srcdoc = html;
    $('#mm-copy', body).onclick = async () => toast((await K.copyRich(htmlF, mailPlain(doc, vars))) ? 'نُسخت الرسالة بتصميمها: افتح Gmail والصقها (Ctrl+V) في نص الرسالة' : 'تعذّر النسخ تلقائياً: حدّد المعاينة وانسخها يدوياً', 'ok');
    if (tr) $('#mm-draft', body).onclick = async ev => {
      const btn = ev.currentTarget, st = $('#mm-draft-st', body);
      if (!Automation.on) return toast('الربط مع Apps Script غير مفعّل (automationUrl في js/config.js)', 'error');
      if (!await confirmBox(`ستُنشأ <b>مسودة في Gmail بريد المنصة</b> بهذه الرسالة، وفي خانة <b>BCC</b> إيميلات كل المدربين المسجلين (بمن فيهم الشهر المجاني ومن انتهت تجربتهم، عدا المخفيين يدوياً ومن ألغوا الاشتراك). لن يُرسل شيء قبل أن تفتح المسودة وترسلها من Gmail.`, { ok: 'إنشاء المسودة' })) return;
      const label = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جارٍ الإنشاء في Gmail…'; st.innerHTML = '';
      try {
        const id = await Store.pushConfirmed('monthlyDrafts', { ts: Date.now(), ym: Y.ym, subject: doc.subject, html: htmlF, plain: mailPlain(doc, vars) });
        if (!id) throw new Error('تعذّر حفظ الرسالة في القاعدة');
        await Automation.notify('draft', id);
        let r = null;
        for (let i = 0; i < 40 && !(r && r.doneAt); i++) { await new Promise(res => setTimeout(res, 3000)); r = await Store.readOnce(`monthlyDrafts/${id}`); }
        if (r && r.ok) {
          const s = r.stats || {}; Security.log('إنشاء مسودة النشرة الشهرية في Gmail', `${Y.ym} · ${r.bcc} مستلماً`);
          st.innerHTML = `<div class="banner ok"><i class="fa-solid fa-circle-check"></i><span>أُنشئت ${r.drafts > 1 ? `<b class="num">${r.drafts}</b> مسودات` : 'المسودة'} في Gmail، وفي BCC <b class="num">${r.bcc}</b> مدرباً${s.trial ? ` (منهم <b class="num">${s.trial}</b> في التجربة المجانية، و<b class="num">${s.trialEnded || 0}</b> انتهت تجربتهم)` : ''}. لم يُشمل: ${s.hidden || 0} مخفي يدوياً، ${s.optOut || 0} ألغوا الاشتراك، ${s.noEmail || 0} بلا بريد. افتح <b>المسودات</b> في Gmail وراجعها ثم أرسلها${r.drafts > 1 ? ' (كل مسودة لجزء من المدربين، فأرسلها كلها)' : ''}.</span></div>`;
          toast('أُنشئت المسودة في Gmail');
        } else if (r && r.doneAt) throw new Error(r.error || 'فشل إنشاء المسودة');
        else st.innerHTML = '<div class="banner warn"><i class="fa-solid fa-hourglass-half"></i><span>لم يصل تأكيد الإنشاء بعد. افتح مسودات Gmail للتحقق قبل إعادة المحاولة حتى لا تتكرر المسودة.</span></div>';
      } catch (e) { st.innerHTML = `<div class="banner warn"><i class="fa-solid fa-triangle-exclamation"></i><span>${esc(e.message || e)}. تأكد أنك نسخت <code>Daily.gs</code> و<code>Code.gs</code> المحدّثين إلى Apps Script ونشرت نسخة جديدة من تطبيق الويب.</span></div>`; }
      btn.disabled = false; btn.innerHTML = label;
    };
    $('#mm-html', body).onclick = () => copyText(htmlF, 'نُسخ كود HTML');
    $('#mm-subj', body).onclick = () => copyText(doc.subject, 'نُسخ الموضوع');
    $('#mm-send', body).onclick = async () => {
      const cur = mailDoc(); if ((cur.blocks.length > 1 || cur.subject) && !await confirmBox('سيستبدل ذلك المسودة الحالية في «المراسلة ← كتابة الرسالة». متابعة؟', { ok: 'متابعة' })) return;
      MailUI.doc = doc; mailSaveDraft();
      const pool = mailRcptPools()[tr ? 'trainers' : 'unreg'];
      MailUI.mode = tr ? 'trainers' : 'unreg'; MailUI.q = ''; MailUI.sel = new Set(pool.filter(x => x.email && !x.optOut).map(x => x.k));
      MailUI.tab = 'compose'; Pages.admin.tab = 'mail'; App.render(); toast(`جُهّزت الرسالة وحُدّد المستلمون (${tr ? 'المدربون المسجلون' : 'غير المسجلين والمدعوّون'}): راجعها ثم أرسل`);
    };
  };
  $('#mm-gen', body).onclick = () => { const r = read(); Object.assign(U, r); save(r); U.doc = build(r); show(U.doc); };
  if (U.doc) show(U.doc);
}

/* ===== واتساب ===== */
function moWa(body) {
  const U = MonthlyUI, text = MonthlyKit.promoText(U.ym);
  body.innerHTML = `<div class="pbox"><h3><i class="fa-brands fa-whatsapp"></i> نص ترويج واتساب للنشرة</h3>
    <p class="small muted">أرقام النص من بيانات الشهر نفسها، ويحمل رابط صفحة النشرة ورابط التسجيل. عدّله إن شئت قبل النسخ.</p>
    <textarea id="mo-wa" rows="11" style="width:100%">${esc(text)}</textarea>
    <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap"><button class="btn primary" id="mo-wacp"><i class="fa-solid fa-copy"></i> نسخ النص</button>
      <a class="btn" id="mo-waopen" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> فتح واتساب بالنص</a></div></div>`;
  const ta = $('#mo-wa', body), link = () => { $('#mo-waopen', body).href = `https://wa.me/?text=${encodeURIComponent(ta.value)}`; };
  ta.oninput = link; link();
  $('#mo-wacp', body).onclick = () => copyText(ta.value, 'تم نسخ نص الترويج');
}

/* ===== السوشيال ميديا: نص جاهز لكل منصة (إكس بحدود 280، لينكدإن، إنستقرام) مع صورة النشرة ===== */
function moSocial(body) {
  const U = MonthlyUI, d = MonthlyKit.reportData(U.ym), v = d.stats[0].num, opp = d.stats[2].num, jobs = d.stats[3].num, link = `${siteBase()}monthly/`;
  const tags = String(Social.settings().hashtags || '').trim(), has = (n, one, many) => (n === 1 ? one : many);
  const top = d.titles.slice(0, 5).map(x => `• ${x.c}`).join('\n');
  const noVisits = v === '0';   // لا لقطة زيارات للشهر بعد: لا نكتب «0 زيارة» في منشور عام
  const nums = `${noVisits ? '' : `📊 ${v} زيارة للمنصة\n`}🤝 ${opp} فرصة تعاون من الجهات\n💼 ${jobs} وظيفة تدريب`;
  const news = d.news.length ? `\n🏆 وأخبار وإنجازات ${d.news.length} ${has(d.news.length, 'خبر', 'خبراً')} لمدربين سعوديين` : '';
  const x = () => { let t = `📰 نشرة «مدرّبون سعوديّون» عن ${d.mname}\n\n${nums}\n\nاقرأها وحمّلها PDF 👇\n${link}\n${tags}`.trim(); if (Social.xLength(t) > 280) t = t.replace(`\n${tags}`, ''); if (Social.xLength(t) > 280) t = `📰 نشرة «مدرّبون سعوديّون» عن ${d.mname}\n\n${noVisits ? '' : `📊 ${v} زيارة · `}🤝 ${opp} فرصة · 💼 ${jobs} وظيفة\n\n${link}`; return t; };
  const li = () => `📰 صدرت نشرة منصة «مدرّبون سعوديّون» عن ${d.mname}\n\n${nums}\n🗂️ ${d.titles.length} موضوعاً طلبته الجهات${news}\n${top ? `\n🎯 من أكثر الموضوعات طلباً:\n${top}\n` : ''}\nاطّلع على النشرة كاملة وحمّلها PDF:\n${link}\n\n🎁 جرّب المنصة مجاناً لمدة شهر، وسجّل كمدرب سعودي:\n${siteBase()}#/join\n\n${tags}`.trim();
  const ig = () => `📰 نشرة «مدرّبون سعوديّون» عن ${d.mname}\n\n${nums}\n🗂️ ${d.titles.length} موضوعاً طلبته الجهات${news}\n\nالنشرة كاملة بصيغة PDF: الرابط في البايو 🔗\n🎁 جرّب المنصة مجاناً لمدة شهر\n\n${tags}`.trim();
  const defs = [['x', x()], ['linkedin', li()], ['instagram', ig()]];
  body.innerHTML = `<div class="pbox"><h3><i class="fa-solid fa-share-nodes"></i> منشورات السوشيال ميديا</h3>
    <p class="small muted">نص لكل منصة من أرقام الشهر نفسها، والوسوم من «النشر الاجتماعي». عدّل النص إن شئت ثم انسخه أو افتح المنصة به. الصورة المرفقة هي صورة مشاركة النشرة.</p>
    <div class="row" style="gap:12px;align-items:flex-start;flex-wrap:wrap"><img src="assets/og-monthly.jpg" alt="صورة مشاركة النشرة الشهرية" style="width:260px;max-width:100%;border-radius:12px;border:1px solid var(--line)">
      <div><a class="btn" href="assets/og-monthly.jpg" download="نشرة-${esc(U.ym)}.jpg"><i class="fa-solid fa-download"></i> تنزيل الصورة</a></div></div></div>
    ${defs.map(([k, t]) => { const p = PLATFORMS.find(q => q.k === k); return `<div class="pbox" style="margin-top:12px"><h4 style="margin:0 0 6px"><i class="${p.icon}"></i> ${p.name}</h4>
      <textarea data-st="${k}" rows="${k === 'x' ? 7 : 12}" style="width:100%">${esc(t)}</textarea>
      <div class="row" style="margin-top:6px;gap:8px;flex-wrap:wrap;align-items:center"><span class="small muted"><b class="num" data-len="${k}"></b> / ${p.max}</span>
        <button class="btn sm primary" data-cp="${k}"><i class="fa-solid fa-copy"></i> نسخ</button>${k === 'x' ? `<a class="btn sm" data-open="x" target="_blank" rel="noopener"><i class="fa-brands fa-x-twitter"></i> فتح إكس بالنص</a>` : ''}${k === 'linkedin' ? `<a class="btn sm" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(link)}"><i class="fa-brands fa-linkedin-in"></i> فتح لينكدإن بالرابط</a>` : ''}</div></div>`; }).join('')}`;
  const upd = k => {
    const ta = $(`[data-st="${k}"]`, body), n = Social.len(k, ta.value), max = PLATFORMS.find(q => q.k === k).max, c = $(`[data-len="${k}"]`, body);
    c.textContent = n; c.style.color = n > max ? 'var(--bad,#c0392b)' : '';
    if (k === 'x') $('[data-open="x"]', body).href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(ta.value)}`;
  };
  defs.forEach(([k]) => { const ta = $(`[data-st="${k}"]`, body); ta.oninput = () => upd(k); upd(k); $(`[data-cp="${k}"]`, body).onclick = () => copyText(ta.value, 'تم نسخ النص'); });
}
