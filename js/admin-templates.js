/* لوحة الإدارة ← قوالب: رسائل مراحل طلب التسجيل (بريد وواتساب) وبيانات السداد
 * القوالب في settings/templates وبيانات الحساب البنكي في settings/payment (للإدارة فقط ولا تُقرأ من الموقع العام). */

function aTemplates(main) {
  const chip = ([k, l]) => `<button type="button" class="tvar" data-v="${k}" title="${l}">{${k}}<small>${l}</small></button>`;
  const sample = () => Tpl.vars({ a: { id: 'ABCD1234', name: 'أ. سارة محمد' }, t: { name: 'أ. سارة محمد', code: 'ST0012', slug: 'sarah' }, secret: 'ST0012-7K4Q9P' });
  const trainerOpts = Store.list('trainers').filter(t => t.name).sort((x, y) => String(x.name).localeCompare(String(y.name), 'ar')).map(t => `<option value="${esc(t.id)}">${esc(t.name)} - ${esc(t.code || '')}${Data.isLive(t) ? '' : ' (مخفي)'}</option>`).join('');
  main.innerHTML = `
    <div class="dash-h"><h2>قوالب الرسائل</h2></div>
    <div id="ctpl"></div>
    <div id="stpl"></div>
    <p class="muted small">الرسائل المرسلة في مراحل طلب التسجيل. انقر على أي متغير ليُدرج في الحقل المحدد، وتُستبدل المتغيرات ببيانات المتقدم عند الإرسال.</p>
    <div class="pbox"><h3><i class="fa-solid fa-building-columns"></i>بيانات السداد</h3>
      <p class="muted small">تظهر في رسالة القبول المبدئي بدل المتغير {bank}. تُحفظ للإدارة فقط ولا تظهر في الموقع.</p>
      <label class="field"><span>الحساب البنكي (اسم البنك، اسم الحساب، الآيبان)</span><textarea id="bank" dir="rtl" style="min-height:100px" placeholder="البنك: ...&#10;اسم الحساب: ...&#10;الآيبان: SA...">${esc(Store.get('settings/payment/bank') || '')}</textarea></label>
      <label class="field"><span>الآيبان (يظهر في نافذة سداد المدرب بزر نسخ؛ إن تُرك فارغاً يُستخرج من النص أعلاه)</span><input type="text" id="iban" dir="ltr" maxlength="40" placeholder="SA0000000000000000000000" value="${esc((Store.get('paymentInfo') || {}).iban || '')}"></label>
      <p class="small muted">تظهر هذه البيانات أيضاً للمدرب المنتهية تجربته داخل نافذة السداد، ولا تظهر للزوار.</p>
      <p class="small muted">المبلغ ومدة الاشتراك وتعليمات السداد من «المحتوى العام ← التسجيل والرسوم» (الحالي: <b class="num">${esc(Data.content().join.fee)}</b> ريال، ${esc(Data.content().join.period)}).</p>
      <button class="btn primary sm" id="sb">حفظ بيانات السداد</button></div>
    ${Object.entries(TPL_META).map(([k, mt]) => { const t = Tpl.get(k); const custom = !!Store.get(`settings/templates/${k}`); return `
      <div class="pbox tpl-box" data-k="${k}"><h3><i class="fa-solid ${mt.icon}"></i>${mt.name} ${custom ? '<span class="pill gold">معدَّل</span>' : ''}</h3>
        <p class="muted small"><i class="fa-solid fa-circle-info"></i> ${mt.when}</p>
        <div class="tvars">${TPL_VARS.filter(v => mt.vars.includes(v[0])).map(chip).join('')}</div>
        <label class="field"><span><i class="fa-solid fa-envelope"></i> عنوان البريد</span><input type="text" data-f="subject" value="${esc(t.subject)}"></label>
        <label class="field"><span><i class="fa-solid fa-envelope"></i> نص البريد</span><textarea data-f="body" style="min-height:230px">${esc(t.body)}</textarea></label>
        ${mt.wa ? `<label class="field"><span><i class="fa-brands fa-whatsapp"></i> نص الواتساب <small>(*نص* للخط العريض)</small></span><textarea data-f="wa" style="min-height:200px">${esc(t.wa)}</textarea></label>` : ''}
        <div class="row"><button class="btn primary sm" data-save><i class="fa-solid fa-floppy-disk"></i> حفظ</button><button class="btn sm" data-prev><i class="fa-solid fa-eye"></i> معاينة بيانات تجريبية</button><button class="btn sm ghost" data-reset ${custom ? '' : 'disabled'}><i class="fa-solid fa-rotate-left"></i> القالب الافتراضي</button></div>
        <div class="tpl-send"><b><i class="fa-solid fa-paper-plane"></i> إرسال هذا القالب لمدرب</b>
          <select data-trainer><option value="">— اختر المدرب —</option>${trainerOpts}</select>
          <button class="btn primary sm" data-send><i class="fa-solid fa-paper-plane"></i> إرسال</button></div>
      </div>`; }).join('')}`;
  cardTemplateBox($('#ctpl', main));
  shareTemplatesBox($('#stpl', main));
  let focus = null;
  main.addEventListener('focusin', e => { if (e.target.matches('textarea, input[data-f]')) focus = e.target; });
  $$('.tvar', main).forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
  $$('.tvar', main).forEach(b => b.onclick = () => {
    const box = b.closest('.tpl-box'), el = (focus && box.contains(focus)) ? focus : $('[data-f=body]', box);
    const v = `{${b.dataset.v}}`, s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    el.value = el.value.slice(0, s) + v + el.value.slice(e); el.focus(); el.setSelectionRange(s + v.length, s + v.length);
  });
  $('#sb', main).onclick = () => { const bank = $('#bank', main).value.trim(), iban = $('#iban', main).value.replace(/\s+/g, '').toUpperCase(); if (iban && !/^SA\d{22}$/.test(iban)) return toast('الآيبان السعودي يبدأ بـ SA ويتبعه 22 رقماً', 'error'); Store.set('settings/payment/bank', bank || null); Store.set('paymentInfo', bank || iban ? { bank, iban, ts: Date.now() } : null); Security.log('تعديل بيانات السداد'); toast('تم حفظ بيانات السداد'); };
  $$('.tpl-box', main).forEach(box => {
    const k = box.dataset.k;
    $('[data-save]', box).onclick = () => {
      const o = {}; $$('[data-f]', box).forEach(el => { o[el.dataset.f] = el.value.trim(); });
      if (!o.subject || !o.body) { toast('العنوان والنص مطلوبان', 'error'); return; }
      Store.set(`settings/templates/${k}`, o); Security.log('تعديل قالب', TPL_META[k].name); toast('تم حفظ القالب'); aTemplates(main);
    };
    $('[data-reset]', box).onclick = async () => { if (!await confirmBox('استعادة القالب الافتراضي؟', { ok: 'استعادة' })) return; Store.remove(`settings/templates/${k}`); aTemplates(main); };
    $('[data-send]', box).onclick = () => {
      const tid = $('[data-trainer]', box).value; if (!tid) return toast('اختر المدرب أولاً', 'error');
      sendToTrainer(k, tid, f => $(`[data-f=${f}]`, box)?.value || '');
    };
    $('[data-prev]', box).onclick = () => {
      const v = sample(), r = t => Tpl.render(t, v);
      const val = f => $(`[data-f=${f}]`, box)?.value || '';
      modal(`<h3><i class="fa-solid fa-eye"></i> معاينة: ${TPL_META[k].name}</h3>
        <div class="pv-mail"><small class="muted">عنوان البريد</small><b>${esc(r(val('subject')))}</b><pre>${esc(r(val('body')))}</pre></div>
        ${TPL_META[k].wa ? `<div class="pv-wa"><small class="muted"><i class="fa-brands fa-whatsapp"></i> واتساب</small><pre>${esc(r(val('wa')))}</pre></div>` : ''}`, { wide: true });
    };
  });
}

/* قالب البطاقة التعريفية: المحتوى والخصائص والألوان والخطوط، مع معاينة حيّة. يُحفظ في content/cardTemplate ويسري على كل البطاقات وصور المشاركة */
function cardTemplateBox(host) {
  let draft = cardTemplate(), theme = 'brand', fmt = 'post';
  const sample = () => ({ name: 'أ. سارة محمد', title: 'مدربة معتمدة في القيادة والتحول الرقمي', gender: 'f', noPhoto: true, theme, regions: ['riyadh', 'makkah', 'eastern'], region: 'riyadh', years: 8, hours: 1200, programs: 60, specs: ['leadership', 'digital', 'soft', 'speaking'] });
  const get = path => path.split('.').reduce((o, k) => o[k], draft);
  const set = (path, v) => { const k = path.split('.'); const last = k.pop(); k.reduce((o, x) => o[x], draft)[last] = v; };
  const chk = (p, l) => `<label class="chk"><input type="checkbox" data-p="${p}" ${get(p) ? 'checked' : ''}><span>${l}</span></label>`;
  const txt = (p, l) => `<label class="field"><span>${l}</span><input type="text" data-p="${p}" maxlength="90" value="${esc(get(p))}"></label>`;
  const rng = (p, l, a, b) => `<label class="field"><span>${l}: <b class="num" data-v="${p}">${get(p)}</b></span><input type="range" data-p="${p}" min="${a}" max="${b}" value="${get(p)}"></label>`;
  const col = (p, l) => `<label class="field cpick"><span>${l}</span><input type="color" data-p="${p}" value="${get(p)}"></label>`;
  const fnt = (p, l) => `<label class="field"><span>${l}</span><select data-p="${p}">${CARD_FONTS.map(f => opt(f, f, get(p))).join('')}</select></label>`;
  const draw = () => {
    host.innerHTML = `<div class="pbox"><h3><i class="fa-solid fa-id-card"></i>قالب البطاقة التعريفية ${Store.get('content/cardTemplate') ? '<span class="pill gold">معدَّل</span>' : ''}</h3>
      <p class="muted small">يسري على بطاقات كل المدربين في الموقع وصور المشاركة (المنشور والقصة). تُعاين التعديلات فوراً قبل الحفظ.</p>
      <div class="editor"><div style="display:grid;gap:14px">
        <div class="field"><span>العناصر الظاهرة</span><div class="checks">${chk('show.logo', 'الشعار')}${chk('show.title', 'السطر التعريفي')}${chk('show.region', 'المنطقة')}${chk('show.stats', 'الإحصاءات')}${chk('show.specs', 'التخصصات')}${chk('show.badge', 'شارة التوثيق (النجمة)')}${chk('show.pattern', 'نقش القرطاسية')}${chk('show.footer', 'التذييل')}</div></div>
        <div class="grid2">${rng('maxSpecs', 'عدد التخصصات في البطاقة', 1, 6)}${rng('maxRegions', 'عدد المناطق المعروضة', 1, 3)}${rng('nameScale', 'حجم الاسم %', 70, 130)}${rng('patternOpacity', 'وضوح النقش %', 0, 100)}${rng('radius', 'استدارة الحواف', 0, 48)}</div>
        <div class="grid2">${txt('text.years', 'نص: سنوات الخبرة')}${txt('text.hours', 'نص: الساعات التدريبية')}${txt('text.programs', 'نص: البرامج والدورات')}${txt('text.preview', 'كلمة المعاينة')}${txt('text.footLead', 'عبارة التذييل')}${txt('text.brand', 'اسم المنصة في التذييل')}${txt('text.site', 'الرابط في التذييل')}</div>
        <div class="grid2">${fnt('fonts.name', 'خط الاسم')}${fnt('fonts.body', 'خط النصوص')}${fnt('fonts.brand', 'خط اسم المنصة والرابط')}</div>
        <div class="field"><span>الألوان</span><div class="checks">${chk('colors.on', 'استخدام ألوان القالب بدل ثيم كل مدرب')}</div>
          <div class="grid2" ${draft.colors.on ? '' : 'style="opacity:.45"'}>${col('colors.a', 'الخلفية (داكن)')}${col('colors.b', 'الخلفية (متوسط)')}${col('colors.c', 'التوهج')}${col('colors.accent', 'لون التمييز')}${col('colors.fg', 'لون النص')}</div></div>
        <div class="row"><button class="btn primary" id="ct-save"><i class="fa-solid fa-floppy-disk"></i> حفظ القالب</button><button class="btn sm" id="ct-img"><i class="fa-solid fa-image"></i> معاينة صورة المنشور</button><button class="btn sm" id="ct-wide"><i class="fa-solid fa-panorama"></i> معاينة الصورة العرضية</button><button class="btn sm ghost" id="ct-reset" ${Store.get('content/cardTemplate') ? '' : 'disabled'}><i class="fa-solid fa-rotate-left"></i> القالب الافتراضي</button></div>
      </div><div class="preview"><div id="ct-pv"></div>
        <div class="checks" style="justify-content:center;margin-top:10px">${CARD_THEMES.map(t => `<label title="${t.name}"><input type="radio" name="ctheme" value="${t.k}" ${t.k === theme ? 'checked' : ''}><span class="cdot" style="background:linear-gradient(135deg,${t.a},${t.c})"></span></label>`).join('')}</div></div></div></div>`;
    preview();
  };
  const preview = () => { const pv = $('#ct-pv', host); pv.innerHTML = Card.full(sample(), { preview: true, tpl: cardTemplate(draft) }); tilt(pv); };
  host.addEventListener('input', e => {
    const p = e.target.dataset.p; if (!p) return;
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? Number(e.target.value) : e.target.value;
    set(p, v); const lab = $(`[data-v="${p}"]`, host); if (lab) lab.textContent = v;
    draft = cardTemplate(draft);
    if (p === 'colors.on') draw(); else preview();
  });
  host.addEventListener('change', e => { if (e.target.name === 'ctheme') { theme = e.target.value; preview(); } });
  host.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'ct-save') { await Store.set('content/cardTemplate', cardTemplate(draft)); Security.log('تعديل قالب البطاقة', ''); toast('حُفظ قالب البطاقة'); draw(); }
    if (b.id === 'ct-reset') { if (!await confirmBox('العودة إلى القالب الافتراضي؟', { ok: 'استعادة' })) return; await Store.set('content/cardTemplate', null); draft = cardTemplate(null); toast('استُعيد القالب الافتراضي'); draw(); }
    if (b.id === 'ct-img' || b.id === 'ct-wide') { const cv = await Card.render(sample(), b.id === 'ct-wide' ? 'wide' : fmt, cardTemplate(draft)); cv.style.width = '100%'; cv.style.borderRadius = '14px'; const m = modal('<h3><i class="fa-solid fa-image"></i> صورة المنشور</h3><div id="ctv"></div>'); m.$('#ctv').appendChild(cv); }
  });
  draw();
}

/* قوالب نصوص مشاركة صفحة المدرب (أيقونات المشاركة في الصفحة العامة): لكل منصة نص بلسان المدرب. تُحفظ في content/shareTpl */
function shareTemplatesBox(host) {
  const PL = [['linkedin', 'لينكدإن', 'fa-brands fa-linkedin-in'], ['instagram', 'إنستقرام', 'fa-brands fa-instagram'], ['x', 'إكس (280 حرفاً)', 'fa-brands fa-x-twitter'], ['whatsapp', 'واتساب', 'fa-brands fa-whatsapp']];
  const sample = () => ({ name: 'أ. سارة محمد', title: 'مدربة معتمدة في القيادة والتحول الرقمي', gender: 'f', regions: ['riyadh', 'makkah'], region: 'riyadh', years: 8, hours: 1200, programs: 150, slug: 'sarah', id: 'st0001', specs: ['leadership', 'digital'], cardSpecs: ['leadership', 'digital'] });
  const saved = () => Store.get('content/shareTpl') || {};
  const draw = () => {
    host.innerHTML = `<div class="pbox"><h3><i class="fa-solid fa-share-nodes"></i>نصوص مشاركة المدرب ${Object.keys(saved()).length ? '<span class="pill gold">معدَّل</span>' : ''}</h3>
      <p class="muted small">النص الذي يُنشأ عند ضغط الزائر أيقونة المشاركة تحت بطاقة المدرب، بلسان المدرب نفسه. تُستبدل المتغيرات ببياناته، ويُحذف تلقائياً الجزء الذي متغيره فارغ (مثل «خبرة {years} سنة» إن لم يذكر سنوات). في إكس تُحذف الوسوم ثم يُقصّ السطر التعريفي إن زاد النص عن 280.</p>
      ${PL.map(([k, name, ic]) => `<div class="stpl-box" data-k="${k}" style="margin-top:14px">
        <h4><i class="${ic}"></i> ${name} ${saved()[k] ? '<span class="pill gold">معدَّل</span>' : ''}</h4>
        <div class="tvars">${SHARE_VARS_UI().map(([v, l]) => `<button type="button" class="tvar tvar2" data-v="${v}" title="${l}">{${v}}<small>${l}</small></button>`).join('')}</div>
        <textarea data-t style="min-height:${k === 'linkedin' ? 220 : 150}px;width:100%">${esc(saved()[k] || Card.SHARE_DEFAULTS[k])}</textarea>
        <div class="row"><button class="btn primary sm" data-save><i class="fa-solid fa-floppy-disk"></i> حفظ</button><button class="btn sm" data-prev><i class="fa-solid fa-eye"></i> معاينة</button><button class="btn ghost sm" data-reset>استعادة الافتراضي</button></div>
      </div>`).join('')}</div>`;
    $$('.stpl-box', host).forEach(box => {
      const k = box.dataset.k, ta = $('[data-t]', box);
      $$('.tvar2', box).forEach(b => { b.addEventListener('mousedown', e => e.preventDefault()); b.onclick = () => {
        const v = `{${b.dataset.v}}`, s0 = ta.selectionStart ?? ta.value.length, e0 = ta.selectionEnd ?? s0;
        ta.value = ta.value.slice(0, s0) + v + ta.value.slice(e0); ta.focus(); ta.setSelectionRange(s0 + v.length, s0 + v.length);
      }; });
      $('[data-save]', box).onclick = () => {
        const v = ta.value.trim(); if (!v) { toast('النص مطلوب', 'error'); return; }
        if (!/\{link\}/.test(v)) { toast('أضف المتغير {link} ليظهر رابط الصفحة ومعاينتها', 'error'); return; }
        Store.set(`content/shareTpl/${k}`, v === Card.SHARE_DEFAULTS[k] ? null : v); Security.log('تعديل نص مشاركة', k); toast('تم حفظ النص'); draw();
      };
      $('[data-reset]', box).onclick = async () => { if (!await confirmBox('استعادة النص الافتراضي؟', { ok: 'استعادة' })) return; Store.remove(`content/shareTpl/${k}`); draw(); };
      $('[data-prev]', box).onclick = () => {
        const txt = Card.memberPost(sample(), k, ta.value);
        modal(`<h3><i class="fa-solid fa-eye"></i> معاينة: ${esc(PL.find(p => p[0] === k)[1])}</h3><pre class="mp-text" style="white-space:pre-wrap">${esc(txt)}</pre>${k === 'x' ? `<p class="muted small">طول التغريدة: <b class="num">${Card.xLen(txt)}</b> / 280</p>` : ''}`, { wide: true });
      };
    });
  };
  draw();
}
const SHARE_VARS_UI = () => Card.SHARE_VARS;

/* إرسال قالب لمدرب بعينه: تُملأ متغيرات الرسالة من بياناته (الاسم، رقم العضوية، الرمز السري، الروابط…) وتُعرض في نافذة قابلة للتعديل قبل الإرسال بالبريد أو الواتساب.
 * يُؤخذ النص من الحقول المعروضة (حتى لو لم تُحفظ بعد). */
function sendToTrainer(k, tid, val) {
  const t = Store.get(`trainers/${tid}`); if (!t) return toast('المدرب غير موجود', 'error');
  const meta = TPL_META[k], priv = Store.get(`private/${tid}`) || {}, secret = Store.get(`secrets/codes/${tid}`) || '';
  const app = Store.list('applications').find(a => a.trainerId === tid) || null, a = app || { id: t.appId || '', name: t.name };
  const v = Tpl.vars({ a, t, secret }), to = priv.email || app?.email || '', phone = priv.phone || app?.phone || '';
  const wa = meta.wa ? Tpl.waText(val('wa'), v) : '';
  const needsSecret = meta.vars.includes('secret') && !secret;
  const m = modal(`<h3><i class="fa-solid fa-paper-plane"></i> إرسال «${esc(meta.name)}» إلى ${esc(t.name)}</h3>
    <p class="muted small">الرسالة مخصّصة للمدرب (${esc(t.code || '')}). يمكنك تعديلها قبل الإرسال.</p>
    ${needsSecret ? '<p class="small" style="color:var(--bad)"><i class="fa-solid fa-triangle-exclamation"></i> لا يتوفر رمز دخول محفوظ لهذا المدرب؛ جدّد الرمز من تبويب المدربين ثم أعد المحاولة، وإلا ستظهر الرسالة بلا رمز.</p>' : ''}
    <div class="pv-mail"><small class="muted"><i class="fa-solid fa-envelope"></i> البريد ${to ? `إلى <b dir="ltr">${esc(to)}</b>` : '<b style="color:var(--bad)">— لا يوجد بريد مسجّل</b>'}</small>
      <input id="ts-sub" type="text" value="${esc(Tpl.render(val('subject'), v))}"><textarea id="ts-body" style="min-height:240px">${esc(Tpl.render(val('body'), v))}</textarea></div>
    ${meta.wa ? `<div class="pv-wa"><small class="muted"><i class="fa-brands fa-whatsapp"></i> واتساب ${phone ? `إلى <b dir="ltr">${esc(phone)}</b>` : '<b style="color:var(--bad)">— لا يوجد جوال مسجّل</b>'}</small><textarea id="ts-wa" style="min-height:200px">${esc(wa)}</textarea></div>` : ''}
    <div class="row end" style="gap:8px;flex-wrap:wrap"><button class="btn ghost" data-close>إغلاق</button>
      <button class="btn" id="ts-copy"><i class="fa-solid fa-copy"></i> نسخ</button>
      <button class="btn primary" id="ts-mail"><i class="fa-solid fa-envelope"></i> إرسال بريد</button>
      ${meta.wa ? '<button class="btn primary" id="ts-wa-send"><i class="fa-brands fa-whatsapp"></i> إرسال واتساب</button>' : ''}</div>`, { wide: true });
  const log = ch => (app && (k === 'initial' || k === 'final') ? { id: app.id, key: `notice${k === 'initial' ? 'Initial' : 'Final'}${ch}` } : null);
  $('#ts-mail', m.el).onclick = async () => { if (await sendMailNotice(to, { subject: $('#ts-sub', m.el).value, body: $('#ts-body', m.el).value }, log('Mail'))) Security.log('إرسال قالب لمدرب', `${meta.name} ← ${t.name}`); };
  if (meta.wa) $('#ts-wa-send', m.el).onclick = () => { if (sendWaNotice(phone, $('#ts-wa', m.el).value, log('Wa'))) Security.log('إرسال قالب لمدرب (واتساب)', `${meta.name} ← ${t.name}`); };
  $('#ts-copy', m.el).onclick = () => copyText((meta.wa ? $('#ts-wa', m.el).value : $('#ts-body', m.el).value), 'تم النسخ');
}
