/* ============================================================
   보험나무 '소식' 만들기 프로그램
   실행: node build_site.js   (추가로 설치할 것은 없습니다)

   content/posts 안의 글(.md)을 읽어 dist 폴더에 홈페이지 전체를 만듭니다.
   원본 파일은 바꾸지 않습니다. dist 폴더만 매번 새로 만듭니다.

   홈페이지 공개 주소는 script.js 맨 위의 SITE_URL 한 곳에만 적습니다.
   비어 있으면 Netlify가 알려 주는 주소(환경변수 URL)를 자동으로 씁니다.
   ============================================================ */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const POSTS = path.join(ROOT, 'content', 'posts');
const DIST = path.join(ROOT, 'dist');
const TODO_URL = '[배포 후 입력]';
const SKIP = new Set(['dist', 'content', 'node_modules', 'build_site.js', 'netlify.toml', 'package.json', 'package-lock.json']);

/* 글과 이어 줄 서비스 페이지: 분류를 먼저 보고, 없으면 제목·요약에서 낱말을 찾습니다 */
const SERVICES = [
  { name: '제안서교육', file: 'proposal.html', words: ['제안서'] },
  { name: '보장분석교육', file: 'coverage.html', words: ['보장분석', '보장 분석'] },
  { name: '상담교육', file: 'consulting.html', words: ['상담', '거절', '화법'] }
];

/* 공개 설정: 실제로 운영할 때 true를 false로 바꾸세요 */
const PRACTICE = true;       /* 연습용 안내를 붙이고 검색에 나오지 않게 합니다 */
const HIDE_CHANNEL = true;   /* 블로그·플레이스 예시 화면과 그 버튼을 뺍니다 */

const warnings = [];
const warn = (m) => warnings.push(m);
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/^﻿/, '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

/* ---------- 공개 주소 ---------- */
const scriptSrc = read('script.js');
const urlLine = scriptSrc.match(/var SITE_URL = '([^']*)'/);
const SITE = ((urlLine && urlLine[1].trim()) || process.env.URL || '').replace(/\/+$/, '');
const abs = (p) => /^https?:/i.test(p) ? p : (SITE ? SITE + '/' : '') + (SITE && p === 'index.html' ? '' : encodeURI(p));

/* ---------- 글 맨 위 정보 읽기 ---------- */
function scalar(raw) {
  let v = raw.trim();
  if (v.startsWith('"')) {
    const m = v.match(/^"((?:[^"\\]|\\.)*)"/);
    if (m) { try { return JSON.parse('"' + m[1] + '"'); } catch (e) { return m[1]; } }
  }
  if (v.startsWith("'")) {
    const m = v.match(/^'((?:[^']|'')*)'/);
    if (m) return m[1].replace(/''/g, "'");
  }
  v = v.replace(/\s+#.*$/, '').trim();
  if (/^\[.*\]$/.test(v)) return scalar(v.slice(1, -1).split(',')[0] || '');
  return v === 'null' || v === '~' ? '' : v;
}

function frontMatter(text) {
  const m = text.match(/^---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!m) return null;
  const data = {};
  const lines = m[1].split('\n');
  for (let i = 0; i < lines.length; i++) {
    const k = lines[i].match(/^([A-Za-z_][\w-]*)\s*:(?:\s+(.*)|\s*)$/);
    if (!k) continue;
    const first = (k[2] || '').trim();
    const more = [];
    while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || /^- /.test(lines[i + 1]) || (/^\s*$/.test(lines[i + 1]) && more.length))) more.push(lines[++i].trim());
    if (/^[>|][+-]?\d*$/.test(first)) data[k[1]] = more.join(' ').trim();
    else if (!first && more.length && more[0].startsWith('- ')) data[k[1]] = scalar(more[0].slice(2));
    else data[k[1]] = scalar([first].concat(more).join(' '));
  }
  return { data, body: text.slice(m[0].length) };
}

/* ---------- 본문(마크다운) → HTML ---------- */
function imagePath(src) {
  let p = String(src || '').trim().replace(/\\/g, '/');
  if (!p) return '';
  if (/^https?:\/\//i.test(p)) return p;
  if (/^[a-z][\w+.-]*:/i.test(p) || p.startsWith('//')) return '';
  try { p = decodeURI(p); } catch (e) { /* 그대로 사용 */ }
  p = path.posix.normalize(p.replace(/^\/+/, '')).replace(/^(\.\.\/)+/, '');
  return p.includes('/') ? p : 'images/' + p;
}
const imageOk = (p) => /^https?:/i.test(p) || (p && fs.existsSync(path.join(ROOT, p)));
const safeLink = (u) => /^(https?:|mailto:|tel:|#|\/|\.|[^:]*$)/i.test(u.trim()) ? u.trim() : '#';

function inline(src, file) {
  const keep = [];
  const hold = (h) => '\u0000' + (keep.push(h) - 1) + '\u0000';
  let s = src.replace(/\u0000/g, '');
  s = s.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, t, c) => hold('<code>' + esc(c.trim()) + '</code>'));
  s = s.replace(/\\([\\`*_{}\[\]()#+\-.!>~|])/g, (_, c) => hold(esc(c)));
  s = s.replace(/<br\s*\/?>/gi, () => hold('<br>'));
  s = s.replace(/!\[([^\]]*)\]\(\s*<?((?:[^()\s<>]|\([^()]*\))+(?: (?!")[^()"<>]*)*)>?(?:\s+"[^"]*")?\s*\)/g, (_, alt, u) => {
    const p = imagePath(u);
    if (!imageOk(p)) { warn(file + ': 본문 사진을 찾지 못해 뺐습니다 (' + u + ')'); return ''; }
    return hold('<img src="' + esc(/^https?:/i.test(p) ? p : encodeURI(p)) + '" alt="' + esc(alt) + '" loading="lazy">');
  });
  s = s.replace(/\[([^\]]+)\]\(\s*<?((?:[^()\s<>]|\([^()]*\))+)>?(?:\s+"[^"]*")?\s*\)/g, (_, t, u) => {
    const link = safeLink(u).replace(/^\/(?!\/)/, '');
    const out = /^https?:/i.test(link) ? ' target="_blank" rel="noopener"' : '';
    return hold('<a href="' + esc(link || 'index.html') + '"' + out + '>') + t + hold('</a>');
  });
  s = s.replace(/<(https?:\/\/[^\s<>]+)>/g, (_, u) => hold('<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a>'));
  s = esc(s);
  s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>').replace(/(^|[^\w])__(?=\S)([\s\S]*?\S)__(?!\w)/g, '$1<strong>$2</strong>');
  s = s.replace(/\*(?=\S)([^*]*?\S)\*/g, '<em>$1</em>').replace(/(^|[^\w])_(?=\S)([^_]*?\S)_(?!\w)/g, '$1<em>$2</em>');
  s = s.replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');
  s = s.replace(/(?: {2,}|\\)\n/g, '<br>\n');
  for (let i = 0; i < 5 && s.includes('\u0000'); i++) s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => keep[n]);
  return s;
}

const LIST = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const RULE = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const FENCE = /^ {0,3}(```+|~~~+)/;
const cells = (l) => l.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));

function markdown(src, file) {
  const ln = src.replace(/\t/g, '    ').split('\n');
  const out = [];
  let i = 0;
  while (i < ln.length) {
    const l = ln[i];
    let m;
    if (!l.trim()) { i++; continue; }
    if ((m = l.match(FENCE))) {
      const code = []; i++;
      while (i < ln.length && !ln[i].trim().startsWith(m[1])) code.push(ln[i++]);
      i++;
      out.push('<pre tabindex="0"><code>' + esc(code.join('\n')) + '</code></pre>');
    } else if ((m = l.match(/^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/))) {
      const h = Math.min(6, Math.max(2, m[1].length)); /* H1은 글 제목 하나만 */
      out.push('<h' + h + '>' + inline(m[2], file) + '</h' + h + '>'); i++;
    } else if (RULE.test(l)) {
      out.push('<hr>'); i++;
    } else if (/^ {0,3}>/.test(l)) {
      const q = [];
      while (i < ln.length && /^ {0,3}>/.test(ln[i])) q.push(ln[i++].replace(/^ {0,3}> ?/, ''));
      out.push('<blockquote>' + markdown(q.join('\n'), file) + '</blockquote>');
    } else if (l.includes('|') && i + 1 < ln.length && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(ln[i + 1]) && ln[i + 1].includes('-') && cells(l).length === cells(ln[i + 1]).length) {
      const head = cells(l); i += 2;
      const rows = [];
      while (i < ln.length && ln[i].includes('|') && ln[i].trim()) rows.push(cells(ln[i++]));
      out.push('<div class="post-table" tabindex="0"><table><thead><tr>' + head.map((c) => '<th scope="col">' + inline(c, file) + '</th>').join('') + '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + head.map((_, n) => '<td>' + inline(r[n] || '', file) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>');
    } else if ((m = l.match(LIST))) {
      const base = m[1].length, num = /\d/.test(m[2]), start = parseInt(m[2], 10), items = [];
      while (i < ln.length) {
        const t = ln[i].match(LIST);
        if (t && t[1].length <= base + 1 && !RULE.test(ln[i])) {
          if (/\d/.test(t[2]) !== num) break;
          items.push([t[3]]); i++;
        } else if (t || /^\s{2,}\S/.test(ln[i])) {
          items[items.length - 1].push(ln[i].slice(Math.min(ln[i].search(/\S/), base + 2))); i++;
        } else if (!ln[i].trim()) {
          let n = i + 1;
          while (n < ln.length && !ln[n].trim()) n++;
          if (n < ln.length && (LIST.test(ln[n]) || /^\s{2,}\S/.test(ln[n])) && !RULE.test(ln[n])) { items[items.length - 1].push(''); i++; } else break;
        } else break;
      }
      const tag = num ? 'ol' : 'ul';
      out.push('<' + tag + (num && start !== 1 ? ' start="' + start + '"' : '') + '>' + items.map((it) => {
        while (it.length && !it[it.length - 1].trim()) it.pop();
        const rest = it.slice(1).join('\n');
        return '<li>' + inline(it[0], file) + (rest.trim() ? markdown(rest, file) : '') + '</li>';
      }).join('') + '</' + tag + '>');
    } else {
      const p = [];
      while (i < ln.length && ln[i].trim() && !(p.length && (FENCE.test(ln[i]) || /^ {0,3}(#{1,6}\s|>)/.test(ln[i]) || RULE.test(ln[i]) || LIST.test(ln[i])))) p.push(ln[i++].replace(/^ +/, ''));
      out.push('<p>' + inline(p.join('\n'), file).trim() + '</p>');
    }
  }
  return out.filter((h) => h !== '<p></p>').join('\n');
}

/* ---------- 글 모두 읽기 ---------- */
function parseDate(v) {
  const m = String(v || '').match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (!m) return '';
  const iso = m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  const d = new Date(iso + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().startsWith(iso) ? iso : '';
}

function loadPosts() {
  if (!fs.existsSync(POSTS)) return [];
  const used = new Set(), titles = new Set(), list = [];
  let drafts = 0;
  for (const file of fs.readdirSync(POSTS).filter((f) => /\.md$/i.test(f)).sort()) {
    const text = fs.readFileSync(path.join(POSTS, file), 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n');
    const fm = frontMatter(text);
    if (!fm || !fm.data.title) { warn(file + ': 맨 위에 title이 없어 건너뛰었습니다'); continue; }
    if (/^(true|yes|on)$/i.test(fm.data.draft || '')) { drafts++; continue; }
    const title = fm.data.title.trim();
    const date = parseDate(fm.data.date);
    if (!date) warn(file + ': date를 읽지 못해 날짜 없이 맨 아래에 넣었습니다 (예: 2026-12-01)');
    if (titles.has(title)) warn(file + ': 같은 제목의 글이 이미 있습니다. 제목을 다르게 해 주세요');
    titles.add(title);
    let slug = file.replace(/\.md$/i, '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '') || 'post';
    const b = slug;
    for (let n = 2; used.has(slug); n++) slug = b + '-' + n;
    used.add(slug);
    let image = imagePath(fm.data.image);
    if (image && !imageOk(image)) { warn(file + ': 대표이미지를 찾지 못했습니다 (' + fm.data.image + ')'); image = ''; }
    let body = fm.body.trim();
    const top = body.match(/^#\s+(.+?)\s*#*\s*(?:\n|$)/);
    if (top && top[1].trim() === title) body = body.slice(top[0].length);
    const html = markdown(body, file);
    const plain = html.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    const summary = (fm.data.summary || '').trim();
    if (!summary) warn(file + ': summary가 없어 본문 앞부분을 검색 설명으로 썼습니다');
    list.push({ title, date, category: (fm.data.category || '').trim(), summary, desc: summary || plain.slice(0, 110) || title, image, html, page: 'news-' + slug + '.html', raw: fm.data.date || '' });
  }
  list.sort((a, b) => b.date.localeCompare(a.date) || String(b.raw).localeCompare(String(a.raw)) || a.title.localeCompare(b.title, 'ko'));
  return Object.assign(list, { drafts });
}

/* ---------- 지금 홈페이지의 틀(머리·메뉴·푸터) 가져오기 ---------- */
function addMenu(html) {
  return html.replace(/(<nav\b[^>]*>)([\s\S]*?)(<\/nav>)/g, (all, open, body, close) => {
    if (/href="news\.html"/.test(body)) return all;
    const link = '<a href="news.html">소식</a>';
    return open + (body.includes('<a href="faq.html"') ? body.replace('<a href="faq.html"', link + '<a href="faq.html"') : body + link) + close;
  });
}
function part(html, re, name) {
  const m = html.match(re);
  if (!m) throw new Error('index.html에서 ' + name + ' 부분을 찾지 못했습니다');
  return m[0];
}
const home = read('index.html');
const NAME = (home.match(/property="og:site_name" content="([^"]+)"/) || [])[1];
if (!NAME) throw new Error('index.html에서 상호(og:site_name)를 찾지 못했습니다');
const HEADER = addMenu(part(home, /<header\b[\s\S]*?<\/header>/, '상단 메뉴').replace(/ aria-current="[^"]*"/g, ''));
const FOOTER = addMenu(part(home, /<footer\b[\s\S]*?<\/footer>/, '푸터'));
const BAR = (home.match(/<div class="bar">.*<\/div>/) || [''])[0];
const ASSETS = (home.match(/<link rel="(?:icon|apple-touch-icon|preconnect|stylesheet)"[^>]*>|<meta name="(?:theme-color|twitter:card)"[^>]*>/g) || []).join('\n');
const crumbs = (list) => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: list.map(([name, page], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(page) })) });
const SCRIPTS = (home.match(/<script src="[^"]+"><\/script>/g) || []).join('\n');

function pageHtml({ title, desc, page, type, ogTitle, image, ld, main, current }) {
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(abs(page))}">
<meta property="og:type" content="${type}"><meta property="og:locale" content="ko_KR"><meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(ogTitle)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(abs(page))}"><meta property="og:image" content="${esc(abs(image || 'images/og.png'))}">
${ASSETS}
<link rel="stylesheet" href="news.css">
<script>document.documentElement.classList.add('js')</script>${(ld || []).map((o) => '\n<script type="application/ld+json">\n' + json(o) + '\n</script>').join('')}
</head>
<body>
<a class="skip" href="#main">본문 바로가기</a>
${HEADER.replace('<a href="news.html"', '<a href="news.html" aria-current="' + current + '"')}

<main id="main">
${main}
</main>

${FOOTER}
${BAR}
${SCRIPTS}
</body>
</html>
`;
}

const dateHtml = (d) => d ? `<time datetime="${d}">${d.replace(/-/g, '.')}</time>` : '';
const metaHtml = (p) => [p.category ? `<span>${esc(p.category)}</span>` : '', dateHtml(p.date)].filter(Boolean).join('<span aria-hidden="true">·</span>');
const imgSrc = (p) => esc(/^https?:/i.test(p) ? p : encodeURI(p));
const EMPTY = '<svg class="news-empty" viewBox="0 0 400 250" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="300" cy="250" r="50"/><circle cx="300" cy="250" r="95"/><circle cx="300" cy="250" r="140"/><circle cx="300" cy="250" r="185"/><circle cx="300" cy="250" r="230"/></g></svg>';

function related(p) {
  return SERVICES.find((s) => p.category === s.name) || SERVICES.find((s) => s.words.some((w) => (p.category + ' ' + p.title + ' ' + p.summary).includes(w)));
}

function listPage(posts) {
  const cards = posts.map((p) => `    <li><a class="news-card" href="${esc(encodeURI(p.page))}">
      <span class="news-thumb">${p.image ? `<img src="${imgSrc(p.image)}" alt="" loading="lazy">` : EMPTY}</span>
      <span class="news-meta">${metaHtml(p)}</span>
      <strong class="news-title">${esc(p.title)}</strong>
      ${p.summary ? `<span class="news-sum">${esc(p.summary)}</span>` : ''}
    </a></li>`).join('\n');
  return pageHtml({
    title: `소식 | 보험설계사 교육 ${NAME}`, desc: `${NAME}의 소식과 글을 최신순으로 모아 보는 곳입니다.`, page: 'news.html', type: 'website', ogTitle: `${NAME} 소식`, current: 'page', ld: [crumbs([['홈', 'index.html'], ['소식', 'news.html']])],
    main: `<section class="sub news-head"><div class="wrap">
  <ol class="crumb"><li><a href="index.html">홈</a></li><li>소식</li></ol>
  <h1>${NAME} 소식</h1>
  <p class="sub__lead">${NAME}에서 전하는 글을 최신순으로 모았습니다.</p>
</div></section>
<section class="sec"><div class="wrap">
${posts.length ? `  <ul class="news-list">\n${cards}\n  </ul>` : '  <p>아직 등록된 글이 없습니다.</p>'}
  <div class="acts"><a class="btn btn-primary" href="contact.html">교육 문의 안내 보기</a><a class="btn btn-line" href="services.html">교육 과정과 가격 확인하기</a></div>
</div></section>`
  });
}

function postPage(p) {
  const s = related(p);
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: p.title };
  if (p.date) ld.datePublished = p.date;
  if (p.summary) ld.description = p.summary;
  if (p.image) ld.image = abs(p.image);
  ld.publisher = { '@type': 'Organization', name: NAME };
  return pageHtml({
    title: `${p.title} | ${NAME} 소식`, desc: p.desc, page: p.page, type: 'article', ogTitle: p.title, image: p.image, ld: [ld, crumbs([['홈', 'index.html'], ['소식', 'news.html'], [p.title, p.page]])], current: 'true',
    main: `<article class="post">
  <header class="post-head"><div class="post-wrap">
    <ol class="crumb"><li><a href="index.html">홈</a></li><li><a href="news.html">소식</a></li><li aria-current="page">${esc(p.title)}</li></ol>
    <p class="news-meta">${metaHtml(p)}</p>
    <h1>${esc(p.title)}</h1>
    ${p.summary ? `<p class="sub__lead">${esc(p.summary)}</p>` : ''}
  </div></header>
  ${p.image ? `<div class="post-wrap"><img class="post-cover" src="${imgSrc(p.image)}" alt="${esc(p.title)} 대표이미지"></div>` : ''}
  <div class="post-wrap post-body">
${p.html}
  </div>
</article>
<section class="sec sec--soft"><div class="wrap">
  <p class="eyebrow">이 글과 관련된 교육</p>
  <h2>${s ? s.name : '교육 과정'}</h2>
  <div class="acts"><a class="btn btn-primary" href="contact.html">${s ? s.name + ' 예약 안내 보기' : '교육 문의 안내 보기'}</a><a class="btn btn-line" href="${s ? s.file : 'services.html'}">${s ? s.name + ' 내용 확인하기' : '교육 과정과 가격 확인하기'}</a></div>
</div></section>
<div class="wrap next"><strong>다른 글도 보고 싶다면</strong><a class="more" href="news.html">소식 목록 보기<span data-ico="arrow"></span></a></div>`
  });
}

/* ---------- 만들기 ---------- */
function copyAll() {
  for (const e of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith('.') || /\.md$/i.test(e.name)) continue;
    fs.cpSync(path.join(ROOT, e.name), path.join(DIST, e.name), { recursive: true });
  }
}
const save = (f, t) => fs.writeFileSync(path.join(DIST, f), t, 'utf8');

function finish() {
  if (HIDE_CHANNEL) fs.rmSync(path.join(DIST, 'channel.html'), { force: true });
  for (const f of fs.readdirSync(DIST).filter((n) => n.endsWith('.html'))) {
    let h = fs.readFileSync(path.join(DIST, f), 'utf8');
    if (HIDE_CHANNEL) h = h.replace(/<a\b[^>]*href="channel\.html#[^"]*"[^>]*>[\s\S]*?<\/a>/g, '');
    h = h.replace(/<div><h2>온라인 채널<\/h2><div class="chs">\s*<\/div><\/div>/g, '').replace(/<section class="sec sec--deep"><div class="wrap">\s*<div class="sec__hd"><p class="eyebrow">온라인 채널<\/p><h2>[^<]*<\/h2><\/div>\s*<div class="chs">\s*<\/div>\s*<\/div><\/section>/g, '').replace(/<div class="acts">\s*<\/div>/g, ''); /* 채널이 없으면 빈 칸도 빼기 */
    if (PRACTICE) {
      h = h.replace('</head>', (h.includes('name="robots"') ? '' : '<meta name="robots" content="noindex">\n') + '<link rel="stylesheet" href="practice.css">\n</head>')
        .replace('<body>', '<body>\n<p class="practice">연습용 홈페이지 · 실제와 다를 수 있습니다</p>');
    }
    save(f, h);
  }
  if (PRACTICE) {
    save('practice.css', [
      '.practice { position: fixed; inset: 0 0 auto; z-index: 60; display: flex; align-items: center; justify-content: center; height: 36px; padding: 0 12px; background: var(--deep); color: var(--bg); font-size: 16px; line-height: 1.3; text-align: center; }',
      'body { padding-top: 36px; }',
      '.hd { top: 36px; }', ''
    ].join('\n'));
    save('_headers', '/*\n  X-Robots-Tag: noindex\n');
  }
}

function main() {
  const posts = loadPosts();
  if (posts.some((p) => fs.existsSync(path.join(ROOT, p.page)))) throw new Error('글 페이지 이름이 원본 페이지와 겹칩니다');
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST);
  copyAll();

  /* 복사본에만: 소식 메뉴 추가, 공개 주소가 있으면 대표 주소를 전체 주소로 */
  for (const f of fs.readdirSync(DIST).filter((n) => n.endsWith('.html'))) {
    let h = addMenu(fs.readFileSync(path.join(DIST, f), 'utf8'));
    if (SITE) h = h.replace(/(<link rel="canonical" href="|property="og:(?:url|image)" content=")([^"]+)/g, (_, a, u) => a + abs(u))
      .replace(/"(item|url)":"([\w-]+\.html)"/g, (_, k, u) => `"${k}":"${abs(u)}"`); /* 구조화 데이터의 주소도 전체 주소로 */
    if (f === '404.html' && SITE) h = h.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<base href="${SITE}/">`); /* 어느 깊이의 주소에서도 디자인이 나오게 */
    save(f, h);
  }
  save('script.js', scriptSrc.replace(/var SITE_URL = '[^']*'/, "var SITE_URL = ''")); /* 주소는 이미 HTML에 넣었음 */

  save('news.html', listPage(posts));
  posts.forEach((p) => save(p.page, postPage(p)));

  const base = SITE || TODO_URL;
  const entry = (p, d) => `  <url><loc>${base}/${esc(encodeURI(p))}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>\n`;
  let map = read('sitemap.xml').split(TODO_URL + '/').join(base + '/');
  if (SITE) map = map.replace(/<!--[\s\S]*?-->\n?/, '');
  const add = entry('news.html', posts.length ? posts[0].date : '') + posts.map((p) => entry(p.page, p.date)).join('');
  save('sitemap.xml', map.replace('</urlset>', () => add + '</urlset>'));

  let robots = read('robots.txt');
  if (SITE) robots = robots.replace(/^#.*\[배포 후 입력\]을.*\r?\n/m, '').replace(/^# *Sitemap:.*$/m, () => `Sitemap: ${SITE}/sitemap.xml`);
  save('robots.txt', robots);

  finish();
  console.log(`완료: 글 ${posts.length}개 공개, 임시저장 ${posts.drafts || 0}개 제외`);
  console.log(`공개 주소: ${SITE || '아직 없음 (script.js의 SITE_URL에 적으면 반영됩니다)'}`);
  warnings.forEach((w) => console.log('확인 필요 - ' + w));
}
main();
