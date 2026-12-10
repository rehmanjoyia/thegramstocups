#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SITE_ORIGIN = 'https://thegramstocups.com';
const JSON_MODE = process.argv.includes('--json');

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  '.vercel',
  '.git',
  '.agents',
  'gsc-data',
  'docs',
  'BRAND ASSET SOURCE FOLDER',
]);

const DEPRECATED_SCHEMA_TYPES = new Set([
  'HowTo',
  'SpecialAnnouncement',
  'CourseInfo',
  'EstimatedSalary',
  'LearningVideo',
]);

function walkHtmlFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkHtmlFiles(full, acc);
    } else if (entry.isFile() && entry.name === 'index.html') {
      acc.push(full);
    }
  }
  return acc;
}

function relPosix(fullPath) {
  return path.relative(ROOT, fullPath).split(path.sep).join('/');
}

function expectedRouteForRelHtml(relHtml) {
  if (relHtml === 'index.html') return '/';
  return '/' + relHtml.replace(/\/index\.html$/, '/');
}

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–');
}

function stripTags(html) {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
  ).trim();
}

function tokenizeWords(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function extractTagContent(html, regex) {
  const m = html.match(regex);
  return m ? decodeEntities(m[1]).replace(/\s+/g, ' ').trim() : null;
}

function extractAttr(tag, attr) {
  const re = new RegExp(`${attr}\\s*=\\s*["']([^"']*)["']`, 'i');
  const m = tag.match(re);
  return m ? decodeEntities(m[1]).trim() : null;
}

function parseJsonLd(html) {
  const blocks = [];
  const errors = [];
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1].trim());
      blocks.push(parsed);
    } catch (err) {
      errors.push(err.message);
    }
  }
  const types = new Set();
  const contexts = new Set();
  const collect = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(collect);
      return;
    }
    if (node['@context']) contexts.add(String(node['@context']));
    if (node['@type']) {
      const t = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
      t.forEach((x) => types.add(String(x)));
    }
    if (node['@graph']) collect(node['@graph']);
  };
  blocks.forEach(collect);
  return { count: blocks.length, errors, types: [...types], contexts: [...contexts] };
}

function countEditorialVisuals(mainHtml) {
  const imgs = (mainHtml.match(/<img\b/gi) || []).length;
  const figures = (mainHtml.match(/<figure\b/gi) || []).length;
  let largeSvgs = 0;
  const svgRe = /<svg\b([^>]*)>/gi;
  let m;
  while ((m = svgRe.exec(mainHtml)) !== null) {
    const attrs = m[1];
    const wMatch = attrs.match(/\bwidth\s*=\s*["'](\d+)/i);
    const vbMatch = attrs.match(/\bviewBox\s*=\s*["']\s*\d+\s+\d+\s+(\d+)\s+(\d+)/i);
    const w = wMatch ? Number(wMatch[1]) : vbMatch ? Number(vbMatch[1]) : 0;
    const isRoleImg = /\brole\s*=\s*["']img["']/i.test(attrs);
    if (w >= 120 || isRoleImg) largeSvgs++;
  }
  return { imgs, figures, largeSvgs, total: imgs + largeSvgs };
}

function buildShingles(words, k = 5) {
  const set = new Set();
  if (words.length < k) return set;
  for (let i = 0; i <= words.length - k; i++) {
    set.add(words.slice(i, i + k).join(' '));
  }
  return set;
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  for (const item of small) {
    if (large.has(item)) inter++;
  }
  return inter / (a.size + b.size - inter);
}

// 1. Discover HTML pages
const htmlFiles = walkHtmlFiles(ROOT).sort();
const relHtmlSet = new Set(htmlFiles.map(relPosix));

// 2. Parse vite.config.ts rollupOptions.input
const vitePath = path.join(ROOT, 'vite.config.ts');
const viteRaw = fs.existsSync(vitePath) ? fs.readFileSync(vitePath, 'utf8') : '';
const viteInputs = new Set();
const inputBlockMatch = viteRaw.match(/input\s*:\s*\{([\s\S]*?)\}/);
if (inputBlockMatch) {
  const re = /resolve\s*\(\s*__dirname\s*,\s*['"]([^'"]+\.html)['"]\s*\)/g;
  let m;
  while ((m = re.exec(inputBlockMatch[1])) !== null) {
    viteInputs.add(m[1]);
  }
}

// 3. Parse public/sitemap.xml
const sitemapPath = path.join(ROOT, 'public', 'sitemap.xml');
const sitemapRaw = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, 'utf8') : '';
const sitemapRoutes = new Set();
const locRe = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
let locM;
while ((locM = locRe.exec(sitemapRaw)) !== null) {
  const url = locM[1].trim();
  const route = url.startsWith(SITE_ORIGIN) ? url.slice(SITE_ORIGIN.length) || '/' : url;
  sitemapRoutes.add(route);
}

// Public files for link validation
const publicFiles = new Set();
const publicDir = path.join(ROOT, 'public');
if (fs.existsSync(publicDir)) {
  const walkPub = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walkPub(full);
      else publicFiles.add('/' + path.relative(publicDir, full).split(path.sep).join('/'));
    }
  };
  walkPub(publicDir);
}

const knownRoutes = new Set([...relHtmlSet].map(expectedRouteForRelHtml));

// 4. Analyze each HTML page
const pages = [];
const titleMap = new Map();
const descMap = new Map();
const closingCtaMap = new Map();
const brokenLinks = [];
const issues = [];

const addIssue = (severity, category, message, file = 'site') => {
  issues.push({ severity, category, file, message });
};

for (const fullPath of htmlFiles) {
  const rel = relPosix(fullPath);
  const route = expectedRouteForRelHtml(rel);
  const expectedCanonical = `${SITE_ORIGIN}${route}`;
  const html = fs.readFileSync(fullPath, 'utf8');

  const title = extractTagContent(html, /<title[^>]*>([\s\S]*?)<\/title>/i) || '';
  const metaDescTag = html.match(/<meta[^>]+name=["']description["'][^>]*>/i)?.[0] || '';
  const description = metaDescTag ? extractAttr(metaDescTag, 'content') || '' : '';
  const canonTag = html.match(/<link[^>]+rel=["']canonical["'][^>]*>/i)?.[0] || '';
  const canonical = canonTag ? extractAttr(canonTag, 'href') || '' : '';

  const h1Matches = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => stripTags(m[1]));
  const headingMatches = [...html.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({
    level: Number(m[1]),
    text: stripTags(m[2]),
  }));
  const headingSkips = [];
  for (let i = 1; i < headingMatches.length; i++) {
    if (headingMatches[i].level > headingMatches[i - 1].level + 1) {
      headingSkips.push(`H${headingMatches[i - 1].level}->H${headingMatches[i].level}`);
    }
  }

  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  const mainHtml = mainMatch ? mainMatch[1] : html;
  const mainText = stripTags(mainHtml);
  const words = tokenizeWords(mainText);
  const h2Count = (mainHtml.match(/<h2\b/gi) || []).length;
  const tableCount = (mainHtml.match(/<table\b/gi) || []).length;
  const tablesWithoutCaption = [...mainHtml.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].filter(
    (m) => !/<caption\b/i.test(m[1])
  ).length;
  const visuals = countEditorialVisuals(mainHtml);
  const schema = parseJsonLd(html);

  // Templated metadata heuristics
  const titleTokens = new Set(tokenizeWords(title).filter((w) => w.length > 2));
  const descTokens = tokenizeWords(description).filter((w) => w.length > 2);
  const overlapCount = descTokens.filter((w) => titleTokens.has(w)).length;
  const descEchoRatio = descTokens.length ? overlapCount / descTokens.length : 0;
  const descWordsAll = tokenizeWords(description);
  if (descWordsAll.length >= 5) {
    const cta = descWordsAll.slice(-5).join(' ');
    if (!closingCtaMap.has(cta)) closingCtaMap.set(cta, []);
    closingCtaMap.get(cta).push(rel);
  }

  // Track duplicates
  if (title) {
    if (!titleMap.has(title)) titleMap.set(title, []);
    titleMap.get(title).push(rel);
  }
  if (description) {
    if (!descMap.has(description)) descMap.set(description, []);
    descMap.get(description).push(rel);
  }

  // Internal links check
  const linkRe = /href\s*=\s*["'](\/[^"']*)["']/gi;
  let lm;
  while ((lm = linkRe.exec(html)) !== null) {
    const rawHref = lm[1];
    if (rawHref.startsWith('//') || rawHref.startsWith('/src/') || rawHref.startsWith('/assets/')) continue;
    const clean = rawHref.split('#')[0].split('?')[0];
    if (!clean) continue;
    const existsAsRoute = knownRoutes.has(clean) || knownRoutes.has(clean.endsWith('/') ? clean : `${clean}/`);
    const existsAsPublic = publicFiles.has(clean);
    if (!existsAsRoute && !existsAsPublic) {
      brokenLinks.push({ file: rel, href: rawHref });
    }
  }

  // Shingles for similarity (strip trailing "Explore More..." card grid if present to compare substantive prose)
  const mainForSim = mainHtml.replace(/<!--\s*Explore[\s\S]*$/i, '');
  const shingles = buildShingles(tokenizeWords(stripTags(mainForSim)), 4);

  // Per-page validations
  if (!title) addIssue('HIGH', 'Metadata', 'Missing <title>', rel);
  else if (title.length < 25 || title.length > 68)
    addIssue('INFO', 'Metadata', `<title> length ${title.length} chars ("${title}")`, rel);

  if (!description) addIssue('HIGH', 'Metadata', 'Missing meta description', rel);
  else if (description.length < 70 || description.length > 165)
    addIssue('INFO', 'Metadata', `Meta description length ${description.length} chars`, rel);

  if (canonical !== expectedCanonical) {
    addIssue('CRITICAL', 'Canonical', `Canonical "${canonical}" != expected "${expectedCanonical}"`, rel);
  }
  if (h1Matches.length !== 1) {
    addIssue('HIGH', 'Headings', `Expected 1 <h1>, found ${h1Matches.length}`, rel);
  }
  if (headingSkips.length) {
    addIssue('MEDIUM', 'Headings', `Heading skips: ${headingSkips.join(', ')}`, rel);
  }
  if (tablesWithoutCaption > 0) {
    addIssue('MEDIUM', 'Accessibility', `${tablesWithoutCaption} table(s) missing <caption>`, rel);
  }
  if (schema.errors.length) {
    addIssue('CRITICAL', 'Schema', `Invalid JSON-LD: ${schema.errors.join('; ')}`, rel);
  }
  for (const t of schema.types) {
    if (DEPRECATED_SCHEMA_TYPES.has(t)) {
      addIssue('HIGH', 'Schema', `Deprecated Schema.org type "${t}"`, rel);
    }
    if (t === 'FAQPage') {
      addIssue('INFO', 'Schema', 'FAQPage present (no Google SERP rich results as of May 2026)', rel);
    }
  }
  if (!viteInputs.has(rel)) {
    addIssue('CRITICAL', 'Build Parity', `Missing from vite.config.ts rollupOptions.input`, rel);
  }
  if (!sitemapRoutes.has(route)) {
    addIssue('HIGH', 'Sitemap Parity', `Route "${route}" missing from public/sitemap.xml`, rel);
  }

  pages.push({
    file: rel,
    route,
    words: words.length,
    h2s: h2Count,
    tables: tableCount,
    visuals: visuals.total,
    imgs: visuals.imgs,
    largeSvgs: visuals.largeSvgs,
    titleLen: title.length,
    descLen: description.length,
    descEchoRatio: Number(descEchoRatio.toFixed(2)),
    schemaTypes: schema.types,
    shingles,
  });
}

// Parity reverse checks
for (const v of viteInputs) {
  if (!relHtmlSet.has(v)) addIssue('HIGH', 'Build Parity', `vite.config.ts references missing file: ${v}`);
}
for (const s of sitemapRoutes) {
  if (!knownRoutes.has(s)) addIssue('CRITICAL', 'Sitemap Parity', `sitemap.xml references missing route: ${s}`);
}

// Duplicate metadata checks
for (const [t, files] of titleMap.entries()) {
  if (files.length > 1) addIssue('HIGH', 'Metadata', `Duplicate <title> "${t}" on: ${files.join(', ')}`);
}
for (const [d, files] of descMap.entries()) {
  if (files.length > 1) addIssue('HIGH', 'Metadata', `Duplicate meta description on: ${files.join(', ')}`);
}
for (const [cta, files] of closingCtaMap.entries()) {
  if (files.length >= 3) {
    addIssue('MEDIUM', 'Templated Metadata', `Shared 5-word closing CTA "...${cta}" on ${files.length} pages: ${files.join(', ')}`);
  }
}

for (const bl of brokenLinks) {
  addIssue('CRITICAL', 'Broken Link', `Broken internal link "${bl.href}"`, bl.file);
}

// 5. Cross-page similarity (exclude legal/contact/about for editorial comparison + check all)
const similarityPairs = [];
for (let i = 0; i < pages.length; i++) {
  for (let j = i + 1; j < pages.length; j++) {
    const sim = jaccard(pages[i].shingles, pages[j].shingles);
    if (sim >= 0.06) {
      similarityPairs.push({
        a: pages[i].route,
        b: pages[j].route,
        similarity: Number(sim.toFixed(3)),
      });
    }
  }
}
similarityPairs.sort((x, y) => y.similarity - x.similarity);

// 6. Site-wide compliance, AdSense & dataset checks
const totalMainImgs = pages.reduce((s, p) => s + p.imgs, 0);
const totalMainVisuals = pages.reduce((s, p) => s + p.visuals, 0);
if (totalMainVisuals === 0) {
  addIssue('CRITICAL', 'AdSense Low-Value Signal', 'Zero editorial images or diagrams inside <main> across all pages');
}

const adsTxtPath = path.join(ROOT, 'public', 'ads.txt');
const adsTxtOk = fs.existsSync(adsTxtPath) && /google\.com\s*,\s*pub-\d+/i.test(fs.readFileSync(adsTxtPath, 'utf8'));
if (!adsTxtOk) addIssue('HIGH', 'AdSense', 'public/ads.txt missing or invalid');

const robotsPath = path.join(ROOT, 'public', 'robots.txt');
const robotsOk = fs.existsSync(robotsPath) && /Sitemap:/i.test(fs.readFileSync(robotsPath, 'utf8'));
if (!robotsOk) addIssue('HIGH', 'Crawlability', 'public/robots.txt missing or lacks Sitemap directive');

const privacyPath = path.join(ROOT, 'privacy', 'index.html');
if (fs.existsSync(privacyPath)) {
  const privRaw = fs.readFileSync(privacyPath, 'utf8');
  if (/Google AdSense is not currently enabled/i.test(privRaw)) {
    addIssue('CRITICAL', 'AdSense Compliance', 'privacy/index.html states "Google AdSense is not currently enabled"', 'privacy/index.html');
  }
  if (/loads fonts from Google Fonts/i.test(privRaw)) {
    addIssue('HIGH', 'Fact Consistency', 'privacy/index.html claims fonts load from Google Fonts (self-hosted since commit 5174330)', 'privacy/index.html');
  }
  if (!/adssettings\.google\.com|policies\.google\.com\/technologies\/ads/i.test(privRaw)) {
    addIssue('HIGH', 'AdSense Compliance', 'privacy/index.html lacks Google advertising cookie & opt-out links', 'privacy/index.html');
  }
}

const vercelPath = path.join(ROOT, 'vercel.json');
if (fs.existsSync(vercelPath)) {
  const vRaw = fs.readFileSync(vercelPath, 'utf8');
  if (/"X-Frame-Options"\s*,\s*"value"\s*:\s*"DENY"/i.test(vRaw) || /"key"\s*:\s*"X-Frame-Options"[\s\S]*?"value"\s*:\s*"DENY"/i.test(vRaw)) {
    addIssue('MEDIUM', 'AdSense Preview', 'vercel.json sets X-Frame-Options: DENY (may block AdSense Auto Ads console preview iframe)', 'vercel.json');
  }
}

const ingredientsPath = path.join(ROOT, 'src', 'data', 'ingredients.ts');
let ingredientCount = 0;
if (fs.existsSync(ingredientsPath)) {
  const ingRaw = fs.readFileSync(ingredientsPath, 'utf8');
  const arrMatch = ingRaw.match(/export const INGREDIENTS[\s\S]*?\n\];/);
  if (arrMatch) ingredientCount = (arrMatch[0].match(/^\s*id:\s*['"]/gm) || []).length;
}
if (ingredientCount < 25) {
  addIssue('HIGH', 'Utility Depth', `Only ${ingredientCount} ingredients in src/data/ingredients.ts (recommend 45+ for specialist authority)`, 'src/data/ingredients.ts');
}

const cupStdPath = path.join(ROOT, 'src', 'data', 'cupStandards.ts');
let cupStandardCount = 0;
if (fs.existsSync(cupStdPath)) {
  const cupRaw = fs.readFileSync(cupStdPath, 'utf8');
  const cupObjMatch = cupRaw.match(/export const CUP_STANDARDS[\s\S]*?\n\};/);
  if (cupObjMatch) cupStandardCount = (cupObjMatch[0].match(/^\s*id:\s*['"]/gm) || []).length;
}

const pagesSummary = pages.map(({ shingles, ...rest }) => rest);

const report = {
  auditedAt: new Date().toISOString(),
  totals: {
    pagesOnDisk: pages.length,
    viteInputs: viteInputs.size,
    sitemapUrls: sitemapRoutes.size,
    ingredients: ingredientCount,
    cupStandards: cupStandardCount,
    mainImages: totalMainImgs,
    mainVisualsTotal: totalMainVisuals,
    brokenLinks: brokenLinks.length,
    adsTxtOk,
    robotsOk,
  },
  issuesBySeverity: {
    CRITICAL: issues.filter((i) => i.severity === 'CRITICAL').length,
    HIGH: issues.filter((i) => i.severity === 'HIGH').length,
    MEDIUM: issues.filter((i) => i.severity === 'MEDIUM').length,
    INFO: issues.filter((i) => i.severity === 'INFO').length,
  },
  issues,
  highSimilarityPairs: similarityPairs.slice(0, 15),
  pages: pagesSummary,
};

if (JSON_MODE) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log('=== THE GRAMS TO CUPS — SITE SEO & ADSENSE AUDIT ===');
  console.log(
    `Pages: ${report.totals.pagesOnDisk} | Vite Inputs: ${report.totals.viteInputs} | Sitemap URLs: ${report.totals.sitemapUrls} | Ingredients: ${report.totals.ingredients} | Cup Standards: ${report.totals.cupStandards}`
  );
  console.log(
    `Main <img>: ${report.totals.mainImages} | Main Visuals (img+diagram): ${report.totals.mainVisualsTotal} | Broken Links: ${report.totals.brokenLinks} | ads.txt: ${adsTxtOk} | robots.txt: ${robotsOk}`
  );
  console.log(
    `Issues -> CRITICAL: ${report.issuesBySeverity.CRITICAL} | HIGH: ${report.issuesBySeverity.HIGH} | MEDIUM: ${report.issuesBySeverity.MEDIUM} | INFO: ${report.issuesBySeverity.INFO}\n`
  );

  console.log('--- PAGES SUMMARY ---');
  console.table(
    pagesSummary.map((p) => ({
      route: p.route,
      words: p.words,
      h2s: p.h2s,
      tables: p.tables,
      visuals: p.visuals,
      echo: p.descEchoRatio,
      schema: p.schemaTypes.join(', '),
    }))
  );

  if (similarityPairs.length) {
    console.log('\n--- TOP CROSS-PAGE 4-GRAM SIMILARITY PAIRS (>= 0.06) ---');
    console.table(similarityPairs.slice(0, 15));
  }

  console.log('\n--- ISSUES ---');
  for (const sev of ['CRITICAL', 'HIGH', 'MEDIUM', 'INFO']) {
    const list = issues.filter((i) => i.severity === sev);
    if (!list.length) continue;
    console.log(`\n[${sev}]`);
    for (const item of list) {
      console.log(`- (${item.category}) [${item.file}] ${item.message}`);
    }
  }
}
