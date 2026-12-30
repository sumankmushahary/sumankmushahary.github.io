// Turns content/ into the finished website in the folder above. Run: node source/build.mjs
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { bridge, figs } from './drawings.mjs';
const read = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const write = (f, t) => fs.writeFileSync(new URL('../' + f, import.meta.url), t);
const cfg = JSON.parse(read('site.config.json'));
const papers = JSON.parse(read('content/papers.json'));
const books = JSON.parse(read('content/books.json'));
const figures = JSON.parse(read('content/figures.json'));
const base = cfg.siteUrl.replace(/\/+$/, '');
const ME = 'Mushahary, S. K.', NAME = 'Suman Kumar Mushahary';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const text = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const clip = (s, n = 158) => s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…';
const drive = u => { const m = u.match(/drive\.google\.com.*?(?:\/d\/|[?&]id=)([\w-]+)/); return m ? `https://lh3.googleusercontent.com/d/${m[1]}` : u; };
for (const f of ['research.html', 'moderate.html', 'papers']) fs.rmSync(new URL('../' + f, import.meta.url), { force: true, recursive: true });
if (new Set(papers.map(p => p.page)).size !== papers.length) throw new Error('two papers share a page address');
for (const d of ['assets']) fs.mkdirSync(new URL('../' + d, import.meta.url), { recursive: true });

const themes = [
  ['fire', 'Safety of structures in natural fire'], ['materials', 'Material properties in fire'],
  ['stability', 'Unified member capacity for any material'], ['fatigue', 'Fatigue strength of modern materials'],
  ['monitoring', 'Service life assessment of railway infrastructure'], ['shear', 'Shear strength of pultruded FRP']];
const themeName = Object.fromEntries(themes);

// Every discussion on the site: id -> title and address
const threads = {};
const discuss = (id, title, href, heading = 'Discussion') => {
  if (!/^[a-z0-9-]{1,100}$/.test(id) || threads[id]) throw new Error('bad or repeated discussion id ' + id);
  threads[id] = { title, href };
  return `<section class="disc" id="discuss-${id}" data-thread="${id}">
<h2 class="disc-h">${heading}</h2>
<div class="disc-app"><p class="disc-note">Comments need JavaScript to load.</p></div>
</section>`;
};

const pages = [];
// Small icons. Each is a real link, so it also works without JavaScript; the label is read out and shown on hover
const ICON = { link: 'M10 14a4 4 0 0 0 5.7 0l3.6-3.6a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3.6 3.6a4 4 0 0 0 5.7 5.7L12 17.7',
  page: 'M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6' };
const icon = (name, href, label, extra = '') => `<a class="ico" href="${href}" aria-label="${esc(label)}" title="${esc(label)}"${extra}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}"/></svg></a>`;
const share = name => base ? icon('link', `${base}/${name}`, 'Copy link to this page', ' data-copy target="_self"') : '';
// Short addresses that open one theme or book, with their own title for link previews
function shortLink(name, title, desc, target, image = 'img/suman-kumar-mushahary.jpg') {
  write(name + '.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | ${NAME}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">${base ? `<meta property="og:image" content="${base}/${image}">
<link rel="canonical" href="${base}/${target.replace(/\.html.*/, '')}">` : ''}
<meta http-equiv="refresh" content="0; url=${target}">
</head><body><p><a href="${target}">${esc(title)}</a></p></body></html>
`);
}
const splitHeader = h => { const i = h.indexOf('</header>') + 9; return [h.slice(0, i), h.slice(i)]; };
function page({ file, title, desc, body, css = [], ld, head = '', nav = '', band = '', cls = '', index = true, image = 'img/suman-kumar-mushahary.jpg', type = 'website' }) {
  const up = file.includes('/') ? '../' : '';
  const url = base && `${base}/${file === 'index.html' ? '' : file.replace('.html', '')}`;   // GitHub Pages serves /paper10 for paper10.html
  const item = (f, t) => `<a href="${up}${f}"${nav === f ? ' aria-current="page"' : ''}>${t}</a>`;
  let html = `<!DOCTYPE html>
<html lang="en"${cfg.look ? ` data-look="${cfg.look}"` : ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${NAME}">
${index ? '' : '<meta name="robots" content="noindex">\n'}${url && index ? `<link rel="canonical" href="${url}">\n<meta property="og:url" content="${url}">\n<meta property="og:image" content="${base}/${image}">\n` : ''}<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:type" content="${type}">
${file === 'index.html' && cfg.searchConsoleToken ? `<meta name="google-site-verification" content="${esc(cfg.searchConsoleToken)}">\n` : ''}${head}${css.map(c => `<link rel="stylesheet" href="${up}assets/${c}.css">\n`).join('')}<link rel="stylesheet" href="${up}assets/site.css">
<link rel="stylesheet" href="${up}assets/look.css">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}${!cfg.preview && cfg.analyticsId ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.analyticsId}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${cfg.analyticsId}');</script>\n` : ''}</head>
<body${cls ? ` class="${cls}"` : ''}>
<div class="sitebar"><nav aria-label="Main">
<a class="brand" href="${up}index.html">${NAME}</a>
<span class="menu">${item('index.html', 'CV')}${item('ideas.html', 'Themes')}${item('books.html', 'Books')}${item('discussions.html', 'Discussions')}</span>
</nav></div>
${band ? `<div class="band">${band}</div>` : ''}
${body}
<script src="${up}assets/config.js"></script>
<script src="${up}assets/site.js"></script>
${file === 'index.html' ? '<script src="assets/banner.js"></script>\n' : ''}<script type="module" src="${up}assets/comments.js"></script>
</body>
</html>
`;
  // Links to other websites open in a new tab
  html = html.replace(/<a (?=[^>]*href="https?:)(?![^>]*target=)/g, '<a target="_blank" rel="noopener" ');
  write(file, html);
  if (index) pages.push(url);
}

// ---------- papers ----------
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const accKey = a => { if (!a) return 0; const [d, m, y] = a.split('/'); return y * 10000 + (MON.indexOf(m) + 1) * 100 + +d; };
const authorsHTML = p => esc(p.authors).replace(ME, `<strong>${ME}</strong>`);
const authorList = p => p.authors.split(/(?<=\.),\s+/);
let pubs = '';
for (const section of [...new Set(papers.map(p => p.type))]) {
  const list = papers.filter(p => p.type === section).sort((a, b) => b.year - a.year || accKey(b.acc) - accKey(a.acc));
  const qc = {}; list.forEach(p => { if (p.q) qc[p.q] = (qc[p.q] || 0) + 1; });
  const qs = Object.keys(qc).sort().map(k => `${qc[k]} ${k}`).join(', ');
  pubs += `<h3>${section} <small>(${list.length}${qs ? ' · ' + qs : ''})</small></h3>`;
  let n = list.length, year = null;
  for (const p of list) {
    if (p.year !== year) { pubs += `${year ? '</ol>' : ''}<h4>${p.year}</h4><ol reversed start="${n}">`; year = p.year; }
    n--;
    pubs += `\n<li>${authorsHTML(p)} (${p.year}). <a class="title" href="${p.page}.html">${esc(p.title)}.</a> <span class="venue">${esc(p.venue)}</span>${p.details ? ', ' + esc(p.details) : ''}.`
      + (p.q ? `<span class="tag">${p.q}</span>` : '') + (p.status ? ` <span class="status">(${esc(p.status)})</span>` : '')
      + (p.acc ? `<br><span class="acc">Accepted on: ${esc(p.acc)}</span>` : '') + (p.note ? `<br><span class="status">★ ${esc(p.note)}</span>` : '')
      + `<div class="links">${p.doi ? `<a href="https://doi.org/${esc(p.doi)}">DOI</a>` : ''}${p.pdf ? `<a class="pdf" href="${esc(p.pdf)}">PDF</a>` : ''}<a href="${p.page}.html#discuss-paper-${p.slug}">Discuss</a></div></li>`;
  }
  pubs += '</ol>';
}

for (const p of papers) {
  const kind = { 'Journal Articles': 'Journal article', 'Conference Papers': 'Conference paper', 'Book Chapters': 'Book chapter' }[p.type];
  const meta = (n, v) => v ? `<meta name="${n}" content="${esc(v)}">\n` : '';
  const pp = (p.details || '').match(/pp\. (\d+)–(\d+)/), vol = (p.details || '').match(/Vol\. (\d+)/), iss = (p.details || '').match(/\d\((\d+)\),|Issue (\d+)/);
  const venueTag = { 'Journal Articles': 'citation_journal_title', 'Conference Papers': 'citation_conference_title', 'Book Chapters': 'citation_inbook_title' }[p.type];
  page({
    file: `${p.page}.html`, title: `${p.title} (${p.year}) | S. K. Mushahary`, type: 'article',
    desc: clip(p.about ? text(p.about) : `${kind} by ${p.authors} (${p.year}), ${p.venue}. Details, links and discussion.`),
    head: meta('citation_title', p.title) + authorList(p).map(a => meta('citation_author', a)).join('') + meta('citation_publication_date', p.year)
      + meta(venueTag, p.venue) + meta('citation_volume', vol?.[1]) + meta('citation_issue', iss?.[1] || iss?.[2]) + meta('citation_firstpage', pp?.[1]) + meta('citation_lastpage', pp?.[2]) + meta('citation_doi', p.doi),
    ld: { '@context': 'https://schema.org', '@type': p.type === 'Book Chapters' ? 'Chapter' : 'ScholarlyArticle', headline: p.title, name: p.title, datePublished: String(p.year),
      author: authorList(p).map(a => ({ '@type': 'Person', name: a })), isPartOf: { '@type': p.type === 'Journal Articles' ? 'Periodical' : 'CreativeWork', name: p.venue }, ...(p.doi && { sameAs: 'https://doi.org/' + p.doi }) },
    band: `<div class="in long"><p class="crumb"><a href="index.html#publications">Publications</a>${share(p.page)}</p>
<h1>${esc(p.title)}</h1>
<p class="p-auth">${authorsHTML(p)}</p>
<p class="p-venue"><i>${esc(p.venue)}</i>${p.details ? ', ' + esc(p.details) : ''} (${p.year})</p>
<p class="p-meta">${[kind, p.q, p.status, p.acc && 'Accepted on ' + p.acc].filter(Boolean).map(esc).join(' · ')}</p>
${p.note ? `<p class="p-note">★ ${esc(p.note)}</p>` : ''}
${p.doi || p.pdf ? `<p class="p-links">${p.doi ? `<a href="https://doi.org/${esc(p.doi)}">Read at the publisher (DOI)</a>` : ''}${p.pdf ? `<a href="${esc(p.pdf)}">PDF</a>` : ''}</p>` : ''}</div>`,
    body: `<main class="paper split">
<div class="tell">
${p.about ? `<h2>About this work</h2>\n${p.about}` : ''}
${p.theme ? `<p>Part of the theme${p.alsoTheme ? 's' : ''} ${[p.theme, p.alsoTheme].filter(Boolean).map(x => `<a href="ideas.html#${x}">${themeName[x]}</a>`).join(' and ')}.</p>` : ''}
${p.about || p.theme ? '' : '<p>Details and links are above. Questions about this work are welcome here.</p>\n'}</div>
${discuss('paper-' + p.slug, p.title, `${p.page}.html`, 'Discuss this paper')}
</main>`
  });
}

// ---------- home ----------
const [homeHead, homeRest] = splitHeader(read('content/home.html'));
const ideasSrc = read('content/ideas.html');
const problem = id => ideasSrc.slice(ideasSrc.indexOf(`id="${id}"`)).match(/<small>(.*?)<\/small>/)[1];
page({
  file: 'index.html', nav: 'index.html', css: ['profile'], type: 'profile',
  title: `${NAME}, PhD | CV, Structural Engineer and Researcher`,
  desc: 'Dr Suman Kumar Mushahary, structural engineer and researcher in steel structures, fire, fatigue, stability and bridge health monitoring. Publications, talks and books.',
  ld: { '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { '@type': 'Person', name: NAME, honorificSuffix: 'PhD', alternateName: ['Suman K. Mushahary', 'S. K. Mushahary', 'Suman M'],
    jobTitle: 'Director', worksFor: { '@type': 'Organization', name: 'August Consulting Engineers' }, ...(base && { url: base + '/', image: base + '/img/suman-kumar-mushahary.jpg' }),
    alumniOf: ['Indian Institute of Technology Madras', 'Indian Institute of Technology Guwahati'].map(name => ({ '@type': 'CollegeOrUniversity', name })),
    knowsAbout: ['Steel structures', 'Structures in fire', 'Fatigue life assessment', 'Structural stability', 'Structural health monitoring'],
    sameAs: ['https://orcid.org/0000-0001-7749-2865', 'https://scholar.google.com/citations?user=LPNoczYAAAAJ', 'https://www.linkedin.com/in/suman-mushahary-85125437/'] } },
  cls: 'home', band: homeHead + bridge(),
  body: `<div class="wrap home-grid">
<details class="side" open><summary><h2>Research themes</h2></summary><ul>${themes.map(([id]) => `<li><a href="ideas.html#${id}"><b>${themeName[id]}</b>${figs[id]()}</a></li>`).join('')}</ul><p><a class="more" href="ideas.html">See all research themes →</a></p></details>
<div class="cv-col">
` + homeRest.replace('{{PUBS}}', () => pubs)
    .replace('{{BOOKS}}', () => books.map(b => `<div class="row"><div class="yr">${esc(b.status || b.meta.match(/\d{4}/)[0])}</div><div>
<div class="what"><a class="title" href="books.html#${b.slug}">${esc(b.title)}</a></div>
<div class="where">${esc(b.subtitle)}</div>
<div class="desc">${esc(b.kind)}. By ${esc(b.by)}.</div></div></div>`).join('\n'))
    .replace(/<details class="box" name="sec"( open)?>\s*<summary>([^<]+)/g, (m, o, t) => m.replace('<details', `<details id="${t.trim().toLowerCase().replace(/\W+/g, '-')}"`)) + '</div></div>'
});

// ---------- research ----------
let k = 0, now = '';
const used = new Set();
page({
  file: 'ideas.html', nav: 'ideas.html', css: ['research'],
  title: `Research themes: fire, member capacity, fatigue, railway bridges, FRP | ${NAME}`,
  desc: 'Research themes and what each paper tries to answer: structures in natural fire, steel properties in fire, member capacity, fatigue, railway bridge life and pultruded FRP.',
  band: splitHeader(ideasSrc)[0],
  body: `<div class="wrap tp">\n<nav class="theme-nav" aria-label="Themes">${themes.map(([id, name]) => `<a href="#${id}">${name}</a>`).join('')}</nav>\n<div>` + splitHeader(ideasSrc)[1]
    .replace(/<details id="(\w+)" class="box"|(<h3>How the question arose)(?=<\/h3>)|{{DRAW}}/g, (m, id, h) => { if (id) { now = id; return m; } if (h) return h + share(now); return `<figure class="draw">${figs[now]()}<figcaption>Schematic, not test data.</figcaption></figure>`; })
    .replace(/((?:{{PAPER:[\w-]+}})+)/g, m => [...m.matchAll(/PAPER:([\w-]+)/g)].map(([, s]) => { const p = papers.find(x => x.slug === s); if (!p) throw new Error('no paper ' + s); used.add(s); return `<p class="cite"><span><a href="${p.page}.html"><i>${esc(p.venue)}</i>, ${p.year}</a></span>${icon('page', p.page + '.html', 'Open the paper: ' + p.title)}</p>`; }).join(''))
    .replace('{{COLUMN}}', () => `<figure class="draw">${figs.column()}<figcaption>Schematic, not test data.</figcaption></figure>`)
    .replace(/{{FIGS:(\w+)}}/g, (_, key) => figures[key].length ? `<div class="figs">${figures[key].map(f => `<figure><img src="${esc(drive(f.src))}" alt="${esc(f.caption)}" loading="lazy"><figcaption>${esc(f.caption)}</figcaption></figure>`).join('')}</div>` : '')
    .replace(/{{DISCUSS}}/g, () => { const [id, name] = themes[k++]; shortLink(id, name, text(problem(id)), `ideas.html#${id}`); return discuss('idea-' + id, name, `ideas.html#${id}`, 'Discuss this theme'); }) + '</div></div>'
});

for (const p of papers) if (p.theme && !used.has(p.slug)) throw new Error('not shown under any theme: ' + p.slug);
shortLink('design', 'Design and Retrofitting', 'Consulting practice, August Consulting Engineers', 'index.html#design-and-retrofitting');

// ---------- books ----------
const bookGroups = [...new Set(books.map(b => b.group))];
page({
  file: 'books.html', nav: 'books.html', css: ['books'], image: 'img/curse-of-competence-cover.jpg',
  title: 'Books by Suman M, PhD: Curse of Competence and CFST Columns handbook',
  desc: 'Curse of Competence, a novel by Suman M, PhD, and a design handbook on concrete filled steel tube (CFST) columns to IS 11384:2022. Read about them and join the discussion.',
  ld: { '@context': 'https://schema.org', '@graph': books.filter(b => !b.status).map(b => ({ '@type': 'Book', name: b.title, alternativeHeadline: b.subtitle, author: { '@type': 'Person', name: NAME, alternateName: b.by }, sameAs: b.links.map(l => l.url) })) },
  cls: 'books', band: '<header><h1>Books</h1><p>Fiction and technical writing.</p></header>',
  body: `<div class="wrap">
<div class="layout">
<nav class="tabs" aria-label="Books">${bookGroups.map(g => `<div class="grp">${esc(g)}</div>` + books.filter(b => b.group === g).map(b =>
    `<a class="tab" href="#${b.slug}">${b.cover ? `<img class="mini" src="${esc(drive(b.cover))}" alt="">` : '<span class="mini">BOOK</span>'}<span class="t">${esc(b.title)}<span class="s">${esc(b.status || b.kind)}</span></span></a>`).join('')).join('')}</nav>
<main>${books.map(b => `<article class="panel" id="${b.slug}">
<div class="book"><div class="cv">${b.cover ? `<img class="cover" src="${esc(drive(b.cover))}" alt="${esc(b.title)} cover">` : `<div class="cover ph">${esc(b.title)}<small>${esc(b.subtitle)}</small></div>`}</div>
<div><div class="kind">${esc(b.kind)}${share(b.short)}</div><h2>${esc(b.title)}</h2><div class="sub">${esc(b.subtitle)}</div><div class="by">${esc(b.by)}</div>
${b.status ? `<span class="status">${esc(b.status)}</span>` : ''}${b.meta ? `<div class="meta">${esc(b.meta)}</div>` : ''}
${b.links.length ? `<div class="buy">${b.links.map((l, i) => `<a${i ? '' : ' class="primary"'} href="${esc(l.url)}">${esc(l.label)}</a>`).join('')}</div>` : ''}</div></div>
<div class="split"><div class="desc">${b.description}</div>
${discuss('book-' + b.slug, b.title, `books.html#${b.slug}`, 'Discuss this book')}</div>
</article>`).join('\n')}</main>
</div>
<footer>Last updated: November 2026</footer></div>`
});

for (const b of books) shortLink(b.short, b.title, b.subtitle, `books.html#${b.slug}`, b.cover || undefined);

// ---------- discussions ----------
const open = discuss('open-ideas', 'Questions and new ideas', 'discussions.html', 'Questions and new ideas');
const row = (id, note = '') => `<li><a href="${threads[id].href.split('#')[0]}#discuss-${id}">${esc(threads[id].title)}</a>${note ? ` <span>${esc(note)}</span>` : ''}</li>`;
page({
  file: 'discussions.html', nav: 'discussions.html',
  title: `Discussions on papers, books and ideas | ${NAME}`,
  desc: 'Ask questions and discuss the papers, books and research ideas of Dr Suman Kumar Mushahary, structural engineer and researcher.',
  band: '<div class="in"><h1>Discussions</h1><p>Every paper, book and theme has its own discussion. Pick one below, or raise something new at the end of this page.</p></div>',
  body: `<main class="paper hub">
<h2>Themes</h2><ul>${themes.map(t => row('idea-' + t[0])).join('')}</ul>
<h2>Books</h2><ul>${books.map(b => row('book-' + b.slug, b.status || b.kind)).join('')}</ul>
<h2>Papers</h2><ul>${papers.map(p => row('paper-' + p.slug, `${p.venue}, ${p.year}`)).join('')}</ul>
${open}</main>`
});

if (cfg.approveFirst) page({ file: 'moderate.html', index: false, title: 'Approve comments', desc: 'Private page for the site owner.', body: '<main class="paper"><h1>Approve comments</h1><div id="moderate"></div></main>' });
page({ file: '404.html', index: false, title: 'Page not found', desc: 'Page not found.', body: '<main class="paper"><h1>Page not found</h1><p>This page doesn’t exist or has moved. Go to the <a href="index.html">home page</a>.</p></main>' });

// ---------- shared files ----------
for (const f of fs.readdirSync(new URL('static', import.meta.url))) fs.copyFileSync(new URL('static/' + f, import.meta.url), new URL('../assets/' + f, import.meta.url));
write('assets/config.js', `window.SITE = ${JSON.stringify({ preview: cfg.preview, approveFirst: cfg.approveFirst, ownerEmail: cfg.ownerEmail.toLowerCase(), providers: cfg.providers, firebase: cfg.firebase, threads })};\n`);
write('.nojekyll', '');
// The database rules follow the approveFirst setting; publish them again in Firebase after changing it
fs.writeFileSync(new URL('firestore.rules', import.meta.url), read('firestore.rules').replace(/return '(approved|pending)'; \/\/ set by build/, `return '${cfg.approveFirst ? 'pending' : 'approved'}'; // set by build`));
// Browsers keep old copies of the shared files for a while. A mark that changes with the content makes them fetch new ones at once
const dir = new URL('../', import.meta.url), marks = {};
for (const f of fs.readdirSync(new URL('assets/', dir))) marks[f] = createHash('sha256').update(fs.readFileSync(new URL('assets/' + f, dir))).digest('hex').slice(0, 8);
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.html'))) { const u = new URL(f, dir), h = fs.readFileSync(u, 'utf8'); fs.writeFileSync(u, h.replace(/((?:src|href)="assets\/([\w-]+\.(?:css|js)))"/g, (m, a, n) => `${a}?v=${marks[n]}"`)); }
if (base) {
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(u => `<url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`);
}
console.log(`${pages.length} searchable pages, ${Object.keys(threads).length} discussions`);
