#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const args = process.argv.slice(2);
const JSON_MODE = args.includes('--json');
const ALL_MODE = args.includes('--all');
const targetArgs = args.filter((a) => !a.startsWith('--'));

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

const BANNED_PHRASES = [
  { label: 'in today\'s ...', re: /\bin today['’]s\b/gi },
  { label: 'ever-evolving', re: /\bever-evolving\b/gi },
  { label: 'it is/it\'s important to note', re: /\bit(?:'s|’s| is) important to note\b/gi },
  { label: 'it is worth noting/mentioning', re: /\bit is worth (?:noting|mentioning)\b/gi },
  { label: 'dive into / deep dive / delve', re: /\b(?:dive into|deep dive|delve(?:\s+into)?)\b/gi },
  { label: 'game-changer', re: /\bgame-?changer\b/gi },
  { label: 'revolutionize / transformative', re: /\b(?:revolutioniz(?:e|ing)|transformative)\b/gi },
  { label: 'cutting-edge / state-of-the-art', re: /\b(?:cutting-edge|state-of-the-art)\b/gi },
  { label: 'seamlessly / seamless integration', re: /\bseamless(?:ly)?\b/gi },
  { label: 'at its core', re: /\bat its core\b/gi },
  { label: 'tapestry / multifaceted', re: /\b(?:rich\s+)?tapestry|multifaceted\b/gi },
  { label: 'harness the power / unlock the', re: /\b(?:harness the power|unlock the)\b/gi },
  { label: 'comprehensive/ultimate guide', re: /\b(?:comprehensive|ultimate)\s+guide\b/gi },
  { label: 'furthermore / moreover', re: /\b(?:furthermore|moreover)\b/gi },
  { label: 'in conclusion / to wrap up', re: /\b(?:in conclusion|to wrap up)\b/gi },
  { label: 'stiff boilerplate: "treat the result as an estimate"', re: /\btreat the result as an estimate\b/gi },
  { label: 'stiff boilerplate: "do not assume it applies unchanged"', re: /\bdo not assume it applies unchanged\b/gi },
  { label: 'stiff boilerplate: "does not necessarily reproduce"', re: /\bdoes not necessarily reproduce\b/gi },
  { label: 'stiff boilerplate: "stays on the US Customary setting"', re: /\bstays on the US Customary setting\b/gi },
];

const HEDGE_WORDS = new Set([
  'may',
  'might',
  'often',
  'typically',
  'generally',
  'usually',
  'perhaps',
  'somewhat',
  'likely',
  'approximately',
  'roughly',
  'necessarily',
]);

const CONTRACTION_RE =
  /\b(?:don|won|can|isn|aren|wasn|weren|doesn|didn|hasn|haven|hadn|shouldn|wouldn|couldn)['’]t\b|\b(?:it|that|there|here|what|who|she|he)['’]s\b|\b(?:you|we|they)['’](?:re|ll|ve|d)\b|\bi['’](?:m|ve|ll|d)\b/gi;

function walkHtmlFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtmlFiles(full, acc);
    else if (entry.isFile() && entry.name === 'index.html') acc.push(full);
  }
  return acc;
}

function decodeEntities(str) {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&rsquo;|&lsquo;/g, "'")
    .replace(/&rdquo;|&ldquo;/g, '"')
    .replace(/&nbsp;/g, ' ')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–');
}

function stripAllTags(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function removeDivById(html, idAttr) {
  const startRe = new RegExp(`<div\\b[^>]*\\bid=["']${idAttr}["'][^>]*>`, 'i');
  const m = startRe.exec(html);
  if (!m) return html;
  let idx = m.index;
  let depth = 0;
  const tagRe = /<\/?div\b[^>]*>/gi;
  tagRe.lastIndex = idx;
  let tm;
  while ((tm = tagRe.exec(html)) !== null) {
    if (tm[0].startsWith('</')) depth--;
    else depth++;
    if (depth === 0) {
      return html.slice(0, idx) + ' ' + html.slice(tagRe.lastIndex);
    }
  }
  return html;
}

function extractProseElements(fullHtml) {
  const mainMatch = fullHtml.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  let mainHtml = mainMatch ? mainMatch[1] : fullHtml;

  // Strip non-prose blocks (scripts, styles, svgs, tables, calculator widget, card grids, noscript)
  mainHtml = removeDivById(mainHtml, 'calculator-app');
  mainHtml = mainHtml
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<table[\s\S]*?<\/table>/gi, ' ')
    .replace(/<div\b[^>]*class=["'][^"']*grid-cards[^"']*["'][^>]*>[\s\S]*?<\/div>/gi, ' ');

  const h2s = [...mainHtml.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map((m) => stripAllTags(m[1]));

  const paragraphs = [...mainHtml.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
    .map((m) => stripAllTags(m[1]))
    .filter((t) => t.length > 0);

  const listItems = [...mainHtml.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)]
    .map((m) => stripAllTags(m[1]))
    .filter((t) => t.length > 0);

  return { h2s, paragraphs, listItems };
}

function countSyllables(word) {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  let s = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  s = s.replace(/^y/, '');
  const groups = s.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

function splitSentences(text) {
  // Split cleanly on sentence-ending punctuation followed by whitespace + letter/quote/digit
  return text
    .replace(/(\d)\.(\d)/g, '$1DECIMALPOINT$2')
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“‘(])/)
    .map((s) => s.replace(/DECIMALPOINT/g, '.').trim())
    .filter((s) => /[a-zA-Z]/.test(s));
}

function stdDev(nums) {
  if (nums.length <= 1) return 0;
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const variance = nums.reduce((acc, v) => acc + (v - mean) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
}

function analyzeFile(fullPath) {
  const rel = path.relative(ROOT, fullPath).split(path.sep).join('/');
  const html = fs.readFileSync(fullPath, 'utf8');
  const isLegal = rel === 'privacy/index.html' || rel === 'terms/index.html';

  const { h2s, paragraphs, listItems } = extractProseElements(html);
  const proseBlocks = [...paragraphs, ...listItems];
  const fullProse = proseBlocks.join(' ');

  const sentences = proseBlocks.flatMap(splitSentences);
  const sentenceWordCounts = sentences.map((s) => (s.match(/[a-zA-Z0-9'’-]+/g) || []).length).filter((c) => c > 0);
  const allWords = (fullProse.match(/[a-zA-Z0-9'’-]+/g) || []).filter((w) => /[a-zA-Z]/.test(w));
  const wordCount = allWords.length;
  const sentenceCount = Math.max(1, sentenceWordCounts.length);
  const totalSyllables = allWords.reduce((sum, w) => sum + countSyllables(w), 0);

  const avgSentLen = wordCount / sentenceCount;
  const avgSyllPerWord = wordCount > 0 ? totalSyllables / wordCount : 1;
  const fkGrade = wordCount > 0 ? 0.39 * avgSentLen + 11.8 * avgSyllPerWord - 15.59 : 0;
  const fleschEase = wordCount > 0 ? 206.835 - 1.015 * avgSentLen - 84.6 * avgSyllPerWord : 0;

  const sentSD = stdDev(sentenceWordCounts);
  const burstiness = avgSentLen > 0 ? sentSD / avgSentLen : 0;

  const paraWordCounts = paragraphs.map((p) => (p.match(/[a-zA-Z0-9'’-]+/g) || []).length);
  const longParas = paraWordCounts.filter((c) => c > 85).length;

  // Em-dashes
  const emDashes = (fullProse.match(/—/g) || []).length;
  const emDashPer1k = wordCount > 0 ? (emDashes / wordCount) * 1000 : 0;

  // Banned / stiff phrases
  const phraseHits = [];
  for (const bp of BANNED_PHRASES) {
    const matches = fullProse.match(bp.re);
    if (matches && matches.length) {
      phraseHits.push({ phrase: bp.label, count: matches.length });
    }
  }

  // Hedge stacking (20-word window with >= 3 hedge terms)
  const lowerTokens = fullProse.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  let hedgeStacks = 0;
  for (let i = 0; i <= Math.max(0, lowerTokens.length - 20); i++) {
    let hCount = 0;
    for (let j = i; j < Math.min(lowerTokens.length, i + 20); j++) {
      if (HEDGE_WORDS.has(lowerTokens[j])) hCount++;
    }
    if (hCount >= 3) {
      hedgeStacks++;
      i += 10; // step forward to avoid counting the same cluster 15 times
    }
  }

  // False-balance framing
  const falseBalance = sentences.filter(
    (s) => /\bwhile\b[^.!?]{12,},\s/i.test(s) || /\bon (?:the )?one hand\b/i.test(s)
  ).length;

  // Question H2 ratio
  const questionH2s = h2s.filter((h) => h.trim().endsWith('?')).length;
  const questionH2Ratio = h2s.length > 0 ? questionH2s / h2s.length : 0;

  // Contractions & conversational markers
  const contractions = (fullProse.match(CONTRACTION_RE) || []).length;
  const hereOpeners = paragraphs.filter((p) => /^Here(?:'s|’s|\s+are|\s+is)\b/i.test(p)).length;

  // Top 3 opening-word repetition
  const openerCounts = new Map();
  for (const s of sentences) {
    const first = (s.match(/[a-zA-Z0-9]+/) || [''])[0].toLowerCase();
    if (!first) continue;
    openerCounts.set(first, (openerCounts.get(first) || 0) + 1);
  }
  const top3OpenersSum = [...openerCounts.values()]
    .sort((a, b) => b - a)
    .slice(0, 3)
    .reduce((a, b) => a + b, 0);
  const top3OpenerShare = sentences.length > 0 ? top3OpenersSum / sentences.length : 0;

  // Collect warnings
  const warnings = [];
  if (!isLegal && fkGrade > 9.5 && wordCount >= 150) {
    warnings.push(`High reading grade (${fkGrade.toFixed(1)}; target 6.0-8.5 for general cooks)`);
  }
  if (phraseHits.length > 0) {
    warnings.push(`Banned/stiff phrases: ${phraseHits.map((p) => `${p.phrase} (${p.count})`).join(', ')}`);
  }
  if (emDashPer1k > 2.5 && emDashes >= 2) {
    warnings.push(`Em-dash density high (${emDashes} total, ${emDashPer1k.toFixed(1)}/1k words; cap <= 2.0/1k)`);
  }
  if (h2s.length >= 4 && questionH2Ratio >= 0.75) {
    warnings.push(`Mechanical question H2 cadence (${questionH2s}/${h2s.length} H2s end with '?')`);
  }
  if (hedgeStacks > 0) {
    warnings.push(`Hedge stacking detected (${hedgeStacks} window(s) with >=3 hedges in 20 words)`);
  }
  if (falseBalance >= 2) {
    warnings.push(`False-balance framing ("While X, Y" / "On one hand") appears ${falseBalance} times`);
  }
  if (!isLegal && wordCount >= 300 && contractions === 0) {
    warnings.push(`0 contractions in ${wordCount} prose words (tone may feel stiff/formal)`);
  }
  if (sentenceWordCounts.length >= 10 && burstiness < 0.35) {
    warnings.push(`Low sentence-length variation (burstiness ${burstiness.toFixed(2)}; target >= 0.35)`);
  }
  if (longParas > 0) {
    warnings.push(`${longParas} long paragraph(s) >85 words (hard to scan on mobile)`);
  }
  if (hereOpeners >= 3) {
    warnings.push(`Repeated "Here" paragraph openers (${hereOpeners})`);
  }
  if (sentences.length >= 12 && top3OpenerShare > 0.35) {
    warnings.push(`Opening-word repetition (top 3 openers = ${(top3OpenerShare * 100).toFixed(0)}%)`);
  }

  return {
    file: rel,
    isLegal,
    proseWords: wordCount,
    sentences: sentenceWordCounts.length,
    fkGrade: Number(fkGrade.toFixed(1)),
    fleschEase: Number(fleschEase.toFixed(1)),
    avgSentLen: Number(avgSentLen.toFixed(1)),
    burstiness: Number(burstiness.toFixed(2)),
    contractions,
    emDashes,
    emDashPer1k: Number(emDashPer1k.toFixed(1)),
    h2Count: h2s.length,
    questionH2s,
    hedgeStacks,
    phraseHits,
    warnings,
  };
}

let files = [];
if (ALL_MODE) {
  files = walkHtmlFiles(ROOT).sort();
} else if (targetArgs.length > 0) {
  files = targetArgs.map((t) => path.resolve(ROOT, t)).filter((p) => fs.existsSync(p));
} else {
  console.error('Usage: node check_voice.mjs <path/to/index.html> | --all [--json]');
  process.exit(1);
}

if (!files.length) {
  console.error('No matching HTML files found.');
  process.exit(1);
}

const results = files.map(analyzeFile);

if (JSON_MODE) {
  console.log(JSON.stringify(results.length === 1 && !ALL_MODE ? results[0] : results, null, 2));
} else if (results.length === 1 && !ALL_MODE) {
  const r = results[0];
  console.log(`=== VOICE & ANTI-FOOTPRINT CHECK: ${r.file} ===`);
  console.log(
    `Prose Words: ${r.proseWords} | Sentences: ${r.sentences} | Avg Sent: ${r.avgSentLen}w | Burstiness: ${r.burstiness}`
  );
  console.log(
    `FK Grade: ${r.fkGrade} (target 6.0-8.5) | Flesch Ease: ${r.fleschEase} | Contractions: ${r.contractions} | Em-dashes: ${r.emDashes} (${r.emDashPer1k}/1k)`
  );
  console.log(`H2s: ${r.questionH2s}/${r.h2Count} questions | Hedge Stacks: ${r.hedgeStacks}`);
  if (r.warnings.length) {
    console.log('\nWARNINGS:');
    r.warnings.forEach((w) => console.log(`- ${w}`));
  } else {
    console.log('\nPASS: Clean conversational voice & zero footprint warnings.');
  }
} else {
  console.log('=== THE GRAMS TO CUPS — VOICE & ANTI-FOOTPRINT BASELINE ===');
  console.table(
    results.map((r) => ({
      file: r.file,
      words: r.proseWords,
      fkGrade: r.fkGrade,
      burst: r.burstiness,
      contr: r.contractions,
      emDash: r.emDashes,
      qH2: `${r.questionH2s}/${r.h2Count}`,
      warns: r.warnings.length,
    }))
  );
  const pagesWithWarns = results.filter((r) => r.warnings.length > 0);
  console.log(`\nPages with warnings: ${pagesWithWarns.length}/${results.length}`);
  for (const r of pagesWithWarns) {
    console.log(`\n[${r.file}]`);
    r.warnings.forEach((w) => console.log(`  - ${w}`));
  }
}
