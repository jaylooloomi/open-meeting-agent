// Static checks for the GitHub Pages site (run after scripts/build-site.mjs).
// Dependency-free: verifies SEO metadata, hreflang reciprocity, JSON-LD parsing and
// FAQ consistency, internal links and fragments, sitemap/robots/llms.txt, and repo links.
// Pass --external to also request external URLs over the network.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const rootArg = args.indexOf('--root') >= 0 ? args[args.indexOf('--root') + 1] : '_site';
const root = path.resolve(repoRoot, rootArg);
const checkExternal = args.includes('--external');

const BASE = 'https://jaylooloomi.github.io/open-meeting-agent/';
const REPO_BLOB = 'https://github.com/jaylooloomi/open-meeting-agent/blob/main/';
const pkgVersion = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')).version;

const errors = [];
const warnings = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

function walk(dir, prefix = '') {
  const out = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...walk(path.join(dir, entry.name), rel));
    else out.push(rel);
  }
  return out;
}

if (!fs.existsSync(root)) {
  console.error(`Build output not found: ${root}. Run "node scripts/build-site.mjs" first.`);
  process.exit(1);
}

const files = walk(root);
const htmlFiles = files.filter(f => f.endsWith('.html'));
if (htmlFiles.length === 0) fail('site', 'no HTML pages found');

const decode = s => s
  .replace(/&nbsp;/g, ' ')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;|&#x27;/g, "'")
  .replace(/&amp;/g, '&');
// Visible text of an HTML fragment. Tags are dropped without inserting spaces, so inline markup
// such as <code> or <a> does not change the words a reader sees.
const text = html => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

function parseAttrs(src) {
  const attrs = {};
  const re = /([^\s=/>"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(src))) attrs[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? m[4] ?? '');
  return attrs;
}
function tagsOf(html, name) {
  const out = [];
  const re = new RegExp(`<${name}(\\s[^>]*)?>`, 'gi');
  let m;
  while ((m = re.exec(html))) out.push(parseAttrs(m[1] ?? ''));
  return out;
}

// URL <-> file mapping for the Pages site.
function fileForUrl(url) {
  if (!url.startsWith(BASE)) return null;
  let rel = url.slice(BASE.length).split('#')[0].split('?')[0];
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  return rel;
}
function urlForFile(rel) {
  if (rel === 'index.html') return BASE;
  if (rel.endsWith('/index.html')) return BASE + rel.slice(0, -'index.html'.length);
  return BASE + rel;
}
// Resolve a relative href in a page to a site-relative file path (or null when external).
function resolveLocal(fromFile, value) {
  if (value.startsWith(BASE)) return fileForUrl(value);
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(value)) return null;
  const [pathPart] = value.split('#');
  let target = path.posix.normalize(path.posix.join(path.posix.dirname(fromFile), pathPart));
  if (pathPart === '' || pathPart.endsWith('/')) target = path.posix.join(target, 'index.html');
  if (target.startsWith('../')) return target;
  return target;
}
const exists = rel => rel !== null && fs.existsSync(path.join(root, rel)) && fs.statSync(path.join(root, rel)).isFile();
const idsOf = html => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
const pagesHtml = new Map(htmlFiles.map(f => [f, fs.readFileSync(path.join(root, f), 'utf8')]));
const externalUrls = new Map(); // url -> first page that uses it

// Per-page checks.
for (const file of htmlFiles) {
  const html = pagesHtml.get(file);
  const where = file;
  const self = urlForFile(file);
  const isFaq = file.endsWith('faq/index.html');
  const isHome = file === 'index.html' || file === 'zh-TW/index.html';

  if (!/<html[^>]*\blang="[^"]+"/i.test(html)) fail(where, '<html lang> is missing');
  if ((html.match(/<title>/gi) || []).length !== 1) fail(where, 'expected exactly one <title>');
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1];
  if (!title || !text(title)) fail(where, '<title> is empty');

  const metas = tagsOf(html, 'meta');
  const desc = metas.find(m => m.name === 'description');
  if (!desc || !desc.content || desc.content.length < 50) fail(where, 'meta description is missing or too short');
  const prop = p => metas.find(m => m.property === p)?.content;
  for (const p of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image']) {
    if (!prop(p)) fail(where, `missing ${p}`);
  }
  if (prop('og:url') !== self) fail(where, `og:url ${prop('og:url')} does not match ${self}`);
  if (!metas.find(m => m.name === 'twitter:card')) fail(where, 'missing twitter:card');
  if (prop('og:image') && !exists(fileForUrl(prop('og:image')))) fail(where, `og:image does not exist: ${prop('og:image')}`);
  if (prop('og:image') && (prop('og:image:width') !== '1200' || prop('og:image:height') !== '630')) {
    warnings.push(`${where}: og:image is not declared as 1200x630`);
  }

  const links = tagsOf(html, 'link');
  const canonical = links.find(l => (l.rel || '').split(/\s+/).includes('canonical'));
  if (!canonical) fail(where, 'missing canonical link');
  else if (canonical.href !== self) fail(where, `canonical ${canonical.href} does not match ${self}`);

  const alternates = links.filter(l => l.hreflang);
  const langs = new Set(alternates.map(a => a.hreflang));
  for (const need of ['en', 'zh-TW', 'x-default']) {
    if (!langs.has(need)) fail(where, `missing hreflang="${need}"`);
  }
  if (!alternates.some(a => a.href === self)) fail(where, 'hreflang set does not include the page itself');
  for (const alt of alternates) {
    const rel = fileForUrl(alt.href);
    if (!exists(rel)) { fail(where, `hreflang ${alt.hreflang} target missing: ${alt.href}`); continue; }
    if (alt.href === self) continue;
    const otherHtml = pagesHtml.get(rel);
    const back = tagsOf(otherHtml, 'link').some(l => l.hreflang && l.href === self);
    if (!back) fail(where, `hreflang ${alt.hreflang} target ${rel} does not link back to this page`);
  }

  // JSON-LD: parse everything, then type-specific checks.
  const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const ld = [];
  for (const [i, block] of ldBlocks.entries()) {
    try { ld.push(JSON.parse(block[1])); } catch (e) { fail(where, `JSON-LD block ${i + 1} does not parse: ${e.message}`); }
  }
  if (ld.length === 0) fail(where, 'no JSON-LD found');
  const byType = type => ld.find(o => o['@type'] === type);

  if (isHome) {
    const lang = file.startsWith('zh-TW/') ? 'zh-TW' : 'en';
    const expected = JSON.parse(fs.readFileSync(path.join(repoRoot, 'src/workspace/web/assets/tutorial/chapters.json'), 'utf8'))[lang];
    const shown = [...html.matchAll(/<button[^>]*data-start="([\d.]+)"[^>]*><time>([^<]+)<\/time>([^<]+)</g)];
    const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    if (shown.length !== expected.length || expected.some((c, i) => Number(shown[i][1]) !== c.start || shown[i][2] !== clock(c.start) || shown[i][3] !== c.title)) {
      fail(where, 'tutorial chapter buttons do not match chapters.json');
    }
    const app = byType('SoftwareApplication');
    if (!app) fail(where, 'SoftwareApplication JSON-LD is missing');
    else {
      if (app.softwareVersion !== pkgVersion) fail(where, `softwareVersion ${app.softwareVersion} != package.json ${pkgVersion}`);
      if (!/Windows/.test(app.operatingSystem || '')) fail(where, 'operatingSystem must name Windows');
      if (!app.applicationCategory) fail(where, 'applicationCategory is missing');
      if (String(app.offers?.price) !== '0') fail(where, 'offers.price must be 0');
      if (!/^https:\/\//.test(app.downloadUrl || '')) fail(where, 'downloadUrl must be an https URL');
    }
  }

  if (isFaq) {
    const faq = byType('FAQPage');
    if (!faq) fail(where, 'FAQPage JSON-LD is missing');
    const visible = [...html.matchAll(/<section class="faq-item"[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>\s*<div class="faq-answer">([\s\S]*?)<\/div>\s*<\/section>/g)];
    if (visible.length === 0) fail(where, 'no visible FAQ items found');
    const entities = faq?.mainEntity || [];
    if (entities.length !== visible.length) fail(where, `FAQ count mismatch: JSON-LD ${entities.length}, visible ${visible.length}`);
    visible.forEach((m, i) => {
      const e = entities[i];
      if (!e) return;
      if (e['@type'] !== 'Question') fail(where, `FAQ ${i + 1} is not a Question`);
      if (e.name !== text(m[1])) fail(where, `FAQ ${i + 1} question differs from visible text`);
      if (e.acceptedAnswer?.text !== text(m[2])) fail(where, `FAQ ${i + 1} answer differs from visible text`);
    });
    const crumbs = byType('BreadcrumbList');
    if (!crumbs) fail(where, 'BreadcrumbList JSON-LD is missing');
    else for (const item of crumbs.itemListElement) {
      if (!exists(fileForUrl(item.item))) fail(where, `breadcrumb target missing: ${item.item}`);
    }
  }

  // Guides: TechArticle and BreadcrumbList must match the visible heading and breadcrumb.
  if (/(^|\/)guides\/[^/]+\/index\.html$/.test(file)) {
    const article = byType('TechArticle');
    const h1 = (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1];
    if (!article) fail(where, 'TechArticle JSON-LD is missing');
    else {
      if (h1 && article.headline !== text(h1)) fail(where, 'TechArticle headline differs from the visible h1');
      const lang = (html.match(/<html[^>]*\blang="([^"]+)"/i) || [])[1];
      if (article.inLanguage !== lang) fail(where, `TechArticle inLanguage ${article.inLanguage} does not match <html lang="${lang}">`);
    }
    const crumbs = byType('BreadcrumbList');
    const visibleCrumb = (html.match(/<nav class="crumbs"[^>]*>([\s\S]*?)<\/nav>/i) || [])[1];
    if (!crumbs) fail(where, 'BreadcrumbList JSON-LD is missing');
    else if (visibleCrumb) {
      const visible = text(visibleCrumb).split(' / ');
      const names = crumbs.itemListElement.map(item => item.name);
      if (visible.length !== names.length || visible.some((part, i) => part !== names[i])) {
        fail(where, `breadcrumb text "${visible.join(' / ')}" differs from BreadcrumbList "${names.join(' / ')}"`);
      }
      for (const item of crumbs.itemListElement) {
        if (!exists(fileForUrl(item.item))) fail(where, `breadcrumb target missing: ${item.item}`);
      }
    }
  }

  // Images, links and fragments.
  for (const img of tagsOf(html, 'img')) {
    if (img.alt === undefined) fail(where, `<img src="${img.src}"> has no alt attribute`);
    if (!img.src || !exists(resolveLocal(file, img.src))) fail(where, `image missing: ${img.src}`);
  }
  if (/<script[^>]+src="https?:/i.test(html)) fail(where, 'external script is not allowed');
  if (/google-analytics|googletagmanager|gtag\(|plausible|hotjar|clarity\.ms|segment\.com/i.test(html)) {
    fail(where, 'tracking code found');
  }
  const idSelf = idsOf(html);
  for (const tag of [...tagsOf(html, 'a'), ...tagsOf(html, 'link'), ...tagsOf(html, 'source'), ...tagsOf(html, 'video')]) {
    for (const attr of ['href', 'src', 'poster']) {
      const value = tag[attr];
      if (!value) continue;
      if (value.startsWith('mailto:') || value.startsWith('data:')) continue;
      if (value.startsWith('#')) {
        if (!idSelf.has(value.slice(1))) fail(where, `same-page anchor not found: ${value}`);
        continue;
      }
      if (value.startsWith('/')) { fail(where, `root-absolute link breaks under the project subpath: ${value}`); continue; }
      if (value.startsWith('http://') || value.startsWith('https://')) {
        if (value.startsWith(REPO_BLOB)) {
          const repoFile = path.join(repoRoot, value.slice(REPO_BLOB.length).split('#')[0]);
          if (!fs.existsSync(repoFile)) fail(where, `repo file missing: ${value}`);
        } else if (value.startsWith(BASE)) {
          const rel = fileForUrl(value);
          if (!exists(rel)) fail(where, `internal link missing: ${value}`);
          const frag = value.split('#')[1];
          if (frag && rel && exists(rel) && !idsOf(pagesHtml.get(rel) ?? fs.readFileSync(path.join(root, rel), 'utf8')).has(frag)) {
            fail(where, `fragment #${frag} not found in ${rel}`);
          }
        } else if (!externalUrls.has(value)) externalUrls.set(value, where);
        continue;
      }
      const rel = resolveLocal(file, value);
      if (!exists(rel)) { fail(where, `link target missing: ${value}`); continue; }
      const frag = value.split('#')[1];
      if (frag && rel.endsWith('.html')) {
        const targetHtml = pagesHtml.get(rel) ?? fs.readFileSync(path.join(root, rel), 'utf8');
        if (!idsOf(targetHtml).has(frag)) fail(where, `fragment #${frag} not found in ${rel}`);
      }
    }
  }
}

// Sitemap: every listed URL exists, and every HTML page is listed.
const sitemapPath = path.join(root, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) fail('sitemap.xml', 'missing');
else {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
  for (const loc of locs) {
    if (!exists(fileForUrl(loc))) fail('sitemap.xml', `listed URL has no page: ${loc}`);
  }
  for (const file of htmlFiles) {
    if (!locs.includes(urlForFile(file))) fail('sitemap.xml', `page not listed: ${urlForFile(file)}`);
  }
  if (new Set(locs).size !== locs.length) fail('sitemap.xml', 'duplicate <loc> entries');
}

// robots.txt: bots named for AI search are explicitly allowed.
const robotsPath = path.join(root, 'robots.txt');
if (!fs.existsSync(robotsPath)) fail('robots.txt', 'missing');
else {
  const robots = fs.readFileSync(robotsPath, 'utf8');
  if (!robots.includes(`Sitemap: ${BASE}sitemap.xml`)) fail('robots.txt', 'Sitemap line is missing or wrong');
  const blocks = robots.split(/\n\s*\n/).map(b => b.split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean));
  const rulesFor = agent => blocks.find(b => b.some(l => l.toLowerCase() === `user-agent: ${agent.toLowerCase()}`));
  for (const bot of ['*', 'GPTBot', 'ClaudeBot', 'PerplexityBot', 'Google-Extended']) {
    const rules = rulesFor(bot);
    if (!rules) fail('robots.txt', `no block for ${bot}`);
    else if (rules.some(l => /^disallow:\s*\/\s*$/i.test(l))) fail('robots.txt', `${bot} is disallowed from the whole site`);
    else if (!rules.some(l => /^allow:\s*\/\s*$/i.test(l))) fail('robots.txt', `${bot} has no "Allow: /" rule`);
  }
}

// llms.txt (and optional llms-full.txt): format and every link resolves.
for (const name of ['llms.txt', 'llms-full.txt']) {
  const p = path.join(root, name);
  if (!fs.existsSync(p)) { if (name === 'llms.txt') fail(name, 'missing'); continue; }
  const body = fs.readFileSync(p, 'utf8');
  if (name === 'llms.txt') {
    if (!/^# .+/m.test(body.split('\n')[0] || '') && !body.startsWith('# ')) fail(name, 'must start with an H1 project name');
    if (!/^> .+/m.test(body)) fail(name, 'missing blockquote summary');
    if (!/^## /m.test(body)) fail(name, 'missing H2 sections');
  }
  for (const m of body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
    const url = m[1];
    if (url.startsWith(BASE)) { if (!exists(fileForUrl(url))) fail(name, `link has no page: ${url}`); }
    else if (url.startsWith(REPO_BLOB)) {
      const repoFile = path.join(repoRoot, url.slice(REPO_BLOB.length).split('#')[0]);
      if (!fs.existsSync(repoFile)) fail(name, `repo file missing: ${url}`);
    } else if (!externalUrls.has(url)) externalUrls.set(url, name);
  }
  for (const m of body.matchAll(/\]\((\.{0,2}\/?[^):\s]+)\)/g)) {
    if (!exists(resolveLocal(name, m[1]))) fail(name, `relative link missing: ${m[1]}`);
  }
}

// Optional: request external URLs (CI only).
if (checkExternal) {
  const urls = [...externalUrls.keys()];
  const check = async url => {
    for (const method of ['HEAD', 'GET']) {
      try {
        const res = await fetch(url, {method, redirect: 'follow', signal: AbortSignal.timeout(20000),
          headers: {'user-agent': 'site-link-check'}});
        if (res.status === 429 || res.status >= 500) return {warn: `${res.status} for ${url}`};
        if (method === 'HEAD' && (res.status === 405 || res.status === 403)) continue;
        if (res.status >= 400) return {error: `${res.status} for ${url}`};
        return {ok: true};
      } catch (e) {
        if (method === 'GET') return {error: `request failed for ${url}: ${e.message}`};
      }
    }
    return {error: `no response for ${url}`};
  };
  for (let i = 0; i < urls.length; i += 6) {
    const batch = urls.slice(i, i + 6);
    const results = await Promise.all(batch.map(check));
    results.forEach((r, j) => {
      if (r.error) fail(externalUrls.get(batch[j]), r.error);
      if (r.warn) warnings.push(`${externalUrls.get(batch[j])}: ${r.warn}`);
    });
  }
  console.log(`External links checked: ${urls.length}`);
} else {
  console.log(`External links not requested (${externalUrls.size} found). Pass --external to fetch them.`);
}

console.log(`Checked ${htmlFiles.length} HTML pages and ${files.length} files in ${path.relative(repoRoot, root) || '.'}.`);
for (const w of warnings) console.log(`warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  console.error(`${errors.length} site check error(s).`);
  process.exit(1);
}
console.log('Site checks passed.');
