/* تبويب «المدونة» في لوحة الإدارة: مقالات جاهزة (js/blog-seed.js) تُراجَع وتُعدَّل ثم تُعتمد وتُنشر بزر.
 * الاعتماد يحفظ المقال في blog/<id> بحالة published ويطلب بناء الموقع، فتُولَّد صفحته الثابتة /blog/<slug>/ وتُضاف لخريطة الموقع.
 * ورابط #/blog في الموقع يحوّل الزائر إلى /blog/ (الصفحات الثابتة هي ما يقرؤه محرك البحث). */
const Blog = (() => {
  let seedP = null;
  const ver = () => { const s = document.querySelector('script[src*="js/blog.js"]'); return s ? (s.getAttribute('src').split('v=')[1] || '') : ''; };
  const loadSeed = () => seedP || (seedP = new Promise(res => {
    if (window.BLOG_SEED) return res(window.BLOG_SEED);
    const s = document.createElement('script'); s.src = `js/blog-seed.js?v=${ver()}`;
    s.onload = () => res(window.BLOG_SEED || []); s.onerror = () => { seedP = null; res([]); }; document.head.appendChild(s);
  }));
  const FIELDS = ['id', 'slug', 'cat', 'kw', 'title', 'seoTitle', 'desc', 'md'];
  const pick = a => Object.fromEntries(FIELDS.filter(k => a[k] != null && a[k] !== '').map(k => [k, a[k]]));
  const saved = () => Store.get('blog') || {};
  function list(seed) {
    const sv = saved(), ids = [...new Set([...seed.map(a => a.id), ...Object.keys(sv)])];
    return ids.map(id => {
      const base = seed.find(a => a.id === id) || {}, s = sv[id] || null;
      return { ...base, ...(s || {}), id, slug: (s && s.slug) || base.slug || id, status: (s && s.status) || 'draft', saved: !!s };
    });
  }
  const here = () => location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '');
  const pubUrl = a => `${siteBase()}blog/${a.slug}/`;
  const score = a => { const r = BlogRender.audit(a); return `${r.filter(x => x[0]).length}/${r.length}`; };

  async function publish(a, done) {
    if (!await confirmBox(`اعتماد مقال «<b>${esc(a.title)}</b>» ونشره؟ تُبنى صفحته <span dir="ltr">/blog/${esc(a.slug)}/</span> وتُضاف إلى خريطة الموقع خلال دقائق.`, { ok: 'اعتماد ونشر' })) return;
    const prev = saved()[a.id] || {}, now = Date.now();
    const ok = await Store.setConfirmed(`blog/${a.id}`, { ...pick(a), status: 'published', publishedAt: prev.publishedAt || now, updatedAt: now });
    if (ok === false) return;
    Security.log('نشر مقال في المدونة', a.title);
    Automation.notify('sitebuild', 'blog');
    toast('اعتُمد المقال، ويظهر على الموقع بعد اكتمال البناء (دقائق عادةً)');
    done && done();
  }
  async function unpublish(a, done) {
    if (!await confirmBox(`إلغاء نشر «<b>${esc(a.title)}</b>»؟ تُحذف صفحته من الموقع في البناء التالي ويبقى نصه محفوظاً مسودة.`, { ok: 'إلغاء النشر', danger: true })) return;
    Store.update(`blog/${a.id}`, { status: 'draft', updatedAt: Date.now() });
    Security.log('إلغاء نشر مقال', a.title); Automation.notify('sitebuild', 'blog'); toast('أُلغي النشر'); done && done();
  }

  function preview(a) {
    const m = modal(`<h3 style="margin-bottom:6px"><i class="fa-solid fa-eye"></i> معاينة: ${esc(a.title)}</h3>
      <div class="blg-serp"><small dir="ltr">${esc(siteBase())}blog/${esc(a.slug)}/</small><b>${esc((a.seoTitle || a.title) + ' | مدرّبون سعوديّون')}</b><span>${esc(a.desc || '')}</span></div>
      <ul class="blg-audit">${BlogRender.audit(a).map(([ok, t]) => `<li class="${ok ? 'ok' : 'no'}"><i class="fa-solid fa-${ok ? 'circle-check' : 'triangle-exclamation'}"></i>${esc(t)}</li>`).join('')}</ul>
      <iframe class="blg-frame" title="معاينة المقال"></iframe>`, { wide: true });
    m.$('iframe').srcdoc = BlogRender.page({ ...a, publishedAt: a.publishedAt || Date.now() }, { site: here(), related: [] });
  }

  function edit(a, done) {
    const m = modal(`<h3><i class="fa-solid fa-pen"></i> تحرير المقال</h3>
      <form id="bf" class="blg-form">
        ${field('العنوان (يظهر في الصفحة)', `<input type="text" name="title" maxlength="120" required value="${esc(a.title || '')}">`)}
        ${field('عنوان محركات البحث (اختياري، يُختصر إن طال العنوان)', `<input type="text" name="seoTitle" maxlength="80" value="${esc(a.seoTitle || '')}">`)}
        <div class="grid2">
          ${field('الرابط (بالإنجليزية وشرطات فقط)', `<input type="text" name="slug" dir="ltr" maxlength="60" required pattern="[a-z0-9-]{3,60}" value="${esc(a.slug || '')}" ${a.status === 'published' ? 'readonly title="لا يُغيَّر رابط مقال منشور حتى لا تنكسر الروابط إليه"' : ''}>`)}
          ${field('الكلمة المفتاحية الأساسية', `<input type="text" name="kw" maxlength="80" value="${esc(a.kw || '')}">`)}
        </div>
        ${field('القسم', `<select name="cat">${Object.entries(BlogRender.CATS).map(([k, l]) => `<option value="${k}" ${a.cat === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`)}
        ${field('الوصف في نتائج البحث <small class="muted" id="bdl"></small>', `<textarea name="desc" rows="2" maxlength="200">${esc(a.desc || '')}</textarea>`)}
        ${field('نص المقال', `<textarea name="md" rows="18" spellcheck="false" style="font:15px/1.9 Tahoma,sans-serif">${esc(a.md || '')}</textarea>`, '## عنوان قسم · ### عنوان فرعي · - قائمة · 1. خطوات · > تنبيه · **عريض** · [نص](رابط) · وقسم «## أسئلة شائعة» يُضاف إلى بيانات البحث المنظمة')}
        <ul class="blg-audit" id="bau"></ul>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button type="submit" class="btn"><i class="fa-solid fa-floppy-disk"></i> حفظ${a.status === 'published' ? ' (يُحدَّث المنشور في البناء التالي)' : ' كمسودة'}</button>
          ${a.status === 'published' ? '' : '<button type="button" class="btn primary" id="bpub"><i class="fa-solid fa-circle-check"></i> حفظ واعتماد ونشر</button>'}
          <button type="button" class="btn ghost" id="bprev"><i class="fa-solid fa-eye"></i> معاينة</button>
        </div>
      </form>`, { wide: true });
    const f = m.$('#bf');
    const read = () => { const d = formData(f); return { ...a, ...d, slug: String(d.slug || '').trim().toLowerCase(), title: String(d.title || '').trim(), desc: String(d.desc || '').trim() }; };
    const live = () => { const x = read(); m.$('#bdl').textContent = `(${x.desc.length} حرفاً)`; m.$('#bau').innerHTML = BlogRender.audit(x).map(([ok, t]) => `<li class="${ok ? 'ok' : 'no'}"><i class="fa-solid fa-${ok ? 'circle-check' : 'triangle-exclamation'}"></i>${esc(t)}</li>`).join(''); };
    f.addEventListener('input', debounce(live, 250)); live();
    const valid = x => { if (!/^[a-z0-9-]{3,60}$/.test(x.slug)) { toast('الرابط: حروف إنجليزية صغيرة وأرقام وشرطات فقط', 'error'); return false; } const dup = Object.entries(saved()).find(([id, s]) => id !== x.id && s && s.slug === x.slug); if (dup) { toast('هذا الرابط مستعمل لمقال آخر', 'error'); return false; } return true; };
    f.onsubmit = async e => {
      e.preventDefault(); const x = read(); if (!valid(x)) return;
      const prev = saved()[x.id] || {};
      const ok = await Store.setConfirmed(`blog/${x.id}`, { ...pick(x), status: prev.status || 'draft', ...(prev.publishedAt ? { publishedAt: prev.publishedAt } : {}), updatedAt: Date.now() });
      if (ok === false) return;
      if (prev.status === 'published') Automation.notify('sitebuild', 'blog');
      toast('حُفظ المقال'); m.close(); done && done();
    };
    m.$('#bprev').onclick = () => preview(read());
    m.$('#bpub') && (m.$('#bpub').onclick = () => { const x = read(); if (!valid(x)) return; m.close(); publish(x, done); });
  }

  /* ---------- مؤشرات المدونة (قسم مطوي يُفتح بالضغط) ----------
   * المصدر: analytics_ext/blog يكتبه سكربت الأتمتة كل ساعتين من Google Analytics (المشاهدات والزوار ووقت القراءة والمصادر)
   * ومن Search Console (النقرات والظهور والترتيب والكلمات المفتاحية لكل مقال). */
  const PER = [['7', '7 أيام'], ['28', '28 يوماً'], ['90', '90 يوماً'], ['all', 'منذ البداية']];
  const nf = n => Math.round(Number(n) || 0).toLocaleString('en-US');
  const dur = s => { s = Math.round(Number(s) || 0); return s < 60 ? `${s} ث` : `${Math.floor(s / 60)} د ${String(s % 60).padStart(2, '0')} ث`; };
  const ago = ts => { const m = Math.round((Date.now() - ts) / 6e4); return m < 1 ? 'الآن' : m < 60 ? `قبل ${m} دقيقة` : m < 1440 ? `قبل ${Math.round(m / 60)} ساعة` : fmtDate(ts); };
  const CH = { 'Organic Search': 'بحث Google المجاني', Direct: 'مباشر', 'Organic Social': 'شبكات التواصل', Referral: 'إحالة من مواقع', Email: 'البريد', 'Paid Search': 'بحث مدفوع', Unassigned: 'غير مصنّف', 'Organic Video': 'فيديو', 'Cross-network': 'شبكات متعددة' };
  function barList(rows, label) {
    const max = Math.max(1, ...rows.map(r => r[1]));
    return rows.length ? `<ul class="blg-bars">${rows.map(([k, v]) => `<li title="${esc(label(k))}: ${nf(v)} مشاهدة"><span>${esc(label(k))}</span><i style="width:${Math.max(3, Math.round(v / max * 100))}%"></i><b class="num">${nf(v)}</b></li>`).join('')}</ul>` : '<p class="muted small">لا بيانات بعد.</p>';
  }
  function spark(daily) {
    if (!daily || daily.length < 2) return '';
    const max = Math.max(1, ...daily.map(d => d[1])), w = 100 / daily.length;
    const day = k => `${k.slice(6, 8)}/${k.slice(4, 6)}`;
    return `<div class="blg-spark" role="img" aria-label="المشاهدات اليومية لصفحات المدونة"><svg viewBox="0 0 100 40" preserveAspectRatio="none">${daily.map((d, i) => `<rect x="${((daily.length - 1 - i) * w + w * 0.12).toFixed(2)}" y="${(40 - Math.max(0.6, d[1] / max * 38)).toFixed(2)}" width="${(w * 0.76).toFixed(2)}" height="${Math.max(0.6, d[1] / max * 38).toFixed(2)}" rx="0.6"><title>${day(d[0])}: ${nf(d[1])} مشاهدة</title></rect>`).join('')}</svg><div class="blg-spark-ax"><small>${day(daily[0][0])}</small><small>أعلى يوم ${nf(max)}</small><small>${day(daily[daily.length - 1][0])}</small></div></div>`;
  }
  // رسائل Google التقنية تُترجم إلى سبب وحل مفهوم، ويبقى النص الأصلي مختصراً للرجوع إليه
  function errHelp(raw) {
    const parts = [...new Set(String(raw).split(/\s*[·|]\s*/).filter(Boolean))], out = [];
    parts.forEach(m => {
      if (/GSC/.test(m) && /403|permission/i.test(m)) out.push('<b>Search Console:</b> حساب Google الذي يشغّل سكربت الأتمتة لا يملك صلاحية على خاصية الموقع، لذلك لا تظهر النقرات والظهور والكلمات المفتاحية. الحل: من Search Console ← الإعدادات ← المستخدمون والأذونات، أضف بريد هذا الحساب بصلاحية «كاملة»، أو تأكد أن قيمة <span dir="ltr">GSC_SITE</span> تطابق اسم الخاصية تماماً.');
      else if (/GA/.test(m) && /403|permission/i.test(m)) out.push('<b>Google Analytics:</b> حساب السكربت لا يملك صلاحية القراءة على خاصية Analytics. أضفه من إدارة الخاصية ← إدارة الوصول بدور «مشاهد» على الأقل.');
      else out.push(`<span dir="ltr">${esc(m.slice(0, 220))}</span>`);
    });
    return out.join('<br>') + `<details class="small"><summary>التفاصيل التقنية</summary><span dir="ltr">${esc(parts.join(' · ').slice(0, 600))}</span></details>`;
  }
  function metricsHtml(all, st) {
    const B = Store.get('analytics_ext/blog'), P = (B && B.periods && B.periods[st.per]) || {}, ga = P.ga || null, gsc = P.gsc || null;
    const title = sl => sl === '_index' ? 'صفحة المدونة الرئيسية' : ((all.find(a => a.slug === sl) || {}).title || sl);
    const slugs = [...new Set([...Object.keys((ga && ga.pages) || {}), ...Object.keys((gsc && gsc.pages) || {})])];
    const rows = slugs.map(sl => { const g = ((ga && ga.pages) || {})[sl] || {}, s = ((gsc && gsc.pages) || {})[sl] || []; return { sl, v: g.v || 0, u: g.u || 0, t: g.u ? g.t / g.u : 0, c: s[0] || 0, i: s[1] || 0, p: s[2] || 0, kw: ((gsc && gsc.pq) || {})[sl] || [] }; })
      .sort((a, b) => b.v - a.v || b.c - a.c || b.i - a.i);
    const head = `<summary><b><i class="fa-solid fa-chart-line"></i> مؤشرات المدونة</b><small class="muted">${B ? `آخر تحديث ${esc(ago(B.updatedAt))}` : 'لا بيانات بعد'}</small></summary>`;
    if (!B) return `<details class="pbox blg-m" ${st.open ? 'open' : ''}>${head}<div class="banner info"><i class="fa-solid fa-circle-info"></i><span>تُجمع المؤشرات من Google Analytics وSearch Console عبر سكربت الأتمتة كل ساعتين. تأكد من نسخ <b>Analytics.gs</b> المحدّث إلى Apps Script ومن ضبط <b>GA_PROPERTY_ID</b> و<b>GSC_SITE</b>، ثم اضغط «تحديث الآن».</span></div><button class="btn sm" data-bm-refresh><i class="fa-solid fa-rotate"></i> تحديث الآن</button></details>`;
    const ctr = gsc && gsc.impressions ? (gsc.clicks / gsc.impressions * 100).toFixed(1) + '%' : '—';
    return `<details class="pbox blg-m" ${st.open ? 'open' : ''}>${head}
      <div class="row between" style="gap:8px;flex-wrap:wrap;margin:10px 0"><div class="chips">${PER.map(([k, l]) => `<button type="button" class="chip ${st.per === k ? 'on' : ''}" data-bm-per="${k}">${l}</button>`).join('')}</div><button class="btn sm ghost" data-bm-refresh><i class="fa-solid fa-rotate"></i> تحديث الآن</button></div>
      ${B.error ? `<div class="banner warn blg-err"><i class="fa-solid fa-triangle-exclamation"></i><span>${errHelp(B.error)}</span></div>` : ''}
      <div class="kpis blg-kpis">
        <div class="kpi"><i class="fa-solid fa-eye"></i><b class="num">${ga ? nf(ga.views) : '—'}</b><span>مشاهدات المقالات</span></div>
        <div class="kpi"><i class="fa-solid fa-user"></i><b class="num">${ga ? nf(ga.users) : '—'}</b><span>زوار المدونة</span></div>
        <div class="kpi"><i class="fa-brands fa-google"></i><b class="num">${gsc ? nf(gsc.clicks) : '—'}</b><span>نقرات من نتائج Google</span></div>
        <div class="kpi"><i class="fa-solid fa-magnifying-glass"></i><b class="num">${gsc ? nf(gsc.impressions) : '—'}</b><span>مرات الظهور في البحث</span></div>
        <div class="kpi"><i class="fa-solid fa-arrow-pointer"></i><b class="num">${ctr}</b><span>نسبة النقر إلى الظهور</span></div>
        <div class="kpi"><i class="fa-solid fa-ranking-star"></i><b class="num">${gsc && gsc.position ? gsc.position : '—'}</b><span>متوسط الترتيب في Google</span></div>
      </div>
      ${ga && ga.daily && ga.daily.length > 1 ? `<h4 class="blg-mh">المشاهدات اليومية</h4>${spark(ga.daily)}` : ''}
      <h4 class="blg-mh">أداء كل مقال</h4>
      ${rows.length ? `<div class="tbl-wrap"><table class="tbl blg-mt"><thead><tr><th>المقال</th><th>مشاهدات</th><th>زوار</th><th>متوسط القراءة</th><th>نقرات Google</th><th>ظهور</th><th>الترتيب</th><th>الكلمات المفتاحية التي جلبته</th></tr></thead><tbody>
        ${rows.map(r => `<tr><td><b>${esc(title(r.sl))}</b></td><td><span class="num">${nf(r.v)}</span></td><td><span class="num">${nf(r.u)}</span></td><td><span class="num">${r.t ? dur(r.t) : '—'}</span></td><td><span class="num">${nf(r.c)}</span></td><td><span class="num">${nf(r.i)}</span></td><td><span class="num">${r.p || '—'}</span></td>
          <td>${r.kw.length ? `<details class="blg-kw"><summary>${esc(r.kw.slice(0, 2).map(k => k[0]).join('، '))}${r.kw.length > 2 ? ` <small class="muted">+${r.kw.length - 2}</small>` : ''}</summary><table><thead><tr><th>الكلمة</th><th>نقرات</th><th>ظهور</th><th>الترتيب</th></tr></thead><tbody>${r.kw.map(k => `<tr><td>${esc(k[0])}</td><td><span class="num">${nf(k[1])}</span></td><td><span class="num">${nf(k[2])}</span></td><td><span class="num">${k[3]}</span></td></tr>`).join('')}</tbody></table></details>` : '<small class="muted">—</small>'}</td></tr>`).join('')}
      </tbody></table></div>` : '<p class="muted small">لم تُسجَّل زيارات لصفحات المدونة في هذه الفترة.</p>'}
      <div class="blg-m2">
        <div><h4 class="blg-mh">أكثر الكلمات المفتاحية جلباً للزيارات</h4>
          ${gsc && gsc.queries && gsc.queries.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>الكلمة المفتاحية</th><th>نقرات</th><th>ظهور</th><th>الترتيب</th></tr></thead><tbody>${gsc.queries.slice(0, 25).map(q => `<tr><td>${esc(q[0])}</td><td><span class="num">${nf(q[1])}</span></td><td><span class="num">${nf(q[2])}</span></td><td><span class="num">${q[3]}</span></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted small">لا كلمات مسجّلة بعد. يظهر ما يجلبه Google عادةً بعد أيام من فهرسة المقالات، وبتأخر يومين في Search Console.</p>'}</div>
        <div><h4 class="blg-mh">مصادر الزيارات</h4>${barList((ga && ga.channels) || [], k => CH[k] || k)}
          <h4 class="blg-mh">المواقع المُحيلة</h4>${barList((ga && ga.sources) || [], k => k === '(direct)' ? 'مباشر' : k)}</div>
      </div>
      <p class="small muted" style="margin:10px 0 0">المشاهدات والزوار من Google Analytics، والنقرات والظهور والكلمات من Search Console (يتأخر يومين). يُحدَّث كل ساعتين.</p>
    </details>`;
  }
  function wireMetrics(main, st, redraw) {
    const d = $('.blg-m', main); if (!d) return;
    d.addEventListener('toggle', () => { st.open = d.open; });
    $$('[data-bm-per]', main).forEach(b => b.onclick = () => { st.per = b.dataset.bmPer; st.open = true; redraw(); });
    $$('[data-bm-refresh]', main).forEach(b => b.onclick = async () => { b.disabled = true; await Automation.notify('analytics', 'now'); toast('طُلب تحديث المؤشرات، تظهر خلال دقيقة تقريباً'); setTimeout(() => { b.disabled = false; }, 60000); });
  }

  async function admin(main) {
    main.innerHTML = '<div class="dash-h"><h2>المدونة</h2></div><p class="muted"><i class="fa-solid fa-spinner fa-spin"></i> جارٍ تحميل المقالات…</p>';
    const seed = await loadSeed();
    let cat = '';
    const mst = { open: false, per: '28' };
    const draw = () => {
      const all = list(seed), shown = all.filter(a => !cat || a.cat === cat), pub = all.filter(a => a.status === 'published').length;
      const navHas = arr(Store.get('content/nav/list')).some(x => x && x.href === '#/blog');
      main.innerHTML = `<div class="dash-h"><h2>المدونة</h2><div class="row" style="gap:8px">${pub ? `<a class="btn sm ghost" href="${esc(siteBase())}blog/" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> صفحة المدونة</a>` : ''}<button class="btn sm" id="bnew"><i class="fa-solid fa-plus"></i> مقال جديد</button></div></div>
        <div class="banner info"><i class="fa-solid fa-circle-info"></i><span>مقالات مكتوبة للتسويق بالمحتوى ومهيأة لمحركات البحث. راجع المقال ثم اضغط <b>اعتماد ونشر</b>: تُبنى له صفحة ثابتة على <span dir="ltr">/blog/</span> بعنوانه ووصفه وبياناته المنظمة، وتُضاف لخريطة الموقع. المنشور: <b class="num">${pub}</b> من <b class="num">${all.length}</b>.</span></div>
        ${pub && !navHas ? '<div class="banner warn" style="margin-top:8px"><i class="fa-solid fa-link"></i><span>رابط «المدونة» غير موجود في القائمة العلوية للموقع. <button class="btn sm" id="bnav">إضافته الآن</button></span></div>' : ''}
        ${metricsHtml(all, mst)}
        <div class="chips" style="margin:12px 0">${[['', 'الكل'], ...Object.entries(BlogRender.CATS)].map(([k, l]) => `<button class="chip ${cat === k ? 'on' : ''}" data-bc="${k}">${esc(l)} <span class="num">${k ? all.filter(a => a.cat === k).length : all.length}</span></button>`).join('')}</div>
        <div class="blg-list">${shown.map(a => `<div class="pbox blg-item">
          <div class="row between" style="gap:8px;align-items:flex-start"><div>
            <span class="pill ${a.status === 'published' ? 'ok' : 'gray'}">${a.status === 'published' ? `منشور ${esc(fmtDate(a.publishedAt))}` : 'مسودة'}</span>
            <span class="pill">${esc(BlogRender.CATS[a.cat] || '')}</span> <small class="muted">SEO ${score(a)} · ${BlogRender.words(a.md)} كلمة · قراءة ${BlogRender.minutes(a.md)} د</small>
            <h3 style="margin:8px 0 2px">${esc(a.title)}</h3>
            <small class="muted">الكلمة المفتاحية: ${esc(a.kw || '—')} · <span dir="ltr">/blog/${esc(a.slug)}/</span></small></div></div>
          <p class="small" style="margin:8px 0">${esc(a.desc || '')}</p>
          <div class="row" style="gap:6px;flex-wrap:wrap">
            ${a.status === 'published' ? `<a class="btn sm ghost" href="${esc(pubUrl(a))}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> فتح</a><button class="btn sm ghost" data-bu="${esc(a.id)}" style="color:var(--bad)"><i class="fa-solid fa-eye-slash"></i> إلغاء النشر</button>` : `<button class="btn sm primary" data-bp="${esc(a.id)}"><i class="fa-solid fa-circle-check"></i> اعتماد ونشر</button>`}
            <button class="btn sm" data-bv="${esc(a.id)}"><i class="fa-solid fa-eye"></i> معاينة</button>
            <button class="btn sm" data-be="${esc(a.id)}"><i class="fa-solid fa-pen"></i> تحرير</button>
          </div></div>`).join('') || '<p class="muted">لا مقالات في هذا القسم.</p>'}</div>`;
      const by = id => list(seed).find(a => a.id === id);
      wireMetrics(main, mst, draw);
      $$('[data-bc]', main).forEach(b => b.onclick = () => { cat = b.dataset.bc; draw(); });
      $$('[data-bp]', main).forEach(b => b.onclick = () => publish(by(b.dataset.bp), draw));
      $$('[data-bu]', main).forEach(b => b.onclick = () => unpublish(by(b.dataset.bu), draw));
      $$('[data-bv]', main).forEach(b => b.onclick = () => preview(by(b.dataset.bv)));
      $$('[data-be]', main).forEach(b => b.onclick = () => edit(by(b.dataset.be), draw));
      $('#bnew', main).onclick = () => edit({ id: 'p' + Date.now().toString(36), slug: '', cat: 'trainer', title: '', md: '', status: 'draft' }, draw);
      $('#bnav', main) && ($('#bnav', main).onclick = () => {
        const cur = arr(Store.get('content/nav/list')), base = cur.length ? cur : defaultNav();
        Store.set('content/nav/list', [...base, { id: 'nav-blog', label: 'المدونة', href: '#/blog', vis: true }]); toast('أُضيف رابط «المدونة» إلى القائمة العلوية'); draw();
      });
    };
    draw();
  }
  return { admin, loadSeed, list };
})();

// رابط المدونة داخل التطبيق يحوّل إلى الصفحات الثابتة
Pages.blog = {
  render() { setTimeout(() => location.replace(`${location.href.split('#')[0].split('?')[0].replace(/[^/]*$/, '')}blog/`), 30); return '<div class="wrap empty"><i class="fa-solid fa-spinner fa-spin"></i><h3>جارٍ فتح المدونة…</h3></div>'; }
};
