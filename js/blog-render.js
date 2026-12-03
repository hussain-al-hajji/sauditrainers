/* مدونة المنصة: محوّل نص المقال (Markdown مبسّط) إلى HTML، وقالب الصفحات الثابتة blog/<slug>/ وفهرس blog/.
 * ملف واحد يعمل في المتصفح (معاينة الإدارة) وفي Node (tools/blog/build.js) حتى تطابق المعاينة ما يُنشر حرفياً.
 * صيغة النص: ## عنوان قسم · ### عنوان فرعي · - قائمة · 1. خطوات · | جدول | · > تنبيه · **عريض** · [نص](رابط)
 * قسم «## أسئلة شائعة» تُستخرج أسئلته (### السؤال ثم الجواب) إلى بيانات FAQPage المنظمة. */
(function (root) {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CATS = { trainer: 'للمدربين', org: 'للجهات التدريبية', season: 'مواسم التدريب' };
  const FAQ_RE = /^(أسئلة شائعة|أسئلة متكررة|الأسئلة الشائعة)$/;
  const okUrl = u => /^(https:\/\/|\/|#\/)[^\s"'<>]*$/.test(u);
  const strip = s => String(s || '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

  // سطر مضمّن: **عريض** و[نص](رابط) فقط، وكل ما عداه نص مُهرَّب
  function inl(s, site) {
    let out = '', i = 0; const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g; let m;
    while ((m = re.exec(s))) {
      out += esc(s.slice(i, m.index));
      if (m[1] != null) out += `<strong>${esc(m[1])}</strong>`;
      else {
        let u = m[3]; if (site && /^#\//.test(u)) u = site + u; if (site && /^\/(?!\/)/.test(u)) u = site + u.slice(1);
        out += okUrl(u) || /^https:/.test(u) ? `<a href="${esc(u)}"${/^https:/.test(u) && !(site && u.startsWith(site)) ? ' target="_blank" rel="noopener"' : ''}>${esc(m[2])}</a>` : esc(m[2]);
      }
      i = re.lastIndex;
    }
    return out + esc(s.slice(i));
  }
  const slugId = (t, n) => 'h' + n;

  function blocks(md) {
    const out = [];
    String(md || '').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.replace(/^\n+|\n+$/g, '')).filter(b => b.trim()).forEach(b => {
      const ls = b.split('\n'), f = ls[0].trim();
      const head = /^(#{2,3})\s+(.+)$/.exec(f);
      if (head) { out.push({ t: head[1].length === 2 ? 'h2' : 'h3', text: head[2].trim() }); const rest = ls.slice(1).join('\n').trim(); if (rest) out.push(...blocks(rest)); return; }
      if (ls.every(l => /^\s*-\s+/.test(l))) return out.push({ t: 'ul', items: ls.map(l => l.replace(/^\s*-\s+/, '')) });
      if (ls.every(l => /^\s*\d+[.)]\s+/.test(l))) return out.push({ t: 'ol', items: ls.map(l => l.replace(/^\s*\d+[.)]\s+/, '')) });
      if (ls.every(l => /^\s*\|/.test(l))) return out.push({ t: 'table', rows: ls.filter(l => !/^\s*\|[\s:|-]+\|\s*$/.test(l)).map(l => l.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim())) });
      if (/^>\s*/.test(f)) return out.push({ t: 'tip', text: ls.map(l => l.replace(/^>\s*/, '')).join(' ') });
      out.push({ t: 'p', text: ls.map(l => l.trim()).join(' ') });
    });
    return out;
  }

  function html(md, site) {
    let n = 0;
    return blocks(md).map(b => {
      switch (b.t) {
        case 'h2': return `<h2 id="${slugId(b.text, ++n)}">${inl(b.text, site)}</h2>`;
        case 'h3': return `<h3>${inl(b.text, site)}</h3>`;
        case 'ul': return `<ul>${b.items.map(x => `<li>${inl(x, site)}</li>`).join('')}</ul>`;
        case 'ol': return `<ol>${b.items.map(x => `<li>${inl(x, site)}</li>`).join('')}</ol>`;
        case 'tip': return `<aside class="blg-tip">${inl(b.text, site)}</aside>`;
        case 'table': { const [h, ...r] = b.rows; return `<div class="blg-tw"><table><thead><tr>${h.map(c => `<th>${inl(c, site)}</th>`).join('')}</tr></thead><tbody>${r.map(row => `<tr>${row.map(c => `<td>${inl(c, site)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }
        default: return `<p>${inl(b.text, site)}</p>`;
      }
    }).join('\n');
  }
  const toc = md => blocks(md).filter(b => b.t === 'h2').map((b, i) => ({ id: 'h' + (i + 1), text: strip(b.text) }));
  function faq(md) {
    const bs = blocks(md), out = []; let on = false, q = null;
    bs.forEach(b => {
      if (b.t === 'h2') { on = FAQ_RE.test(strip(b.text)); q = null; return; }
      if (!on) return;
      if (b.t === 'h3') { q = { q: strip(b.text), a: '' }; out.push(q); return; }
      if (q && (b.t === 'p' || b.t === 'tip')) q.a += (q.a ? ' ' : '') + strip(b.text);
    });
    return out.filter(x => x.q && x.a);
  }
  const words = md => strip(String(md || '').replace(/[#>|-]/g, ' ')).split(/\s+/).filter(Boolean).length;
  const minutes = md => Math.max(2, Math.round(words(md) / 180));
  const intro = md => { const p = blocks(md).find(b => b.t === 'p'); return p ? strip(p.text) : ''; };

  /* ---------- الصفحات الثابتة ---------- */
  const fmtDate = ts => new Date(ts).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Riyadh' });
  const iso = ts => new Date(ts).toISOString();
  const shell = ({ site, title, desc, canonical, ogType = 'article', ld, ga, body, ver = '' }) => `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="${ogType}"><meta property="og:site_name" content="مدرّبون سعوديّون"><meta property="og:locale" content="ar_SA">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(site)}assets/og.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#005430">
<link rel="icon" type="image/png" href="${esc(site)}assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@700;800&family=Tajawal:wght@400;500;700&display=swap">
<link rel="stylesheet" href="${esc(site)}vendor/fontawesome/css/all.min.css">
<link rel="stylesheet" href="${esc(site)}css/blog.css${ver ? '?v=' + esc(ver) : ''}">
${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
${ga ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(ga)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(ga)}');</script>` : ''}
</head><body>
<header class="blg-top"><div class="blg-wrap"><a class="blg-logo" href="${esc(site)}" aria-label="مدرّبون سعوديّون - الرئيسية"><img src="${esc(site)}assets/logo-cream.png" alt="مدرّبون سعوديّون" height="38"></a>
<nav><a href="${esc(site)}blog/">المدونة</a><a href="${esc(site)}#/trainers">دليل المدربين</a><a class="blg-cta-s" href="${esc(site)}#/join">سجّل كمدرب</a></nav></div></header>
${body}
<footer class="blg-foot"><div class="blg-wrap"><p>© مدرّبون سعوديّون · المنصة الحصرية للمدربين والمدربات السعوديين</p>
<p><a href="${esc(site)}">الرئيسية</a> · <a href="${esc(site)}blog/">المدونة</a> · <a href="${esc(site)}#/request">اطلب مدرباً</a> · <a href="${esc(site)}#/join">سجّل كمدرب</a> · <a href="${esc(site)}terms.html">الشروط</a></p></div></footer>
</body></html>
`;
  const cta = (a, site) => a.cat === 'org'
    ? `<div class="blg-cta"><b>تبحث عن مدرب سعودي لبرنامج جهتك؟</b><p>صف احتياجك في دقيقة، ونرشّح لك من دليل المنصة من يطابق التخصص والمنطقة وطريقة التقديم.</p><a class="blg-btn" href="${esc(site)}#/request">اطلب مدرباً الآن</a> <a class="blg-btn ghost" href="${esc(site)}#/trainers">تصفّح دليل المدربين</a></div>`
    : `<div class="blg-cta"><b>هل أنت مدرب سعودي؟</b><p>انضم إلى منصة «مدرّبون سعوديّون»: بطاقة وصفحة باسمك، وطلبات تصلك من الجهات مباشرة، وشهر تجربة مجانية فور القبول المبدئي.</p><a class="blg-btn" href="${esc(site)}#/join">سجّل كمدرب سعودي</a></div>`;

  function page(a, { site, ga, related = [], ver } = {}) {
    const url = `${site}blog/${a.slug}/`, d = a.desc || intro(a.md).slice(0, 155), t = toc(a.md), fq = faq(a.md), pub = a.publishedAt || a.updatedAt || Date.now();
    const ld = [
      { '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: d, inLanguage: 'ar', mainEntityOfPage: url, datePublished: iso(pub), dateModified: iso(a.updatedAt || pub), keywords: a.kw || undefined,
        author: { '@type': 'Organization', name: 'مدرّبون سعوديّون', url: site }, publisher: { '@type': 'Organization', name: 'مدرّبون سعوديّون', url: site, logo: { '@type': 'ImageObject', url: `${site}assets/icon-192.png` } } },
      { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'الرئيسية', item: site }, { '@type': 'ListItem', position: 2, name: 'المدونة', item: `${site}blog/` }, { '@type': 'ListItem', position: 3, name: a.title, item: url }] },
      ...(fq.length ? [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: fq.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }] : [])
    ];
    const body = `<main class="blg-wrap blg-art"><nav class="blg-crumbs"><a href="${esc(site)}">الرئيسية</a> / <a href="${esc(site)}blog/">المدونة</a> / <span>${esc(CATS[a.cat] || '')}</span></nav>
<article>
<header class="blg-head"><span class="blg-cat">${esc(CATS[a.cat] || 'مقال')}</span><h1>${esc(a.title)}</h1>
<p class="blg-meta"><time datetime="${iso(pub)}">${esc(fmtDate(pub))}</time> · قراءة ${minutes(a.md)} دقائق</p></header>
<div class="blg-body">
${(() => { const h = html(a.md, site), tc = t.length > 2 ? `<details class="blg-toc" open><summary>محتويات المقال</summary><ol>${t.map(x => `<li><a href="#${x.id}">${esc(x.text)}</a></li>`).join('')}</ol></details>` : '', i = h.indexOf('</p>'); return i > -1 && i < h.indexOf('<h2') ? h.slice(0, i + 4) + '\n' + tc + h.slice(i + 4) : tc + h; })()}
</div>
${cta(a, site)}
</article>
${related.length ? `<section class="blg-rel"><h2>اقرأ أيضاً</h2><ul>${related.map(r => `<li><a href="${esc(site)}blog/${esc(r.slug)}/">${esc(r.title)}</a></li>`).join('')}</ul></section>` : ''}
</main>`;
    return shell({ site, title: `${a.seoTitle || a.title} | مدرّبون سعوديّون`, desc: d, canonical: url, ld, ga, body, ver });
  }

  function index(list, { site, ga, ver } = {}) {
    const url = `${site}blog/`, groups = Object.keys(CATS).map(k => [k, list.filter(a => a.cat === k)]).filter(g => g[1].length);
    const card = a => `<li class="blg-card"><span class="blg-cat">${esc(CATS[a.cat] || '')}</span><h3><a href="${esc(site)}blog/${esc(a.slug)}/">${esc(a.title)}</a></h3><p>${esc(a.desc || intro(a.md).slice(0, 155))}</p><small>قراءة ${minutes(a.md)} دقائق</small></li>`;
    const body = `<main class="blg-wrap"><header class="blg-head blg-idx"><h1>مدونة مدرّبون سعوديّون</h1><p>مقالات عملية في صناعة التدريب: كيف يبني المدرب السعودي حضوره المهني، وكيف تختار الجهات برامجها ومدربيها وتقيس أثرها.</p></header>
${groups.map(([k, ls]) => `<section class="blg-grp"><h2>${esc(CATS[k])}</h2><ul class="blg-cards">${ls.map(card).join('')}</ul></section>`).join('\n')}
</main>`;
    const ld = [{ '@context': 'https://schema.org', '@type': 'Blog', name: 'مدونة مدرّبون سعوديّون', url, inLanguage: 'ar', blogPost: list.map(a => ({ '@type': 'BlogPosting', headline: a.title, url: `${site}blog/${a.slug}/` })) }];
    return shell({ site, title: 'مدونة التدريب | مدرّبون سعوديّون', desc: 'مقالات عملية للمدربين السعوديين وللجهات التدريبية: اعتماد المدرب، تصميم الحقائب، تحديد الاحتياج التدريبي، وقياس أثر التدريب.', canonical: url, ogType: 'website', ld, ga, body, ver });
  }

  // فحص SEO سريع يظهر في الإدارة
  function audit(a) {
    const out = [], tl = strip(a.seoTitle || a.title).length, dl = String(a.desc || '').length, w = words(a.md), kw = String(a.kw || '').trim();
    out.push([tl >= 30 && tl <= 65, `طول العنوان ${tl} حرفاً (المناسب 30 إلى 65)`]);
    out.push([dl >= 110 && dl <= 160, `طول الوصف ${dl} حرفاً (المناسب 110 إلى 160)`]);
    out.push([w >= 450, `عدد الكلمات ${w} (المناسب 450 فأكثر)`]);
    out.push([toc(a.md).length >= 3, `عناوين الأقسام ${toc(a.md).length}`]);
    if (kw) { const nz = x => String(x).replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا'), first = intro(a.md), core = nz(kw).split(/\s+/).filter(x => x.length > 2).slice(0, 2), hay = nz(strip(a.title) + ' ' + first); out.push([core.every(c => hay.includes(c)), `الكلمة المفتاحية «${kw}» في العنوان أو المقدمة`]); }
    out.push([faq(a.md).length > 0, `أسئلة شائعة ${faq(a.md).length}`]);
    out.push([/^[a-z0-9-]{3,60}$/.test(a.slug || ''), `الرابط /blog/${a.slug || '؟'}/`]);
    return out;
  }

  const api = { esc, CATS, blocks, html, toc, faq, words, minutes, intro, page, index, audit, fmtDate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BlogRender = api;
})(typeof window !== 'undefined' ? window : globalThis);
