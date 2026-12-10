/* فترة التجربة المجانية: شهر يتفعل تلقائياً عند القبول المبدئي (trainers/<id>.plan = 'trial' مع trialStart/trialEnd)،
 * ثم يتحول الحساب إلى الاشتراك الكامل (plan = 'full' أو غياب الحقل) عند تأكيد السداد من الإدارة.
 * خلال التجربة تُقفل خمس ميزات: النشر في السوشيال · ملف PDF · الظهور في المثبّتة · وظائف التدريب · كتابة الأخبار.
 * تظهر المقفلة باهتة في الحساب، وعند الضغط عليها يظهر وصف الميزة وأنها حصرية عند تأكيد الاشتراك الكامل. */
const Trial = (() => {
  const DAYS = 30, DAY = 864e5;
  // الميزات المقفلة: pitch = معرّف الميزة في المحتوى التسويقي المركزي · tab = تبويب لوحة المدرب إن وُجد
  const LOCKED = {
    share: { pitch: 'share', ic: 'fa-share-nodes', name: 'نشر البطاقة والأخبار في السوشيال ميديا' },
    pdf: { pitch: 'pdf', ic: 'fa-file-pdf', name: 'تحميل الملف التعريفي PDF' },
    pin: { pitch: 'pin', ic: 'fa-thumbtack', name: 'الظهور في المثبّتة' },
    opps: { pitch: 'jobs', ic: 'fa-briefcase', name: 'وظائف التدريب', tab: true },
    news: { pitch: 'news', ic: 'fa-newspaper', name: 'كتابة ونشر الأخبار والإنجازات', tab: true }
  };
  // 'trial' جارية · 'expired' انتهت دون سداد · 'full' اشتراك كامل (وهو الافتراضي للحسابات القديمة)
  const plan = t => (t && t.plan === 'trial' ? (t.trialEnd && Date.now() > t.trialEnd ? 'expired' : 'trial') : 'full');
  const locked = t => plan(t) !== 'full';
  const daysLeft = t => Math.max(0, Math.ceil(((t && t.trialEnd) - Date.now()) / DAY));
  const unit = n => (n === 1 ? 'يوم' : n === 2 ? 'يومان' : n <= 10 ? 'أيام' : 'يوماً');
  const fee = () => (Data.content().join || {}).fee || 720;
  const rule = () => `سداد رسوم ${fee()} ريال للسنة الأولى [${Pitch.renew}]`;
  const pit = k => Pitch.byId(LOCKED[k].pitch) || {};
  const waMsg = t => `السلام عليكم، أنا ${t.name} (رقم العضوية ${t.code}) وأرغب بتأكيد اشتراكي الكامل في منصة مدرّبون سعوديّون.`;
  const contactBtn = t => { const wa = window.ST_CONFIG.platformWhatsapp; return wa ? `<a class="btn gold" target="_blank" rel="noopener" href="${esc(waLink(wa, waMsg(t)))}"><i class="fa-brands fa-whatsapp"></i> تأكيد الاشتراك الكامل</a>` : ''; };

  // محتوى الشرح: فكرة الميزة + أنها حصرية عند تأكيد الاشتراك الكامل
  const body = (t, k) => {
    const L = LOCKED[k], p = pit(k), pts = (p.pts || []).filter(Boolean);
    return `<div class="tl-card"><div class="tl-ic"><i class="fa-solid ${L.ic}"></i></div>
      <h2>${esc(p.t || L.name)}</h2><span class="ex-tag"><i class="fa-solid fa-lock"></i> حصرية للمشتركين</span>
      <p class="tl-d">${esc(p.d || p.sd || '')}</p>
      ${pts.length ? `<ul class="tl-pts">${pts.map(x => `<li><i class="fa-solid fa-circle-check"></i>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="tl-note"><i class="fa-solid fa-circle-info"></i><div><b>متاحة عند تأكيد الاشتراك الكامل</b><br>${esc(rule())}. ${plan(t) === 'trial' ? `أنت الآن في فترة التجربة المجانية (متبقٍ ${daysLeft(t)} ${unit(daysLeft(t))}) وتتاح لك بقية مزايا المنصة.` : 'انتهت فترة تجربتك المجانية.'}</div></div>
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">${contactBtn(t)}</div></div>`;
  };
  // صفحة التبويب المقفل (وظائف التدريب · الأخبار)
  function page(main, t, k) { main.innerHTML = `<div class="dash-h"><h2>${esc(LOCKED[k].name)}</h2></div>${body(t, k)}`; }
  // نافذة الميزة المقفلة غير التبويبية (النشر في السوشيال · PDF · المثبّتة)
  function open(t, k) { const m = modal(`<h3><i class="fa-solid ${LOCKED[k].ic}"></i> ${esc(LOCKED[k].name)}</h3>${body(t, k)}`); return m; }
  const isTab = k => !!(LOCKED[k] && LOCKED[k].tab);

  // شريط حالة التجربة أعلى لوحة المدرب
  function banner(t) {
    const p = plan(t); if (p === 'full') return '';
    if (p === 'expired') return `<div class="banner warn"><i class="fa-solid fa-hourglass-end"></i><div><b>انتهت فترة التجربة المجانية</b><br>بطاقتك غير ظاهرة للزوار حالياً. لإعادة التفعيل وفتح كل المزايا: ${esc(rule())}.</div></div>`;
    return `<div class="banner info trial-b"><i class="fa-solid fa-gift"></i><div><b>فترة تجربة مجانية: متبقٍ <span class="num">${daysLeft(t)}</span> ${unit(daysLeft(t))}</b> (حتى ${esc(fmtDate(t.trialEnd))})<br>تتاح لك كل مزايا الاشتراك عدا الميزات الباهتة أدناه؛ تُفتح عند تأكيد الاشتراك الكامل: ${esc(rule())}.</div></div>`;
  }
  // قائمة الميزات المقفلة غير التبويبية في الصفحة الرئيسية للوحة (باهتة وتُفتح بالضغط)
  function box(t) {
    if (!locked(t)) return '';
    return `<div class="pbox tl-box"><h3><i class="fa-solid fa-lock"></i> مزايا الاشتراك الكامل</h3><p class="muted small">تُفتح بعد تأكيد اشتراكك الكامل. اضغط أي ميزة لمعرفة فكرتها.</p>
      <div class="tl-grid">${Object.keys(LOCKED).map(k => `<button type="button" class="tl-f" data-tl="${k}"><i class="fa-solid ${LOCKED[k].ic}"></i><span>${esc(LOCKED[k].name)}</span><i class="fa-solid fa-lock tl-l"></i></button>`).join('')}</div></div>`;
  }
  function wire(root, t) { $$('[data-tl]', root).forEach(b => b.onclick = () => { const k = b.dataset.tl; if (isTab(k)) { Portal.tab = k; App.render(); } else open(t, k); }); }

  // انتهاء التجربة: يدخل المدرب برمزه نفسه فتُعرض لوحته باهتة تحت فلتر أبيض شفاف لا يُضغط ولا يُتصفح فيه شيء،
  // وتعلو نافذة سداد لا تُغلق (مبلغ الاشتراك وبيانات الحساب والآيبان بزر نسخ وإيميل إرسال الإيصال) حتى تؤكد الإدارة الاشتراك الكامل.
  // الحماية الفعلية على الخادم: قواعد القاعدة تمنع كتابة المدرب المنتهية تجربته (build_rules.py).
  const contact = () => { const c = (Data.content().contact || {}), wa = window.ST_CONFIG.platformWhatsapp || c.whatsapp || ''; return { wa, email: c.email || '' }; };
  const ibanOf = pi => { const v = String((pi && pi.iban) || '').replace(/\s+/g, '').toUpperCase(); if (v) return v; const m = String((pi && pi.bank) || '').replace(/[  ]+/g, '').toUpperCase().match(/SA\d{22}/); return m ? m[0] : ''; };
  const copyText = async txt => {
    try { await navigator.clipboard.writeText(txt); return true; } catch { /* احتياط للمتصفحات القديمة */ }
    try { const ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); return ok; } catch { return false; }
  };
  // بيانات السداد والمزايا المعروضة في نافذة انتهاء التجربة، وتُستعمل أيضاً في رسالة Gmail الفردية (js/admin-expired.js)
  function payInfo() {
    const c = contact(), pi = Store.get('paymentInfo') || {}, iban = ibanOf(pi);
    const bankLines = String(pi.bank || '').split('\n').map(x => x.trim()).filter(x => x && !/^(الآيبان|الايبان|iban)\s*[:：]/i.test(x) && !/^SA\d{2}[\s\d]+$/i.test(x));
    return { fee: fee(), iban, bankLines, wa: c.wa, email: c.email, feats: Pitch.top(10).filter(i => !['trial', 'nocomm'].includes(i.id)).slice(0, 8) };
  }
  function wallHtml(t) {
    const c = contact(), pi = Store.get('paymentInfo') || {}, iban = ibanOf(pi);
    const bankLines = String(pi.bank || '').split('\n').map(x => x.trim()).filter(x => x && !/^(الآيبان|الايبان|iban)\s*[:：]/i.test(x) && !/^SA\d{2}[\s\d]+$/i.test(x));
    const feats = Pitch.top(10).filter(i => !['trial', 'nocomm'].includes(i.id)).slice(0, 8).map(i => `<li><span>${esc(i.em || '✓')}</span><div><b>${esc(String(i.t).replace(/\*\*/g, ''))}</b><small>${esc(Pitch.brief(i))}</small></div></li>`).join('');
    const subj = encodeURIComponent(`إيصال سداد اشتراك - ${t.code || ''} - ${t.name || ''}`);
    return `<div class="tl-veil"></div><div class="tl-pay" role="alertdialog" aria-modal="true" aria-labelledby="tl-pt">
      <div class="tl-ic"><i class="fa-solid fa-hourglass-end"></i></div>
      <h2 id="tl-pt">انتهت فترة التجربة المجانية</h2>
      <p class="tl-d">أهلاً ${esc(firstName(t.name))}، بياناتك محفوظة ولم تُحذف. للاستفادة من خدمات المنصة يمكنك سداد رسوم الاشتراك.</p>
      <div class="tl-amt"><span>رسوم الاشتراك</span><b class="num">${esc(String(fee()))}</b><span>ريال سعودي · رسوم السنة الأولى كاملة، تُدفع مرة واحدة فقط</span></div>
      <div class="tl-once"><i class="fa-solid fa-infinity"></i><div><b>${esc(Pitch.renew)}</b><br>تدفعها مرة واحدة فقط ولا رسوم إضافية بعد ذلك.</div></div>
      ${pi.bank || iban ? `<div class="tl-bank"><b><i class="fa-solid fa-building-columns"></i> بيانات الحساب البنكي</b>
        ${bankLines.map(l => `<div>${esc(l)}</div>`).join('')}
        ${iban ? `<div class="tl-iban"><span>الآيبان</span><code dir="ltr" id="tl-iban">${esc(iban)}</code><button type="button" class="btn sm gold" id="tl-copy"><i class="fa-regular fa-copy"></i> نسخ الآيبان</button></div>` : ''}
      </div>` : `<div class="tl-note"><i class="fa-solid fa-circle-info"></i><div>بيانات السداد غير متاحة هنا حالياً، تواصل مع الإدارة لتصلك.</div></div>`}
      <div class="tl-note"><i class="fa-solid fa-envelope"></i><div><b>بعد السداد</b><br>أرسل إيصال الحوالة إلى بريد المنصة${c.email ? `: <a href="mailto:${esc(c.email)}?subject=${subj}" dir="ltr"><b>${esc(c.email)}</b></a>` : ' (تواصل مع الإدارة للحصول على البريد)'}، مع ذكر رقم عضويتك <b>${esc(t.code || '')}</b>. تبقى هذه النافذة ظاهرة حتى تؤكد الإدارة اشتراكك الكامل.</div></div>
      ${feats ? `<div class="tl-feats"><b><i class="fa-solid fa-star"></i> تذكير بأبرز مزايا الاشتراك</b><ul>${feats}</ul></div>` : ''}
      <div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">${c.wa ? contactBtn(t) : ''}<button type="button" class="btn ghost sm" id="tl-out">تسجيل الخروج</button></div>
    </div>`;
  }
  // يُستدعى بعد كل رسم وعند وصول بيانات: يُظهر النافذة لمدرب منتهية تجربته، ويُزيلها فور تأكيد الاشتراك
  function wallSync() {
    const s = Auth.current(), t = s?.kind === 'trainer' ? Store.get(`trainers/${s.id}`) : null;
    const need = !!t && plan(t) === 'expired', cur = document.getElementById('tl-wall');
    const kids = () => [...document.body.children].filter(e => e !== cur && !['tl-wall', 'toasts', 'boot'].includes(e.id));
    if (!need) { if (cur) { cur.remove(); kids().forEach(e => { e.inert = false; e.removeAttribute('aria-hidden'); }); document.body.classList.remove('tl-walled'); } return; }
    const sig = [t.id, t.name, t.code, fee(), JSON.stringify(Store.get('paymentInfo') || null), contact().email].join('|');
    if (cur && cur.dataset.sig === sig) { kids().forEach(e => { e.inert = true; }); return; }
    const w = cur || document.createElement('div');
    w.id = 'tl-wall'; w.dataset.sig = sig; w.innerHTML = wallHtml(t);
    if (!cur) document.body.appendChild(w);
    kids().forEach(e => { e.inert = true; e.setAttribute('aria-hidden', 'true'); });
    document.body.classList.add('tl-walled');
    const cp = w.querySelector('#tl-copy');
    if (cp) cp.onclick = async () => { const ok = await copyText(w.querySelector('#tl-iban').textContent.trim()); cp.innerHTML = ok ? '<i class="fa-solid fa-check"></i> تم النسخ' : 'انسخه يدوياً'; setTimeout(() => { cp.innerHTML = '<i class="fa-regular fa-copy"></i> نسخ الآيبان'; }, 2200); };
    w.querySelector('#tl-out').onclick = () => Auth.logout();
  }
  // بدء التجربة: أيام الشهر من الآن
  const fresh = () => { const now = Date.now(); return { plan: 'trial', trialStart: now, trialEnd: now + DAYS * DAY }; };
  setInterval(() => { try { wallSync(); } catch { /* ignore */ } }, 60000);   // انتهاء التجربة أثناء فتح الصفحة
  return { wallSync, payInfo, unit, DAYS, LOCKED, plan, locked, daysLeft, page, open, isTab, banner, box, wire, fresh, rule };
})();
