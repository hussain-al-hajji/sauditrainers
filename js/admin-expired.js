/* تبويب المراسلة «انتهاء التجربة»: رسالة فردية باسم كل مدرب انتهت فترته المجانية، تُحفظ مسودةً في Gmail بريد المنصة (لا يُرسل شيء تلقائياً).
 * مضمونها هو مضمون نافذة «انتهت فترة التجربة المجانية» التي تظهر له عند دخوله (العنوان والمبلغ والمزايا وبيانات السداد)، بنبرة تطمئنه أن حسابه وبياناته محفوظة.
 * يبني المتصفح الرسائل بمحرّك القوالب نفسه (mailHtml) ويحفظها في expiredDrafts/<id>، ثم يُنشئ Apps Script (Daily.gs ← createExpiredDrafts) مسودة لكل مدرب. */
const MailExpired = { sel: null, again: false };

function expiredList() {
  return Store.list('trainers').filter(t => t && Trial.plan(t) === 'expired').map(t => {
    const email = String(Store.get(`private/${t.id}`)?.email || '').trim(), done = Store.get(`settings/expiredDrafts/${t.id}`);
    return { id: t.id, t, name: t.name || '', code: t.code || '', email, valid: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), optOut: !!email && MailOpt.has(email), done: done ? Number(done.ts || done) || 1 : 0, end: t.trialEnd || 0 };
  }).sort((a, b) => (b.end || 0) - (a.end || 0));
}

// الرسالة الفردية لمدرب: العنوان نفسه الظاهر في النافذة المنبثقة، والمزايا نفسها
// إحصاءات الشهر حتى لحظة توليد الرسالة: فرص التدريب (إعلانات الإدارة وطلبات الجهات) ووظائف التدريب المنشورة منذ بداية الشهر
function expiredMonth() {
  const ym = new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 7), a = MonthStats.compute()[ym] || {}, s = Store.get(`stats/month/${ym}`) || {};
  return { opps: Math.max((a.requests || 0) + (a.ads || 0), (s.requests || 0) + (s.ads || 0)), jobs: Math.max(a.jobs || 0, s.jobs || 0) };
}
function expiredDoc(t) {
  const p = Trial.payInfo(), base = siteBase(), first = firstName(t.name) || 'الزميل';
  const vars = { name: t.name || '', first, loginUrl: `${base}#/login`, siteUrl: base, profileUrl: `${base}#/t/${encodeURIComponent(t.slug || t.id)}`, code: t.code || '' };
  const ms = expiredMonth(), num = n => Number(n || 0).toLocaleString('en-US'), upTo = `منذ بداية الشهر حتى ${fmtDate(Date.now())}`;
  const feats = p.feats.map(i => `**${String(i.t).replace(/\*\*/g, '')}**\n${Pitch.brief(i)}`).join('\n\n');
  const blocks = [
    { t: 'h', text: 'حسابك في «مدرّبون سعوديّون» لا يزال محفوظاً، ويمكنك الرجوع له في أي وقت.', align: 'start' },
    { t: 'p', text: `أهلاً أ. ${first}،\nشكراً لأنك جرّبت منصة مدرّبون سعوديّون، وأسعدنا وجودك بيننا خلال هذه الفترة. ومع انتهاء فترة التجربة المجانية، نكتب لك لنطمئنك: **حسابك ما زال لك، وبطاقتك وصفحتك وكل معلوماتك المحفوظة كما هي، ولم يُحذف منها شيء.**`, align: 'start' },
    { t: 'p', text: 'ومتى رغبت في استئناف الاستفادة من خدمات المنصة، وتعزيز حضورك الرقمي أمام الجهات التدريبية، فبابك مفتوح، ويمكنك ذلك بسداد قيمة الاشتراك:', align: 'start' },
    { t: 'p', text: `[[${Pitch.offer}]]`, align: 'center' },
    { t: 'stat', num: String(p.fee), text: `ريال سعودي · ${Pitch.once}`, note: 'تدفعه مرة واحدة ولا رسوم إضافية بعد ذلك.' },
    { t: 'h', text: 'أبرز مزايا الاشتراك', align: 'start' },
    { t: 'box', text: feats },
    { t: 'h', text: 'إحصائيات المنصة هذا الشهر', align: 'start' },
    { t: 'stat', num: num(ms.opps), text: 'فرصة تدريب منشورة', note: upTo },
    { t: 'stat', num: num(ms.jobs), text: 'وظيفة تدريب منشورة', note: upTo },
    { t: 'btn', text: 'تصفّح النشرات الشهرية لإحصائيات أكثر', url: `${base}#/monthly`, align: 'center' },
  ];
  if (p.bankLines.length || p.iban) blocks.push({ t: 'h', text: 'طريقة التفعيل متى شئت', align: 'start' }, { t: 'box', text: `${p.bankLines.length ? p.bankLines.join('\n') + '\n' : ''}${p.iban ? `**الآيبان:** ${p.iban}\n` : ''}\nبعد السداد أرسل الإيصال بالرد على هذه الرسالة مع ذكر رقم عضويتك **${t.code || ''}**، وتؤكد الإدارة اشتراكك الكامل فتُفتح لك كل المزايا.` });
  blocks.push({ t: 'btn', text: 'الدخول إلى حسابي', url: `${base}#/login`, align: 'center' });
  if (p.wa) blocks.push({ t: 'btn', text: 'تواصل معنا عبر واتساب', url: waLink(p.wa, `السلام عليكم، معك ${t.name || ''} (رقم العضوية ${t.code || ''}) وأرغب باستئناف الاستفادة من خدمات المنصة.`), align: 'center' });
  blocks.push({ t: 'hr' }, { t: 'p', text: 'نتطلع إلى استمرار رحلتك معنا، ونؤمن أن لديك الكثير مما تقدمه للجهات التدريبية في المملكة.\nمع تحياتنا،\nفريق منصة مدرّبون سعوديّون', align: 'start' });
  return { doc: { subject: `أ. ${first}، حسابك في «مدرّبون سعوديّون» لا يزال محفوظاً`, blocks, campaign: 'trial-ended' }, vars };
}

function mailExpired(body) {
  const L = expiredList(), ok = r => r.valid && !r.optOut && (MailExpired.again || !r.done);
  if (!MailExpired.sel) MailExpired.sel = new Set(L.filter(ok).map(r => r.id)); else MailExpired.sel = new Set([...MailExpired.sel].filter(id => L.some(r => r.id === id && ok(r))));
  const todo = L.filter(r => MailExpired.sel.has(r.id)), pv = L.find(r => r.id === MailExpired.pv) || todo[0] || L[0];
  body.innerHTML = `<div class="pbox" style="margin-bottom:12px"><h3><i class="fa-solid fa-hourglass-end"></i> رسائل المدربين المنتهية فترتهم التجريبية</h3>
    <p class="muted small">لكل مدرب انتهت تجربته المجانية رسالة فردية باسمه، تؤكد له أن حسابه وبياناته محفوظة وتذكّره بمزايا المنصة وطريقة الاشتراك متى رغب، بنفس مضمون النافذة التي تظهر له عند دخوله. تُحفظ <b>مسودات</b> في Gmail بريد المنصة، ولا يُرسل شيء حتى تفتحها وترسلها بنفسك.</p>
    ${L.length ? `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px"><button class="btn gold" id="ex-make" ${todo.length ? '' : 'disabled'}><i class="fa-brands fa-google"></i> إنشاء ${todo.length} مسودة في Gmail</button>
      <label class="small"><input type="checkbox" id="ex-again" ${MailExpired.again ? 'checked' : ''}> إظهار من أُنشئت لهم مسودة سابقاً لإعادة إنشائها</label></div><div id="ex-st" class="small" style="margin-bottom:8px"></div>
    <div class="mail-list" style="max-height:320px;overflow:auto">${L.map(r => `<label class="mail-row ${ok(r) ? '' : 'off'}"><input type="checkbox" data-x="${esc(r.id)}" ${MailExpired.sel.has(r.id) ? 'checked' : ''} ${ok(r) ? '' : 'disabled'}>
      <span class="grow"><b>${esc(r.name || '—')}</b> <small class="num">${esc(r.code)}</small><small dir="ltr">${r.email ? esc(r.email) : 'لا بريد'}</small></span>
      <small class="muted">${r.optOut ? 'ألغى الاشتراك من الرسائل' : !r.valid ? 'بريد غير صالح أو مفقود' : r.done ? 'مسودة منذ ' + ago(r.done) : 'انتهت ' + fmtDate(r.end)}</small><button type="button" class="btn sm ghost" data-pv="${esc(r.id)}" title="معاينة"><i class="fa-solid fa-eye"></i></button></label>`).join('')}</div>` : '<div class="empty"><i class="fa-solid fa-circle-check"></i><h3>لا يوجد مدربون انتهت تجربتهم</h3><p class="muted">عند انتهاء تجربة أي مدرب تظهر هنا رسالته الجاهزة.</p></div>'}</div>
    ${pv ? `<div class="pbox"><h3><i class="fa-solid fa-eye"></i> معاينة رسالة ${esc(pv.name)}</h3><div class="small" style="margin-bottom:8px"><b>الموضوع:</b> ${esc(expiredDoc(pv.t).doc.subject)}</div><iframe id="ex-frame" style="width:100%;height:70vh;border:1px solid var(--line);border-radius:12px;background:#fff"></iframe></div>` : ''}`;
  if (pv) { const { doc, vars } = expiredDoc(pv.t); $('#ex-frame', body).srcdoc = mailHtml(doc, vars, mailOpts()); }
  $$('[data-x]', body).forEach(c => c.onchange = () => { c.checked ? MailExpired.sel.add(c.dataset.x) : MailExpired.sel.delete(c.dataset.x); $('#ex-make', body).innerHTML = `<i class="fa-brands fa-google"></i> إنشاء ${MailExpired.sel.size} مسودة في Gmail`; $('#ex-make', body).disabled = !MailExpired.sel.size; });
  $$('[data-pv]', body).forEach(b => b.onclick = e => { e.preventDefault(); MailExpired.pv = b.dataset.pv; mailExpired(body); });
  const ag = $('#ex-again', body); if (ag) ag.onchange = () => { MailExpired.again = ag.checked; MailExpired.sel = null; mailExpired(body); };
  const mk = $('#ex-make', body); if (!mk) return;
  mk.onclick = async () => {
    if (!Automation.on) return toast('الربط مع Apps Script غير مفعّل (automationUrl في js/config.js)', 'error');
    const pick = L.filter(r => MailExpired.sel.has(r.id)); if (!pick.length) return;
    if (!await confirmBox(`ستُنشأ <b>${pick.length} مسودة فردية</b> في Gmail بريد المنصة، لكل مدرب انتهت تجربته رسالة باسمه. لن يُرسل شيء قبل أن تفتح المسودات وترسلها بنفسك.`, { ok: 'إنشاء المسودات' })) return;
    const st = $('#ex-st', body), label = mk.innerHTML; mk.disabled = true; mk.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جارٍ الإنشاء في Gmail…'; st.innerHTML = '';
    try {
      const items = {}; pick.forEach(r => { const { doc, vars } = expiredDoc(r.t), v = { ...vars }; items[r.id] = { to: r.email, name: r.name, code: r.code, subject: doc.subject, html: mailHtml(doc, v, mailOptsFinal()), plain: mailPlain(doc, v) }; });
      const id = await Store.pushConfirmed('expiredDrafts', { ts: Date.now(), n: pick.length, items });
      if (!id) throw new Error('تعذّر حفظ الرسائل في القاعدة');
      await Automation.notify('expdraft', id);
      let r = null; for (let i = 0; i < 60 && !(r && r.doneAt); i++) { await new Promise(res => setTimeout(res, 3000)); r = await Store.readOnce(`expiredDrafts/${id}`); }
      if (r && r.ok) { Security.log('إنشاء مسودات رسائل انتهاء التجربة في Gmail', `${r.made} مسودة`); st.innerHTML = `<div class="banner ok"><i class="fa-solid fa-circle-check"></i><span>أُنشئت <b class="num">${r.made}</b> مسودة فردية في Gmail${r.failed ? ` (تعذّر <b class="num">${r.failed}</b>)` : ''}. افتح <b>المسودات</b> وراجعها ثم أرسلها.</span></div>`; toast('أُنشئت المسودات في Gmail'); MailExpired.sel = null; setTimeout(() => mailExpired(body), 1500); }
      else if (r && r.doneAt) throw new Error(r.error || 'فشل إنشاء المسودات');
      else st.innerHTML = '<div class="banner warn"><i class="fa-solid fa-hourglass-half"></i><span>لم يصل تأكيد الإنشاء بعد. افتح مسودات Gmail للتحقق قبل إعادة المحاولة حتى لا تتكرر المسودات.</span></div>';
    } catch (e) { st.innerHTML = `<div class="banner warn"><i class="fa-solid fa-triangle-exclamation"></i><span>${esc(e.message || e)}. تأكد أنك نسخت <code>Daily.gs</code> و<code>Code.gs</code> المحدّثين إلى Apps Script ونشرت نسخة جديدة من تطبيق الويب.</span></div>`; }
    mk.disabled = false; mk.innerHTML = label;
  };
}
