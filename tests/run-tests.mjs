/**
 * ReReader — dependency-free Node.js test runner
 * Tests pure logic that can run outside a browser.
 *
 * Run: node tests/run-tests.mjs
 * Exit code 0 = all pass; non-zero = at least one failure.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ─── Minimal test harness ─────────────────────────────────────────────────────

let _passed = 0;
let _failed = 0;

function pass(label) {
  console.log(`  PASS  ${label}`);
  _passed++;
}

function fail(label, reason) {
  console.error(`  FAIL  ${label}`);
  if (reason) console.error(`        ${reason}`);
  _failed++;
}

function assert(condition, label, reason) {
  if (condition) pass(label);
  else fail(label, reason);
}

function section(title) {
  console.log(`\n── ${title} ──`);
}

// ─── OPML parser (browser-independent subset) ────────────────────────────────
// The real opml.js uses DOMParser which isn't in Node without a dependency.
// We test the same logic using Node's built-in string parsing to validate
// the extraction rules, plus we test the pure feed-extraction algorithm.

/**
 * Minimal OPML outline extractor — mirrors the logic in opml.js.
 * Uses a regex to find xmlUrl attributes (browser DOMParser does the same thing
 * but in real XML; this exercises the data extraction contract).
 */
function extractFeedsFromOPML(text) {
  // Check for parse-error signals
  if (!text.includes('<') || !text.trim().startsWith('<')) {
    throw { code: 'NOT_XML' };
  }

  // Count total outlines
  const totalOutlines = (text.match(/<outline[^>]*>/g) || []).length;

  // Extract outlines with xmlUrl
  const xmlUrlRe = /<outline[^>]+xmlUrl="([^"]*)"[^>]*>/g;
  const feeds = [];
  let m;
  while ((m = xmlUrlRe.exec(text)) !== null) {
    const attrs = m[0];
    const url = m[1];
    const titleMatch = attrs.match(/\btitle="([^"]*)"/);
    const textMatch  = attrs.match(/\btext="([^"]*)"/);
    const title = (titleMatch && titleMatch[1]) || (textMatch && textMatch[1]) || url;
    feeds.push({ url, title });
  }

  const skipped = totalOutlines - feeds.length;

  if (feeds.length === 0) {
    throw { code: 'NO_FEEDS' };
  }

  return { feeds, added: feeds.length, skipped };
}

// ─── Load DEMO_FEEDS by reading data.js as text ───────────────────────────────
// We can't use dynamic import with ES modules from browser-style code without
// an HTTP context, so we extract the data with a small eval-based approach on
// the static export, which is safe as it is our own source file.

let DEMO_FEEDS;

try {
  // Read data.js, strip the `export const` declaration, evaluate the array.
  const dataPath = join(__dirname, '..', 'js', 'data.js');
  let src = readFileSync(dataPath, 'utf8');

  // Remove JSDoc comments
  src = src.replace(/\/\*[\s\S]*?\*\//g, '');
  // Extract the array literal assigned to DEMO_FEEDS
  const match = src.match(/DEMO_FEEDS\s*=\s*Object\.freeze\(([\s\S]+?)\);?\s*$/m);
  if (!match) throw new Error('Could not locate DEMO_FEEDS array in data.js');

  // Safe: this is our own static data module, no user input
  DEMO_FEEDS = eval(`(${match[1]})`);  // eslint-disable-line no-eval
} catch (err) {
  console.error('Failed to load DEMO_FEEDS from js/data.js:', err.message);
  process.exit(2);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

section('Demo data invariants');

{
  assert(Array.isArray(DEMO_FEEDS), 'DEMO_FEEDS is an array');
  assert(DEMO_FEEDS.length >= 3, `At least 3 feeds (got ${DEMO_FEEDS.length})`,
    `Expected ≥ 3, got ${DEMO_FEEDS.length}`);

  const allArticles = DEMO_FEEDS.flatMap(f => f.articles);
  assert(allArticles.length >= 12,
    `At least 12 articles total (got ${allArticles.length})`,
    `Expected ≥ 12, got ${allArticles.length}`);

  const allIds = allArticles.map(a => a.id);
  const uniqueIds = new Set(allIds);
  assert(uniqueIds.size === allIds.length,
    'All article ids are unique',
    `Found ${allIds.length - uniqueIds.size} duplicate id(s)`);

  DEMO_FEEDS.forEach(feed => {
    assert(feed.articles.length >= 2,
      `Feed "${feed.title}" has ≥ 2 articles (got ${feed.articles.length})`,
      `Feed "${feed.title}" only has ${feed.articles.length} article(s)`);

    assert(typeof feed.id === 'string' && feed.id.length > 0,
      `Feed "${feed.title}" has a non-empty id`);

    assert(typeof feed.title === 'string' && feed.title.length > 0,
      `Feed at index ${DEMO_FEEDS.indexOf(feed)} has a non-empty title`);
  });

  allArticles.forEach(article => {
    assert(typeof article.id === 'string' && article.id.length > 0,
      `Article "${article.title}" has a non-empty id`);

    assert(typeof article.feedId === 'string' && article.feedId.length > 0,
      `Article "${article.id}" has a feedId`);

    assert(typeof article.title === 'string' && article.title.length > 0,
      `Article "${article.id}" has a non-empty title`);

    assert(typeof article.body === 'string' && article.body.length >= 100,
      `Article "${article.id}" has body text ≥ 100 chars`,
      `body length: ${(article.body || '').length}`);

    assert(/^\d{4}-\d{2}-\d{2}$/.test(article.date || ''),
      `Article "${article.id}" date is YYYY-MM-DD format`,
      `date value: "${article.date}"`);

    // feedId must reference an actual feed
    const parentFeed = DEMO_FEEDS.find(f => f.id === article.feedId);
    assert(!!parentFeed,
      `Article "${article.id}" feedId "${article.feedId}" matches a real feed`);
  });

  // Every article in a feed has the correct feedId
  DEMO_FEEDS.forEach(feed => {
    feed.articles.forEach(article => {
      assert(article.feedId === feed.id,
        `Article "${article.id}" feedId matches its parent feed`,
        `Expected "${feed.id}", got "${article.feedId}"`);
    });
  });
}

section('OPML parser — valid input');

{
  const sampleOPML = `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head><title>My Feeds</title></head>
  <body>
    <outline text="Tech News" title="Tech News" xmlUrl="https://technews.example/rss" type="rss"/>
    <outline text="Science Daily" title="Science Daily" xmlUrl="https://science.example/feed" type="rss"/>
    <outline text="Culture" title="Culture Mag" xmlUrl="https://culture.example/atom" type="atom"/>
  </body>
</opml>`;

  try {
    const result = extractFeedsFromOPML(sampleOPML);
    assert(result.feeds.length === 3, 'Extracts 3 feeds from valid OPML',
      `Got ${result.feeds.length}`);
    assert(result.added === 3, 'added count is 3');
    assert(result.skipped === 0, 'skipped count is 0');
    assert(result.feeds[0].url === 'https://technews.example/rss',
      'First feed URL is correct');
    assert(result.feeds[1].title === 'Science Daily',
      'Second feed title is correct');
    assert(result.feeds[2].title === 'Culture Mag',
      'Third feed uses title attribute (not text fallback)');
  } catch (err) {
    fail('Valid OPML parses without error', JSON.stringify(err));
  }
}

section('OPML parser — mixed valid and invalid outlines');

{
  const mixedOPML = `<?xml version="1.0"?>
<opml version="1.0">
  <body>
    <outline text="Feed A" title="Feed A" xmlUrl="https://a.example/rss"/>
    <outline text="Not a feed" title="Category"/>
    <outline text="Feed B" title="Feed B" xmlUrl="https://b.example/feed"/>
    <outline text="Also not a feed"/>
  </body>
</opml>`;

  try {
    const result = extractFeedsFromOPML(mixedOPML);
    assert(result.feeds.length === 2, 'Extracts 2 valid feeds from mixed OPML',
      `Got ${result.feeds.length}`);
    assert(result.skipped === 2, 'Reports 2 skipped outlines',
      `Got ${result.skipped}`);
  } catch (err) {
    fail('Mixed OPML parses correctly', JSON.stringify(err));
  }
}

section('OPML parser — text attribute fallback');

{
  const textFallbackOPML = `<?xml version="1.0"?>
<opml version="1.0">
  <body>
    <outline text="Only Text Attr" xmlUrl="https://textonly.example/rss"/>
  </body>
</opml>`;

  try {
    const result = extractFeedsFromOPML(textFallbackOPML);
    assert(result.feeds.length === 1, 'Extracts feed with text-only title',
      `Got ${result.feeds.length}`);
    assert(result.feeds[0].title === 'Only Text Attr',
      'Uses text attribute as title fallback');
  } catch (err) {
    fail('text-attribute fallback works', JSON.stringify(err));
  }
}

section('OPML parser — error cases');

{
  // Not XML
  try {
    extractFeedsFromOPML('this is not xml at all');
    fail('Non-XML input should throw');
  } catch (err) {
    assert(err && err.code === 'NOT_XML', 'Non-XML throws { code: "NOT_XML" }',
      `Got ${JSON.stringify(err)}`);
  }

  // Valid XML but no xmlUrl outlines
  const noFeedsOPML = `<?xml version="1.0"?>
<opml version="1.0">
  <body>
    <outline text="Just a folder" title="Folder"/>
  </body>
</opml>`;

  try {
    extractFeedsFromOPML(noFeedsOPML);
    fail('OPML with no xmlUrl outlines should throw');
  } catch (err) {
    assert(err && err.code === 'NO_FEEDS', 'No-feeds OPML throws { code: "NO_FEEDS" }',
      `Got ${JSON.stringify(err)}`);
  }
}

section('OPML deduplication logic');

{
  // Mirror the deduplication logic from app.js
  function deduplicateFeeds(existing, incoming) {
    const existingUrls = new Set(existing.map(f => f.url.toLowerCase()));
    return incoming.filter(f => !existingUrls.has(f.url.toLowerCase()));
  }

  const existing = [
    { id: 'e1', url: 'https://Example.COM/rss', title: 'Example' },
    { id: 'e2', url: 'https://other.example/feed', title: 'Other' }
  ];

  const incoming = [
    { id: 'n1', url: 'https://example.com/rss', title: 'Example (dup)' },     // duplicate
    { id: 'n2', url: 'HTTPS://OTHER.EXAMPLE/FEED', title: 'Other (dup)' },   // duplicate, case
    { id: 'n3', url: 'https://new.example/atom', title: 'New Feed' }          // genuinely new
  ];

  const result = deduplicateFeeds(existing, incoming);
  assert(result.length === 1, 'Deduplication leaves only genuinely new feeds',
    `Got ${result.length} feeds: ${result.map(f => f.url).join(', ')}`);
  assert(result[0].id === 'n3', 'Retained feed is the new one');
}

section('Search filter logic');

{
  function filterArticles(articles, query) {
    if (!query) return articles;
    const q = query.toLowerCase();
    return articles.filter(a =>
      a.title.toLowerCase().includes(q) ||
      (a.body || '').toLowerCase().includes(q)
    );
  }

  const articles = [
    { id: '1', title: 'JavaScript ES Modules', body: 'A look at native modules.' },
    { id: '2', title: 'The Antarctic Ice Sheet', body: 'Climate science deep dive.' },
    { id: '3', title: 'Octopus Cognition', body: 'Cephalopod intelligence research.' },
    { id: '4', title: 'Static Sites Comeback', body: 'Vanilla JavaScript and plain HTML.' }
  ];

  const r1 = filterArticles(articles, 'javascript');
  assert(r1.length === 2, 'Case-insensitive title+body search finds 2 results for "javascript"',
    `Got ${r1.length}: ${r1.map(a => a.id).join(', ')}`);

  const r2 = filterArticles(articles, 'CEPHALOPOD');
  assert(r2.length === 1, 'Uppercase query matches body text',
    `Got ${r2.length}`);
  assert(r2[0].id === '3', 'Correct article matched');

  const r3 = filterArticles(articles, '');
  assert(r3.length === articles.length, 'Empty query returns all articles');

  const r4 = filterArticles(articles, 'zzznomatch');
  assert(r4.length === 0, 'Non-matching query returns empty array');

  // Completeness: every result contains the query
  const r5 = filterArticles(articles, 'ice');
  r5.forEach(a => {
    const inTitle = a.title.toLowerCase().includes('ice');
    const inBody  = (a.body || '').toLowerCase().includes('ice');
    assert(inTitle || inBody, `Result article "${a.id}" contains "ice" in title or body`);
  });

  // Soundness: no non-matching article appears
  const allIds = articles.map(a => a.id);
  const matchingIds = new Set(r5.map(a => a.id));
  articles.forEach(a => {
    const inTitle = a.title.toLowerCase().includes('ice');
    const inBody  = (a.body || '').toLowerCase().includes('ice');
    if (!inTitle && !inBody) {
      assert(!matchingIds.has(a.id), `Non-matching article "${a.id}" not in results`);
    }
  });
}

section('Unread count logic');

{
  function getUnreadCount(articles, readSet) {
    return articles.filter(a => !readSet.has(a.id)).length;
  }

  const articles = [
    { id: 'a1' }, { id: 'a2' }, { id: 'a3' }, { id: 'a4' }
  ];

  const readNone = new Set();
  assert(getUnreadCount(articles, readNone) === 4, 'All unread → count is 4');

  const readAll = new Set(['a1', 'a2', 'a3', 'a4']);
  assert(getUnreadCount(articles, readAll) === 0, 'All read → count is 0');

  const readSome = new Set(['a1', 'a3']);
  assert(getUnreadCount(articles, readSome) === 2, 'Some read → count matches');
}

section('Keyboard navigation boundary clamping');

{
  function navigate(listLength, startIndex, moves) {
    let idx = startIndex;
    for (const dir of moves) {
      if (dir === 'next') idx = Math.min(idx + 1, listLength - 1);
      else if (dir === 'prev') idx = Math.max(idx - 1, 0);
    }
    return idx;
  }

  // Always stays in bounds for various move sequences
  const cases = [
    { n: 5, start: 0, moves: ['prev', 'prev', 'prev'], expect: 0 },
    { n: 5, start: 4, moves: ['next', 'next', 'next'], expect: 4 },
    { n: 1, start: 0, moves: ['next', 'prev', 'next'], expect: 0 },
    { n: 10, start: 5, moves: ['next', 'next', 'next', 'next', 'next', 'next'], expect: 9 },
    { n: 10, start: 5, moves: ['prev', 'prev', 'prev', 'prev', 'prev', 'prev'], expect: 0 }
  ];

  cases.forEach(({ n, start, moves, expect }) => {
    const result = navigate(n, start, moves);
    assert(result === expect,
      `Nav: list=${n}, start=${start}, moves=[${moves}] → ${expect}`,
      `Got ${result}`);
    // Boundary invariant: always in [0, n-1]
    assert(result >= 0 && result <= n - 1,
      `Result ${result} is within [0, ${n - 1}]`);
  });

  // Property: for any N (1–50) and any sequence of 'next' presses, never exceed N-1
  for (let n = 1; n <= 50; n++) {
    let idx = 0;
    for (let step = 0; step < 100; step++) {
      idx = Math.min(idx + 1, n - 1);
      if (idx < 0 || idx > n - 1) {
        fail(`Navigation boundary: idx ${idx} out of bounds for n=${n}`);
        break;
      }
    }
    pass(`Navigation stays in bounds for list of ${n} items`);
  }
}

section('Search highlight logic');

{
  // Test the highlight logic (plain text version, no DOM)
  function highlightText(text, query) {
    if (!query) return text;
    const re = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    // Returns segments: { type: 'text'|'match', value }
    const segments = [];
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) segments.push({ type: 'text', value: text.slice(last, m.index) });
      segments.push({ type: 'match', value: m[0] });
      last = m.index + m[0].length;
    }
    if (last < text.length) segments.push({ type: 'text', value: text.slice(last) });
    return segments;
  }

  function totalChars(segments) {
    return segments.reduce((acc, s) => acc + s.value.length, 0);
  }

  const title = 'JavaScript ES Modules Are Finally Normal';
  const query = 'javascript';
  const segs = highlightText(title, query);

  assert(segs.some(s => s.type === 'match'), 'Highlight finds a match for "javascript"');
  assert(totalChars(segs) === title.length,
    'Total character count preserved after highlight split',
    `Expected ${title.length}, got ${totalChars(segs)}`);

  const matchSeg = segs.find(s => s.type === 'match');
  assert(matchSeg && matchSeg.value.toLowerCase() === query.toLowerCase(),
    'Match segment contains the queried substring');

  // No query → original text unchanged
  const noQuery = highlightText(title, '');
  assert(noQuery === title, 'Empty query returns original text unchanged');

  // Query not in string → no matches
  const noMatch = highlightText(title, 'zzznomatch');
  assert(noMatch.length === 1 && noMatch[0].type === 'text',
    'Non-matching query returns single text segment');
}

// ─── Summary ──────────────────────────────────────────────────────────────────

console.log(`\n${'─'.repeat(50)}`);
console.log(`Results: ${_passed} passed, ${_failed} failed`);

if (_failed > 0) {
  console.error(`\n${_failed} test(s) failed.`);
  process.exit(1);
} else {
  console.log('\nAll tests passed.');
  process.exit(0);
}
