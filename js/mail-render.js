/* محرّك بناء رسائل البريد من «كتل» (عنوان، نص، صورة، صورة مع نص، زر، إطار، فاصل).
 * يُستخدم في معاينة لوحة الإدارة، وتُولَّد منه نسخة السكربت integrations/google-apps-script/Campaign.gs
 * (python3 tools/build_campaign.py) لتتطابق الرسالة المعاينة مع المرسلة. لا تعتمد هذه الدوال على المتصفح. */

const MAIL_BRAND = { green: '#005430', cream: '#EEF3E5', ink: '#0D2418' };
const mEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mSafeUrl = u => { u = String(u || '').trim(); return /^(https:\/\/[^\s"'<>]+|mailto:[^\s"'<>]+)$/.test(u) ? u : ''; };

// رابط صورة قابل للعرض داخل البريد (Drive وDropbox وOneDrive أو رابط مباشر)
function mailImgUrl(url, w) {
  url = String(url || '').trim();
  if (!/^https:\/\/[^\s"'<>]+$/.test(url)) return '';
  const m = url.match(/\/d\/([\w-]{10,})/) || url.match(/[?&]id=([\w-]{10,})/);
  if (m && /drive\.google|docs\.google|googleusercontent/.test(url)) return 'https://lh3.googleusercontent.com/d/' + m[1] + '=w' + (w || 1000);
  if (/^https:\/\/(www\.)?dropbox\.com\//.test(url)) return url.replace(/^https:\/\/(www\.)?dropbox\.com/, 'https://dl.dropboxusercontent.com').replace(/([?&])dl=\d/, '$1raw=1');
  return url;
}
// رابط تنزيل مباشر لمرفق (Drive أو رابط عام)
function mailFileUrl(url) {
  url = String(url || '').trim();
  const m = url.match(/\/d\/([\w-]{10,})/) || url.match(/[?&]id=([\w-]{10,})/);
  if (m && /drive\.google|docs\.google/.test(url)) return 'https://drive.google.com/uc?export=download&id=' + m[1];
  if (/^https:\/\/(www\.)?dropbox\.com\//.test(url)) return /[?&]dl=\d/.test(url) ? url.replace(/([?&])dl=\d/, '$1dl=1') : url + (url.includes('?') ? '&' : '?') + 'dl=1';
  return url;
}

// استبدال المتغيرات {name} {first} ... في النص الخام
function mailVars(text, vars) { return String(text == null ? '' : text).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] != null ? String(vars[k]) : '')); }

// نص منسّق: **عريض** و[نص الرابط](https://...) وأسطر جديدة
function mailText(text, vars) {
  let s = mEsc(mailVars(text, vars));
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  // وسم ملوّن: [[حصرية للمشتركين]]
  s = s.replace(/\[\[t:(.+?)\]\]/g, '<span style="display:inline-block;background:#DDF3E4;color:#12643A;border:1px solid #A9DDBC;border-radius:999px;padding:1px 10px;font-size:12.5px;font-weight:bold;white-space:nowrap">$1</span>');
  s = s.replace(/\[\[(.+?)\]\]/g, '<span style="display:inline-block;background:#FFF1CC;color:#8A5A00;border:1px solid #F0D38A;border-radius:999px;padding:1px 10px;font-size:12.5px;font-weight:bold;white-space:nowrap">$1</span>');
  s = s.replace(/\[([^\]]+)\]\((https:\/\/[^\s)"']+|mailto:[^\s)"']+)\)/g, (m, t, u) => '<a href="' + u + '" style="color:' + MAIL_BRAND.green + ';font-weight:bold">' + t + '</a>');
  return s.replace(/\n/g, '<br>');
}

const MAIL_ALIGN = { start: 'right', center: 'center', end: 'left' };   // الاتجاه عربي: البداية = اليمين
const MAIL_IMG_W = { full: '100%', mid: '62%', small: '34%' };

function mailBlockHtml(b, vars, o) {
  const al = MAIL_ALIGN[b.align] || 'right';
  const img = (url, w) => { const u = mailImgUrl(url, w || 1000); return u ? '<img src="' + mEsc(u) + '" alt="' + mEsc(b.alt || '') + '" style="display:inline-block;max-width:100%;height:auto;border-radius:14px;border:0">' : ''; };
  switch (b.t) {
    case 'h': return '<h2 style="margin:22px 0 8px;color:' + MAIL_BRAND.green + ';font-size:22px;line-height:1.5;text-align:' + al + '">' + mailText(b.text, vars) + '</h2>';
    case 'p': return '<div style="margin:0 0 14px;font-size:15.5px;line-height:1.95;color:' + MAIL_BRAND.ink + ';text-align:' + al + '">' + mailText(b.text, vars) + '</div>';
    case 'img': {
      const html = img(b.url, b.w === 'small' ? 500 : 1000); if (!html) return '';
      const link = mSafeUrl(b.link), inner = link ? '<a href="' + mEsc(link) + '">' + html + '</a>' : html;
      return '<div style="margin:6px 0 16px;text-align:' + al + '"><div style="display:inline-block;width:' + (MAIL_IMG_W[b.w] || '100%') + ';max-width:100%;text-align:center">' + inner.replace('style="', 'style="width:100%;') + '</div></div>';
    }
    case 'imgtext': {
      const html = img(b.url, 600); if (!html) return '';
      const cellImg = '<td width="38%" valign="top" style="padding:0 0 0 14px">' + html.replace('style="', 'style="width:100%;') + '</td>';
      const cellTxt = '<td valign="top" style="padding:0 14px;font-size:15.5px;line-height:1.95;color:' + MAIL_BRAND.ink + ';text-align:right">' + mailText(b.text, vars) + '</td>';
      // dir=rtl: الخلية الأولى على اليمين
      return '<table role="presentation" width="100%" dir="rtl" style="margin:6px 0 16px;border-collapse:collapse"><tr>' + (b.side === 'end' ? cellTxt + cellImg : cellImg + cellTxt) + '</tr></table>';
    }
    case 'btn': {
      const u = mSafeUrl(mailVars(b.url, vars)); if (!u) return '';
      return '<div style="margin:18px 0;text-align:' + al + '"><a href="' + mEsc(u) + '" style="display:inline-block;background:' + MAIL_BRAND.green + ';color:' + MAIL_BRAND.cream + ';padding:13px 30px;border-radius:999px;text-decoration:none;font-weight:bold;font-size:15.5px">' + mEsc(mailVars(b.text || 'افتح الرابط', vars)) + '</a></div>';
    }
    case 'box': return '<div style="margin:14px 0;padding:16px 20px;background:' + MAIL_BRAND.cream + ';border-right:5px solid ' + MAIL_BRAND.green + ';border-radius:12px;font-size:15px;line-height:1.9;color:' + MAIL_BRAND.ink + ';text-align:right">' + mailText(b.text, vars) + '</div>';
    case 'stat': return '<div style="margin:14px 0;padding:18px 22px;background:' + MAIL_BRAND.cream + ';border-radius:16px;text-align:center"><div style="font-size:44px;font-weight:bold;color:' + MAIL_BRAND.green + ';line-height:1.25">' + mEsc(mailVars(b.num, vars)) + '</div><div style="font-size:16px;font-weight:bold;color:' + MAIL_BRAND.ink + ';line-height:1.7;margin-top:2px">' + mailText(b.text, vars) + '</div>' + (b.note ? '<div style="font-size:13px;line-height:1.8;color:#3A5244;margin-top:6px">' + mailText(b.note, vars) + '</div>' : '') + '</div>';
    case 'price': {
      // لوحة الرسوم والمزايا (بهوية قسم «انضم كمدرب»): خلفية خضراء صريحة (bgcolor) على كل خلية حتى لا يقلب Gmail في الوضع الداكن ألوان النص
      const GOLD = '#C9A24B', BG = '#005430', u = mSafeUrl(mailVars(b.url, vars));
      const bg = 'bgcolor="' + BG + '" style="background-color:' + BG + ';';
      const li = (b.items || []).map(i => '<tr><td width="22" valign="top" ' + bg + 'padding:5px 0 5px 8px;color:' + GOLD + ';font-size:15px;line-height:1.7">&#10004;</td><td valign="top" ' + bg + 'padding:5px 0;font-size:14.5px;line-height:1.8;color:#EEF3E5;text-align:right"><font color="#EEF3E5">' + mEsc(mailVars(i.t, vars)) + '</font>' + (i.tag ? ' <span style="display:inline-block;padding:1px 9px;border-radius:999px;font-size:11.5px;font-weight:bold;line-height:1.7;' + (i.tone === 'g' ? 'background:#DDF3E4;color:#12643A;border:1px solid #A9DDBC' : 'background:#FFF1CC;color:#8A5A00;border:1px solid #F0D38A') + '">' + mEsc(i.tag) + '</span>' : '') + '</td></tr>').join('');
      const im = mailImgUrl(b.img, 800);
      const inner =
        (b.ribbon ? '<div style="display:inline-block;background:' + GOLD + ';color:#00391F;font-weight:bold;font-size:13px;padding:5px 16px;border-radius:999px;margin-bottom:12px">&#127873; ' + mEsc(mailVars(b.ribbon, vars)) + '</div>' : '') +
        (b.offer ? '<div style="margin:0 0 10px"><span style="display:inline-block;background:#E4C77A;background-image:linear-gradient(135deg,#F3DE9B,#C9A24B);color:#3A2A00;font-weight:bold;font-size:14px;padding:5px 18px;border-radius:999px;border:1px solid #B8903A">&#128081; ' + mEsc(mailVars(b.offer, vars)) + '</span></div>' : '') +
        (im ? '<div style="margin:4px 0 16px"><img src="' + mEsc(im) + '" alt="' + mEsc(b.alt || 'نموذج بطاقة مدرب') + '" style="display:inline-block;width:100%;max-width:380px;height:auto;border-radius:16px;border:3px solid #6E9A7F"></div>' : '') +
        '<div style="font-size:52px;font-weight:bold;line-height:1.2;color:#FFFFFF"><font color="#FFFFFF">' + mEsc(mailVars(b.num, vars)) + '</font> <span style="font-size:17px;color:#E4C77A;font-weight:bold"><font color="#E4C77A">' + mEsc(mailVars(b.unit, vars)) + '</font></span></div>' +
        (b.note ? '<div style="margin:8px 0 2px"><span style="display:inline-block;padding:3px 14px;border-radius:999px;background:#2E7A55;border:1px solid #6E9A7F;font-size:13px;color:#EEF3E5"><font color="#EEF3E5">&#8734; ' + mEsc(mailVars(b.note, vars)) + '</font></span></div>' : '') +
        (b.per ? '<div style="font-size:13px;line-height:1.8;color:#E4C77A;margin:6px 0 0"><font color="#E4C77A">' + mEsc(mailVars(b.per, vars)) + '</font></div>' : '') +
        (li ? '<table role="presentation" width="100%" dir="rtl" ' + bg + 'border-collapse:collapse;margin:16px 0 6px">' + li + '</table>' : '') +
        (u ? '<div style="margin:16px 0 0"><a href="' + mEsc(u) + '" style="display:inline-block;background:' + GOLD + ';color:#00391F;padding:13px 32px;border-radius:999px;text-decoration:none;font-weight:bold;font-size:16px">' + mEsc(mailVars(b.text, vars)) + '</a></div>' : '');
      return '<table role="presentation" width="100%" ' + bg + 'margin:22px 0;border-collapse:separate;border-radius:24px"><tr><td align="center" ' + bg + 'padding:26px 22px;border-radius:24px;text-align:center;color:#EEF3E5">' + inner + '</td></tr></table>';
    }
    case 'hr': return '<hr style="border:0;border-top:1px solid #DCE6D2;margin:20px 0">';
    default: return '';
  }
}

/* وسم روابط الموقع في الرسالة بـUTM (المصدر email والحملة والرابط) ليحسبها الموقع، وإلحاق بكسل الفتح عند توفره.
 * معرّف الحملة campaign من doc.campaign أو o.campaign (أحرف إنجليزية صغيرة وأرقام وشرطة فقط، 3 إلى 40)، مثل monthly-tr-2026-11 وdaily-2026-12-01.
 * بلا campaign لا يُعدَّل شيء. البكسل (o.pixel = رابط تطبيق Apps Script) يُلحق للنسخ النهائية فقط لا للمعاينة حتى لا تُحسب معاينات الإدارة فتحاً. */
function mailCampaignId(c) { return String(c || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 40); }
function mailLinkKind(base, hash, site) {
  if (/#\/login/.test(hash)) return 'login'; if (/#\/join/.test(hash)) return 'join'; if (/#\/status/.test(hash)) return 'status'; if (/#\/news/.test(hash)) return 'news';
  if (/#\/request/.test(hash)) return 'request'; if (/#\/monthly/.test(hash) || /\/monthly\/?(\?|$)/.test(base)) return 'monthly'; if (/\/t\//.test(base) || /#\/t\//.test(hash)) return 'profile';
  return (!hash || hash === '#/') && base.replace(/\?.*$/, '') === site ? 'site' : 'other';
}
function mailTrack(html, campaign, o) {
  o = o || {}; const camp = mailCampaignId(campaign || o.campaign); if (!camp || !html) return html;
  const site = o.site || 'https://sauditrainers.sa/';
  html = html.replace(/href="([^"]+)"/g, (m, raw) => {
    const u = raw.replace(/&amp;/g, '&');
    if (u.indexOf(site) !== 0 || /#\/unsubscribe/.test(u) || /utm_source=/.test(u)) return m;
    const h = u.indexOf('#'), base = h < 0 ? u : u.slice(0, h), hash = h < 0 ? '' : u.slice(h);
    const q = 'utm_source=email&utm_medium=newsletter&utm_campaign=' + camp + '&utm_content=' + mailLinkKind(base, hash, site);
    return 'href="' + (base + (base.indexOf('?') < 0 ? '?' : '&') + q + hash).replace(/&/g, '&amp;') + '"';
  });
  if (o.pixel && /^https:\/\/script\.google\.com\//.test(o.pixel)) {
    const px = '<img src="' + (o.pixel + (o.pixel.indexOf('?') < 0 ? '?' : '&') + 'a=o&c=' + camp).replace(/&/g, '&amp;') + '" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;opacity:0">';
    html = html.replace(/<\/div>\s*$/, px + '</div>');
  }
  return html;
}

// الرسالة الكاملة: شريط الشعار + المحتوى + تذييل المنصة وسطر إلغاء الاستلام
function mailHtml(doc, vars, o) {
  o = o || {};
  const site = o.site || 'https://sauditrainers.sa/', assets = o.assets || site, from = o.fromName || 'منصة مدرّبون سعوديّون';
  const body = (doc.blocks || []).map(b => mailBlockHtml(b, vars, o)).join('');
  const out = '<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;background:#F4F7EF;padding:22px 10px">' +
    '<div style="max-width:620px;margin:auto;background:#fff;border-radius:20px;overflow:hidden;border:1px solid #DCE6D2">' +
    '<div style="background:' + MAIL_BRAND.green + ';padding:22px;text-align:center"><img src="' + mEsc(assets) + 'assets/logo-cream.png" alt="مدرّبون سعوديّون" height="58" style="height:58px"></div>' +
    '<div style="padding:26px 28px 10px;color:' + MAIL_BRAND.ink + '">' + body + '</div>' +
    '<div style="background:' + MAIL_BRAND.cream + ';padding:16px 20px;text-align:center;font-size:12.5px;line-height:1.9;color:#3A5244">' +
    '<b>' + mEsc(from) + '</b> · <a href="' + mEsc(site) + '" style="color:' + MAIL_BRAND.green + ';text-decoration:none">' + mEsc(site.replace(/^https?:\/\//, '').replace(/\/$/, '')) + '</a><br>' +
    '<div style="margin-top:10px"><a href="' + mEsc(site) + '#/unsubscribe" style="display:inline-block;padding:6px 18px;border:1px solid ' + MAIL_BRAND.green + ';border-radius:999px;color:' + MAIL_BRAND.green + ';text-decoration:none;font-weight:bold;font-size:12.5px">إلغاء الاشتراك من الرسائل الدورية</a></div></div>' +
    '</div></div>';
  return mailTrack(out, doc.campaign || o.campaign, o);
}

// نسخة نصية بديلة (لعملاء البريد الذين لا يعرضون HTML)
function mailPlain(doc, vars) {
  return (doc.blocks || []).map(b => {
    if (b.t === 'hr') return '----';
    if (b.t === 'btn') return mailVars(b.text, vars) + ': ' + mailVars(b.url, vars);
    if (b.t === 'img') return b.link ? b.link : '';
    if (b.t === 'price') return mailVars(b.num, vars) + ' ' + mailVars(b.unit, vars) + (b.note ? ' - ' + mailVars(b.note, vars) : '') + (b.per ? '\n' + mailVars(b.per, vars) : '') + '\n' + (b.items || []).map(i => '- ' + mailVars(i.t, vars) + (i.tag ? ' [' + i.tag + ']' : '')).join('\n') + (b.url ? '\n' + mailVars(b.text, vars) + ': ' + mailVars(b.url, vars) : '');
    if (b.t === 'stat') { const pt = x => mailVars(x, vars).replace(/\*\*(.+?)\*\*/g, '$1'); return pt(b.num) + ' - ' + pt(b.text) + (b.note ? '\n' + pt(b.note) : ''); }
    return mailVars(b.text, vars).replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[\[(?:t:)?(.+?)\]\]/g, '[$1]').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');
  }).filter(Boolean).join('\n\n');
}
