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

  async function admin(main) {
    main.innerHTML = '<div class="dash-h"><h2>المدونة</h2></div><p class="muted"><i class="fa-solid fa-spinner fa-spin"></i> جارٍ تحميل المقالات…</p>';
    const seed = await loadSeed();
    let cat = '';
    const draw = () => {
      const all = list(seed), shown = all.filter(a => !cat || a.cat === cat), pub = all.filter(a => a.status === 'published').length;
      const navHas = arr(Store.get('content/nav/list')).some(x => x && x.href === '#/blog');
      main.innerHTML = `<div class="dash-h"><h2>المدونة</h2><div class="row" style="gap:8px">${pub ? `<a class="btn sm ghost" href="${esc(siteBase())}blog/" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> صفحة المدونة</a>` : ''}<button class="btn sm" id="bnew"><i class="fa-solid fa-plus"></i> مقال جديد</button></div></div>
        <div class="banner info"><i class="fa-solid fa-circle-info"></i><span>مقالات مكتوبة للتسويق بالمحتوى ومهيأة لمحركات البحث. راجع المقال ثم اضغط <b>اعتماد ونشر</b>: تُبنى له صفحة ثابتة على <span dir="ltr">/blog/</span> بعنوانه ووصفه وبياناته المنظمة، وتُضاف لخريطة الموقع. المنشور: <b class="num">${pub}</b> من <b class="num">${all.length}</b>.</span></div>
        ${pub && !navHas ? '<div class="banner warn" style="margin-top:8px"><i class="fa-solid fa-link"></i><span>رابط «المدونة» غير موجود في القائمة العلوية للموقع. <button class="btn sm" id="bnav">إضافته الآن</button></span></div>' : ''}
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
